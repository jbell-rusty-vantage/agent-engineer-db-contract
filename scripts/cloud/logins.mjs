// Fixed memberships from the existing disposable KS route and path proofs.
// No login can be adopted, upgraded or re-keyed by this tool.
import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { existsSync, lstatSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual as same } from "node:util";
import { digest, manifest, read, requirePin } from "./pins.mjs";

const logins = [
  ["KS_AIENG_DB_RUNTIME_DSN", "belllabs_runtime", true, ["executor_service"]],
  ["KS_AIENG_DB_COMPONENT_DSN", "belllabs_component", false, ["knowledge_verification_reader", "knowledge_verification_writer"]],
  ["pathDsn", "ks_path_login", false, ["knowledge_verification_reader", "ks_path_writer"]],
];
const connect = (user, password, port) => "postgresql://" + user + ":" + password + "@127.0.0.1:" + port + "/postgres";

export function validateCredentials(values, port) {
  requirePin(same(Object.keys(values).sort(), logins.map(([key]) => key).sort()), "CREDENTIAL_KEYS_MISMATCH");
  for (const [key, user] of logins) {
    const value = values[key];
    const secret = typeof value === "string" && value.match(/:([a-f0-9]{64})@/)?.[1];
    requirePin(secret && value === connect(user, secret, port), "CREDENTIAL_BINDING_MISMATCH");
  }
  return values;
}

function credentials(db, port, fresh, writing) {
  const path = join(db, "roles.json"), pending = join(db, "roles.pending.json");
  const ready = existsSync(path), staged = existsSync(pending);
  requirePin(!(ready && staged) && !(ready && fresh) && !(staged && !writing), "CREDENTIAL_STATE_MISMATCH");
  if (!ready && !staged) {
    requirePin(fresh && writing, "CREDENTIALS_MISSING");
    const values = Object.fromEntries(logins.map(([key, user]) => [key, connect(user, randomBytes(32).toString("hex"), port)]));
    // Persist once before committing DDL. A lost reply uses these same credentials.
    writeFileSync(pending, JSON.stringify(values) + "\n", { mode: 0o600, flag: "wx", flush: true });
  }
  const file = ready ? path : pending;
  const info = lstatSync(file);
  requirePin(info.isFile() && (process.platform === "win32" ||
    (info.uid === process.getuid() && !(info.mode & 0o077))), "UNSAFE_CREDENTIAL_FILE");
  const values = validateCredentials(read(file), port);
  return { values, publish() {
    if (!ready && writing) renameSync(pending, path);
  } };
}

// PostgreSQL accepts an already encoded SCRAM verifier. Plaintext stays off SQL logs.
function scram(password) {
  const salt = randomBytes(16);
  const key = pbkdf2Sync(password, salt, 4096, 32, "sha256");
  const hmac = label => createHmac("sha256", key).update(label).digest();
  const stored = createHash("sha256").update(hmac("Client Key")).digest("base64");
  return "SCRAM-SHA-256$4096:" + salt.toString("base64") + "$" + stored + ":" + hmac("Server Key").toString("base64");
}

async function inspect(client) {
  return (await client.query(
    "select r.rolname, r.rolinherit, r.rolcanlogin and not (r.rolsuper or r.rolcreatedb or r.rolcreaterole " +
    "or r.rolreplication or r.rolbypassrls) as bounded, array(select g.rolname::text from pg_auth_members m " +
    "join pg_roles g on g.oid=m.roleid where m.member=r.oid order by g.rolname) as groups, " +
    "not exists (select from pg_auth_members m where m.member=r.oid and (m.admin_option or not m.set_option " +
    "or m.inherit_option <> r.rolinherit)) as options_ok from pg_roles r where r.rolname=any($1)",
    [logins.map(([, user]) => user)])).rows;
}

export async function provision(client, { db, task }, { labSql }, writing) {
  const count = (await inspect(client)).length;
  const fresh = count === 0;
  const hasPath = (await client.query("select to_regnamespace('ks_path') is not null as present")).rows[0].present;
  requirePin(fresh ? !hasPath : count === logins.length && hasPath, "LOGIN_STATE_INCOMPLETE");
  const { values, publish } = credentials(db, task.dbPort, fresh, writing);
  const lab = manifest.ks.lab;
  if (fresh) {
    requirePin(writing, "LOGIN_REQUIRED");
    requirePin(digest(labSql) === lab.digest, "KS_LAB_MISMATCH");
    // This lab companion creates ks_path_login, its writer and separate event journal.
    await client.query(labSql);
    await client.query("insert into ks_path.installation(version,digest,installation_id) values ($1,$2,$3)",
      [lab.version, lab.digest, task.installationId]);
    for (const [key, user, inherit, groups] of logins) {
      const verifier = scram(new URL(values[key]).password);
      if (user === "ks_path_login") {
        await client.query("alter role ks_path_login password '" + verifier + "'");
      } else {
        await client.query("create role " + user + " login " + (inherit ? "inherit" : "noinherit") +
          " nosuperuser nocreatedb nocreaterole noreplication nobypassrls password '" + verifier +
          "' in role " + groups.join(","));
      }
    }
  }
  const existing = await inspect(client);
  for (const [, user, inherit, groups] of logins) {
    const role = existing.find(r => r.rolname === user);
    requirePin(role?.bounded && role.options_ok && role.rolinherit === inherit && same(role.groups, groups), "LOGIN_SCOPE_DRIFT");
  }
  const installed = await client.query("select version,digest,installation_id from ks_path.installation");
  requirePin(same(installed.rows, [{ version: lab.version, digest: lab.digest, installation_id: task.installationId }]), "PATH_PIN_MISMATCH");
  const policy = await client.query("select relrowsecurity and relforcerowsecurity as scoped from pg_class where oid='ks_path.event'::regclass");
  requirePin(policy.rows[0]?.scoped, "PATH_RLS_REQUIRED");
  return { fresh, values, publish };
}
