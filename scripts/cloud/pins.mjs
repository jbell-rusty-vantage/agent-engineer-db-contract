// Read-only. Source checks run in clean clones before any dependency install.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual as same } from "node:util";
import { checkContractVersion } from "../check-contract-version.mjs";
import { PINS } from "../install-ai-engineer.mjs";

export const root = fileURLToPath(new URL("../../", import.meta.url));
const seeds = join(root, "seeds/development");
const importers = ["apps/verification-executor", "packages/knowledge-db", "packages/persistence"];
const name = "@aiengineer/database-contract";
const lf = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
export const read = file => JSON.parse(lf(file));
export const digest = bytes => "sha256:" + createHash("sha256").update(bytes).digest("hex");
export const manifest = read(join(seeds, "manifest.json"));

export class Refusal extends Error {}
export function requirePin(ok, code) {
  if (!ok) throw new Refusal(code);
}

export function edition(id = manifest.defaultEdition) {
  requirePin(Object.hasOwn(manifest.editions, id), "SEED_EDITION_UNKNOWN");
  const meta = manifest.editions[id];
  const data = lf(join(seeds, id + ".json"));
  requirePin(digest(data) === "sha256:" + meta.sha256, "SEED_DIGEST_MISMATCH");
  const rows = JSON.parse(data);
  requirePin(rows.length === meta.rows && new Set(rows.map(r => r.id)).size === rows.length, "SEED_ROWS_INVALID");
  if (meta.upgradeFrom) {
    const prior = edition(meta.upgradeFrom);
    requirePin(same(rows.slice(0, prior.rows.length), prior.rows), "SEED_UPGRADE_CHANGED_HISTORY");
  }
  return { id, rows, digest: digest(data) };
}

function run(command, args, code) {
  const result = spawnSync(command, args, { windowsHide: true, encoding: "utf8", timeout: 60_000 });
  requirePin(result.status === 0, code);
  return result.stdout.trim();
}

function verifyVendor(ks, installed) {
  const file = "vendor/aiengineer-database-contract-" + manifest.release + ".tgz";
  const archive = join(ks, file);
  const bytes = readFileSync(archive);
  requirePin(digest(bytes) === manifest.ks.archiveDigest, "VENDOR_DIGEST_MISMATCH");
  const sri = "sha512-" + createHash("sha512").update(bytes).digest("base64");
  const lock = lf(join(ks, "pnpm-lock.yaml"));
  const version = "file:" + file;
  const specifier = "file:../../" + file;
  const key = "'" + name + "@" + version + "'";
  // Fail closed if pnpm changes its lock format. A full frozen install still follows.
  requirePin(lock.includes("\n  " + key + ":\n    resolution: {integrity: " + sri + ", tarball: " + version + "}\n")
    && lock.includes("\n  " + key + ": {}\n"), "VENDOR_INTEGRITY_MISMATCH");
  const installedRoots = new Set();
  const parsed = installed ? createRequire(import.meta.url)("yaml").parse(lock) : null;
  const lockedPackage = name + "@" + version;
  if (parsed) {
    requirePin(same(parsed.packages[lockedPackage]?.resolution, { integrity: sri, tarball: version }) &&
      Object.hasOwn(parsed.snapshots, lockedPackage), "VENDOR_INTEGRITY_MISMATCH");
  }
  requirePin(lock.split("\n      '" + name + "':\n").length === importers.length + 1, "IMPORTER_COUNT_MISMATCH");
  for (const pkg of importers) {
    const path = join(ks, pkg, "package.json");
    requirePin(read(path).dependencies[name] === specifier, "IMPORTER_PIN_MISMATCH");
    const stanza = lock.split("\n  " + pkg + ":\n")[1]?.split(/\n  \S/)[0];
    const locked = "      '" + name + "':\n        specifier: " + specifier + "\n        version: " + version;
    requirePin(stanza?.includes(locked), "IMPORTER_LOCK_MISMATCH");
    if (installed) {
      requirePin(same(parsed.importers[pkg]?.dependencies?.[name], { specifier, version }), "IMPORTER_LOCK_MISMATCH");
      const entry = createRequire(path).resolve(name);
      const folder = realpathSync(join(ks, pkg, "node_modules", name));
      requirePin(entry === join(folder, "src/index.ts"), "IMPORTER_RESOLUTION_MISMATCH");
      installedRoots.add(folder);
    }
  }
  return Number(run(process.platform === "win32" ? "python" : "python3",
    ["-I", "-B", join(root, "scripts/cloud/vendor.py"), archive, root, ...installedRoots],
    installed ? "INSTALLED_ARCHIVE_MISMATCH" : "ARCHIVE_CONTENT_MISMATCH"));
}

