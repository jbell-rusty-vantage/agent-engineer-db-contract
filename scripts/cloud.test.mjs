import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { checkComponent, checkRelease, checkTask, matchesSource } from "./cloud/identity.mjs";
import { validateCredentials } from "./cloud/logins.mjs";
import { digest, edition, manifest, read, root, workerDigest } from "./cloud/pins.mjs";
import { delta } from "./cloud/seed.mjs";
import { partitionDrift } from "./partition-window.mjs";
import { localSupabase } from "./install-ai-engineer.mjs";

const task = { project: "disposable-belllabs-0123456789abcdef", containerId: "a".repeat(64),
  release: manifest.release, installationId: randomUUID(), tenant: manifest.tenant, dbPort: 49221 };

test("both clients discover the same database procedure", () => {
  const skill = dir => readFileSync(join(root, dir, "skills/ai-engineer-cloud-db/SKILL.md"), "utf8");
  assert.equal(skill(".agents"), skill(".claude"));
  assert.match(skill(".agents"), /^---\r?\nname: ai-engineer-cloud-db\r?\ndescription: /);
});

test("pinned Supabase receives literal workdir arguments and redacts failed status output", () => {
  const path = "lab with spaces & (parentheses) %NAME%";
  const secret = randomUUID();
  const args = ["status", "-o", "env", "--workdir", path];
  assert.throws(() => localSupabase(args, (executable, argv, options) => {
    assert.equal(executable, process.execPath);
    assert.equal(options.shell, false);
    assert.ok(argv[0].endsWith(join("node_modules", "supabase", "dist", "supabase.js")));
    assert.deepEqual(argv.slice(1), args);
    return { status: 1, stdout: secret, stderr: secret };
  }), error => error.code === "LOCAL_SUPABASE_FAILED" && !String(error).includes(secret));
});

test("task identity rejects protected projects, wrong release, port and tenant before any connection", () => {
  checkTask(task);
  for (const changes of [{ project: "disposable-aieng-local" }, { containerId: "a" }, { release: "0.14.0" },
    { tenant: randomUUID() }, { dbPort: 65536 }, { installationId: "not-an-id" }]) {
    assert.throws(() => checkTask({ ...task, ...changes }), /TASK_/);
  }
});

test("migration statement bytes match in order, including quoted text", () => {
  const sql = "select 'a  b';\nselect 2;\n";
  assert.equal(matchesSource(sql, ["select 'a  b'", "select 2"]), true);
  for (const statements of [[], null, ["select 'a b'", "select 2"], ["select 2"], ["select 2", "select 'a  b'"]]) {
    assert.equal(matchesSource(sql, statements), false);
  }
});

test("installed stamp must match the complete declared and observed release", () => {
  const release = read(join(root, "contract.version.json"));
  const { format, version, ...declared } = release;
  const report = { state: "current", release: version, declared, observed: {
    migration_version: declared.migration_head.slice(0, 14), migrations: declared.migrations,
    components: { mission_control: null, knowledge_verification: declared.components.knowledge_verification.version },
  } };
  checkRelease(report, release);
  for (const changed of [{ state: "unstamped" }, { release: "0.14.0" },
    { declared: { ...declared, migrations_sha256: digest("different") } },
    { observed: { ...report.observed, migrations: declared.migrations - 1 } },
    { observed: { ...report.observed, components: { ...report.observed.components, mission_control: manifest.mc.stack } } }]) {
    assert.throws(() => checkRelease({ ...report, ...changed }, release), /MISMATCH/);
  }
});

test("a matching version cannot authorize another installation or substitute a manifest for a worker digest", () => {
  const installations = [{ installation_id: task.installationId, application_id: "ai-engineer", binding: "aiengineer-postgres" }];
  const migrations = [{ key: "0001_stub", sha256: digest("stale").slice(7) }];
  assert.throws(() => checkComponent([], migrations, task, { migrations }), /KS_INSTALLATION_MISMATCH/);
  assert.throws(() => checkComponent(installations, migrations, task, { migrations }), /KS_LEDGER_MISMATCH/);
  const release = read(join(root, "contract.version.json"));
  assert.notEqual(manifest.ks.workerDigest, release.components.knowledge_verification.digest);
  assert.notEqual(workerDigest(migrations), manifest.ks.workerDigest);
});

test("one insert-only upgrade, no changes on replay, no downgraded or edited rows", () => {
  const previous = edition("quota-v1"), current = edition();
  assert.equal(delta([], current).length, 2);
  assert.deepEqual(delta(previous.rows, current), current.rows.slice(1));
  assert.deepEqual(delta(current.rows, current), []);
  assert.throws(() => delta(current.rows, previous), /SEED_CONFLICT/);
  assert.throws(() => delta([{ ...previous.rows[0], label: "tampered" }], current), /SEED_CONFLICT/);
  assert.throws(() => edition("../other"), /SEED_EDITION_UNKNOWN/);
});

test("saved role credentials are distinct and bound to their exact destination", () => {
  const dsn = user => "postgresql://" + user + ":" + "a".repeat(64) + "@127.0.0.1:49221/postgres";
  const roles = { KS_AIENG_DB_RUNTIME_DSN: dsn("belllabs_runtime"), KS_AIENG_DB_COMPONENT_DSN: dsn("belllabs_component"),
    pathDsn: dsn("ks_path_login") };
  validateCredentials(roles, task.dbPort);
  for (const pathDsn of [dsn("postgres"), dsn("ks_path_login") + "?host=other", dsn("belllabs_component"),
    dsn("ks_path_login").replace("127.0.0.1", "remote.example"), dsn("ks_path_login").replace("49221", "55822")]) {
    assert.throws(() => validateCredentials({ ...roles, pathDsn }, task.dbPort), /CREDENTIAL_BINDING_MISMATCH/);
  }
  assert.throws(() => validateCredentials({ ...roles, extra: "value" }, task.dbPort), /CREDENTIAL_KEYS_MISMATCH/);
});

test("usage refusal never echoes an argument or environment value", () => {
  const secret = randomUUID();
  const result = spawnSync(process.execPath, ["scripts/cloud.mjs", "seed", "--db-url", secret],
    { cwd: root, encoding: "utf8", env: { ...process.env, AIENG_DB_ADMIN_DSN: secret } });
  assert.equal(result.status, 2);
  assert.equal(result.stderr, "");
  assert.deepEqual(JSON.parse(result.stdout), { ok: false, code: "USAGE" });
});

test("calendar diagnosis requires intact windows and identical shapes", () => {
  const fixture = start => ["raw_event", "normalized_event", "span"].flatMap(name =>
    Array.from({ length: 8 }, (_, i) => "      " + name + "_2026" + String(start + i).padStart(2, "0") + ": {\n      }\n")).join("");
  assert.deepEqual(partitionDrift(fixture(1), fixture(2)), { committed: "202601..202608", generated: "202602..202609" });
  assert.equal(partitionDrift(fixture(1), fixture(1)), null);
  assert.equal(partitionDrift(fixture(1), fixture(2).replace("202602", "202601")), null);
  assert.equal(partitionDrift(fixture(1), fixture(2) + "extra"), null);
});
