// Never accept a database address from arguments, shell settings or a task file.
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual as same } from "node:util";
import { assertDisposableWorkdir, EXPECTED_GRANTS, migrationFiles, resolveDsn } from "../install-ai-engineer.mjs";
import { migrationChain } from "../check-contract-version.mjs";
import { manifest, read, requirePin, root, workerDigest } from "./pins.mjs";

export function checkTask(task) {
  requirePin(/^disposable-belllabs-[0-9a-f]{16}$/.test(task.project) && /^[0-9a-f]{64}$/.test(task.containerId),
    "TASK_IDENTITY_INVALID");
  requirePin(task.release === manifest.release, "TASK_RELEASE_MISMATCH");
  requirePin(task.tenant === manifest.tenant, "TASK_TENANT_MISMATCH");
  requirePin(/^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(task.installationId),
    "TASK_INSTALLATION_INVALID");
  requirePin(Number.isInteger(task.dbPort) && task.dbPort >= 1024 && task.dbPort <= 65535, "TASK_PORT_INVALID");
}

export function target(state, release) {
  const task = read(join(state, "task.json"));
  checkTask(task);
  const db = join(state, "db");
  requirePin(!lstatSync(db).isSymbolicLink() && realpathSync(task.workspace) === realpathSync(join(root, "workspace")),
    "TASK_WORKSPACE_MISMATCH");
  const { project, containerName } = assertDisposableWorkdir(db);
  requirePin(project === task.project, "TASK_PROJECT_MISMATCH");
  const [container] = JSON.parse(execFileSync("docker", ["inspect", containerName],
    { windowsHide: true, encoding: "utf8", timeout: 15_000, stdio: ["ignore", "pipe", "pipe"] }));
  const ports = container.NetworkSettings.Ports["5432/tcp"] ?? [];
  requirePin(container.Id === task.containerId && ports.length === 1 &&
    ports[0].HostIp === "127.0.0.1" && ports[0].HostPort === String(task.dbPort), "TASK_CONTAINER_MISMATCH");
  const chain = migrationChain(db);
  requirePin(chain.count === release.migrations && "sha256:" + chain.sha256 === release.migrations_sha256 &&
    same(migrationFiles(db), migrationFiles(root)), "TASK_MIGRATIONS_MISMATCH");
  const endpoint = resolveDsn(db);
  const url = new URL(endpoint.dsn);
  requirePin(url.protocol === "postgresql:" && url.hostname === "127.0.0.1" && url.username === "postgres"
    && url.pathname === "/postgres" && url.port === String(task.dbPort) && !url.search && !url.hash,
    "TASK_ENDPOINT_MISMATCH");
  return { task, db, dsn: endpoint.dsn };
}

export function checkRelease(report, release) {
  const { version, migration_head, migrations, migrations_sha256, components } = release;
  requirePin(report?.state === "current" && report.release === version &&
    same(report.declared, { migration_head, migrations, migrations_sha256, components }) &&
    report.observed?.migration_version === migration_head.slice(0, 14) && report.observed.migrations === migrations &&
    report.observed.components?.knowledge_verification === components.knowledge_verification.version, "DATABASE_RELEASE_MISMATCH");
  // 2.1.0 doesn't ship application_installation. Require the direct contract_version() probe too.
  const mc = report.observed.components.mission_control;
  requirePin(mc === null || mc === components.mission_control.version, "MC_OBSERVATION_MISMATCH");
}

export function checkComponent(installations, rows, task, pins) {
  requirePin(same(installations, [{ installation_id: task.installationId, application_id: "ai-engineer",
    binding: "aiengineer-postgres" }]), "KS_INSTALLATION_MISMATCH");
  requirePin(same(rows, pins.migrations.map(({ key, sha256 }) => ({ key, sha256 }))) &&
    workerDigest(rows) === manifest.ks.workerDigest, "KS_LEDGER_MISMATCH");
}

// Supabase stores each statement separately, stripping delimiters and some
// whitespace between statements. Preserve whitespace inside each statement.
export function matchesSource(source, statements) {
  if (!Array.isArray(statements) || !statements.length) return false;
  let at = 0;
  for (const statement of statements) {
    if (typeof statement !== "string" || !statement.trim()) return false;
    const index = source.indexOf(statement, at);
    if (index === -1 || /[^;\s]/.test(source.slice(at, index))) return false;
    at = index + statement.length;
  }
  return !/[^;\s]/.test(source.slice(at));
}

export async function checkDatabase(client, task, pins) {
  await client.query("select pg_advisory_xact_lock_shared(72042026)");
  const rows = async (sql, params) => (await client.query(sql, params)).rows;
  const report = await rows("select api.database_release() as release, util.default_tenant_id() as tenant");
  checkRelease(report[0].release, pins.release);
  requirePin(report[0].tenant === task.tenant, "DATABASE_TENANT_MISMATCH");
  const applied = await rows("select version, name, statements from supabase_migrations.schema_migrations order by version");
  const files = migrationFiles(root);
  requirePin(applied.length === files.length && applied.every(({ version, name, statements }, i) =>
    files[i] === version + "_" + name + ".sql" &&
    matchesSource(readFileSync(join(root, "supabase/migrations", files[i]), "utf8").replaceAll("\r\n", "\n"), statements)),
    "MIGRATION_LEDGER_MISMATCH");
  const installations = await rows("select installation_id, application_id, binding from knowledge_verification.installation");
  const components = await rows("select migration_key as key, sha256 from knowledge_verification.component_release order by migration_key");
  checkComponent(installations, components, task, pins);
  const grants = await rows("select g.rolname as role,r.rolname as member from pg_auth_members m " +
    "join pg_roles g on g.oid=m.roleid join pg_roles r on r.oid=m.member where g.rolname like 'knowledge_verification_%'");
  requirePin(EXPECTED_GRANTS.every(([role, member]) => grants.some(g => g.role === role && g.member === member)), "GRANTS_DRIFT");
  const buckets = await rows("select id from storage.buckets where id='source-captures' and public is false");
  requirePin(buckets.length === 1, "PRIVATE_BUCKET_REQUIRED");
  await client.query("set local role mc_installation");
  const mc = await rows("select mission_control.contract_version() as version");
  requirePin(mc[0].version === pins.release.components.mission_control.version, "MC_INSTALLED_MISMATCH");
  await client.query("reset role");
}