function verifyMc(mc, installed) {
  const versions = join(mc, "packages/mission-control-db-contract/versions");
  const aggregate = PINS.missionControl.version;
  const stack = manifest.mc.stack;
  function checkFiles(folder) {
    for (const [version, expected] of [[aggregate, "sha256:" + PINS.missionControl.schemaSha256], [stack, manifest.mc.stackDigest]]) {
      requirePin(digest(lf(join(folder, version, "schema.sql"))) === expected, "MC_SQL_MISMATCH");
      requirePin(digest(lf(join(folder, version, "roles.sql"))) === manifest.mc.rolesDigest, "MC_ROLES_MISMATCH");
    }
  }
  checkFiles(versions);
  const release = lf(join(mc, "src/mission_control/release.py"));
  const tuple = v => v.split(".").map(Number);
  const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const bound = label => {
    const line = release.match(new RegExp("^CONTRACT_" + label + " = \\((\\d+), (\\d+), (\\d+)\\)$", "m"));
    requirePin(line, "MC_RANGE_UNKNOWN");
    return line.slice(1).map(Number);
  };
  const min = bound("MIN"), below = bound("BELOW");
  const served = readdirSync(versions).filter(v => /^\d+\.\d+\.\d+$/.test(v) && existsSync(join(versions, v, "schema.sql")))
    .map(tuple).filter(v => compare(v, min) >= 0 && compare(v, below) < 0).sort(compare);
  requirePin(served.at(-1)?.join(".") === stack && served.some(v => v.join(".") === aggregate), "MC_RANGE_MISMATCH");
  if (installed) {
    const interpreter = join(mc, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
    const script = "import json; from mission_control.bootstrap.install import choose_version; " +
      "from mission_control_db_contract.install import find_versions_folder; print(json.dumps([choose_version(),str(find_versions_folder())]))";
    const [selected, directory] = JSON.parse(run(interpreter, ["-I", "-B", "-c", script], "MC_INSTALL_REQUIRED"));
    requirePin(selected === stack, "MC_INSTALLED_VERSION_MISMATCH");
    checkFiles(directory);
  }
}

export const workerDigest = rows => digest(JSON.stringify(rows.map(({ key, sha256 }) => ({ migration: key, sha256 }))));

function verifyKs(ks, installed) {
  const pkg = join(ks, "packages/knowledge-db-contract");
  const component = join(pkg, "component");
  const spec = read(join(component, "release-spec.json"));
  const migrations = readdirSync(join(component, "migrations")).filter(f => f.endsWith(".sql")).sort()
    .map(f => ({ key: f.slice(0, -4), path: "migrations/" + f,
      sha256: digest(lf(join(component, "migrations", f))).slice(7) }));
  const { component: name, component_version, owned_schemas, capability_roles } = spec;
  const identity = { component: name, component_version, owned_schemas, capability_roles, ordered_migrations: migrations };
  requirePin(component_version === PINS.component.version && digest(JSON.stringify(identity)) === PINS.component.digest,
    "KS_COMPONENT_MISMATCH");
  requirePin(workerDigest(migrations) === manifest.ks.workerDigest, "KS_WORKER_MISMATCH");
  if (installed) {
    const live = JSON.parse(run(process.execPath, [join(pkg, "dist/cli.js"), "manifest"], "KS_BUILD_REQUIRED"));
    requirePin(live.component_digest === PINS.component.digest && same(live.ordered_migrations, migrations), "KS_BUILD_MISMATCH");
  }
  return migrations;
}

export function check({ mc, ks, installed, selection }) {
  const release = checkContractVersion(root);
  requirePin(release.ok && release.recorded.version === manifest.release &&
    digest(lf(join(root, "contract.version.json"))) === manifest.releaseDigest, "RELEASE_MISMATCH");
  const seed = edition(selection);
  const { sources, lab } = manifest.ks;
  const records = lf(join(ks, sources.path));
  requirePin(digest(records) === sources.digest, "KS_FIXTURE_MISMATCH");
  for (const [id, hash] of Object.entries(sources.captures)) {
    const capture = JSON.parse(records).sources.find(r => r.domain === "ai-engineer" && r.tenant === "A" && r.id === id);
    requirePin(capture && digest(capture.capture) === hash, "KS_CAPTURE_MISMATCH");
  }
  const labSql = lf(join(ks, lab.path));
  requirePin(digest(labSql) === lab.digest, "KS_LAB_MISMATCH");
  verifyMc(resolve(mc), installed);
  const migrations = verifyKs(resolve(ks), installed);
  const files = verifyVendor(resolve(ks), installed);
  const summary = { release: manifest.release, edition: seed.id, seedDigest: seed.digest, workerDigest: manifest.ks.workerDigest,
    mcStack: manifest.mc.stack, components: release.recorded.components, migrations: release.recorded.migrations,
    archiveDigest: manifest.ks.archiveDigest, archiveFiles: files, installed };
  return { summary, seed, labSql, migrations, release: release.recorded };
}
