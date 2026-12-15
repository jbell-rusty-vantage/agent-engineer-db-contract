import { isDeepStrictEqual as same } from "node:util";
import pg from "pg";
import { checkDatabase, checkRelease, target } from "./identity.mjs";
import { provision } from "./logins.mjs";
import { edition, manifest, Refusal, requirePin } from "./pins.mjs";

const stamp = "2026-05-04T00:00:00Z";
const select = "select id,slug,label,description,cardinality,created_at=$1::timestamptz and updated_at=$1::timestamptz as original " +
  "from taxonomy.facet where left(slug,15)='belllabs_quota_' or id=any($2::uuid[]) order by id";

async function referenceRows(client) {
  const rows = await client.query(select, [stamp, edition().rows.map(r => r.id)]);
  requirePin(rows.rows.every(r => r.original), "SEED_METADATA_MISMATCH");
  return rows.rows.map(({ original, ...r }) => r);
}

// Accept only a fresh load or the exact prior edition. Never merge or overwrite drift.
export function delta(existing, seed) {
  if (same(existing, seed.rows)) return [];
  if (existing.length === 0) return seed.rows;
  const prior = manifest.editions[seed.id].upgradeFrom;
  requirePin(prior && same(existing, edition(prior).rows), "SEED_CONFLICT");
  return seed.rows.slice(existing.length);
}

async function loadRows(client, task, seed, writing) {
  await client.query("set local role executor_service");
  await client.query("select set_config('app.tenant_id', $1, true)", [task.tenant]);
  const missing = delta(await referenceRows(client), seed);
  requirePin(writing || !missing.length, "SEED_INCOMPLETE");
  for (const row of missing) {
    await client.query("insert into taxonomy.facet(id,tenant_id,slug,label,description,cardinality,created_at,updated_at) " +
      "values ($1,$2,$3,$4,$5,$6,$7,$7)", [row.id, task.tenant, row.slug, row.label, row.description, row.cardinality, stamp]);
  }
  requirePin(same(await referenceRows(client), seed.rows), "SEED_READBACK_MISMATCH");
  return missing.length;
}

async function transaction(dsn, writing, fn) {
  const client = new pg.Client({ connectionString: dsn, ssl: false, connectionTimeoutMillis: 8000,
    application_name: "belllabs-disposable-proof", statement_timeout: 15000, lock_timeout: 5000 });
  try {
    await client.connect();
    await client.query(writing ? "begin" : "begin read only");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    if (error instanceof Refusal) throw error;
    const reason = /^[0-9A-Z]{5}$/.test(error.code) ? "_" + error.code : "";
    throw new Refusal("TASK_DATABASE_FAILED" + reason);
  } finally {
    // Closing a failed transaction rolls it back, including any login setup.
    await client.end();
  }
}

async function scopedReadback(values, task, pins) {
  await transaction(values.KS_AIENG_DB_RUNTIME_DSN, false, async client => {
    const r = await client.query("select api.database_release() as release");
    checkRelease(r.rows[0].release, pins.release);
    await loadRows(client, task, pins.seed, false);
    await client.query("select set_config('app.tenant_id','00000000-0000-7000-8000-000000000002',true)");
    requirePin((await referenceRows(client)).length === 0, "SEED_TENANT_LEAK");
  });
  await transaction(values.KS_AIENG_DB_COMPONENT_DSN, false, async client => {
    await client.query("set local role knowledge_verification_reader");
    const r = await client.query("select installation_id from knowledge_verification.installation");
    requirePin(r.rows[0]?.installation_id === task.installationId, "SCOPED_INSTALLATION_MISMATCH");
    await client.query("set local role knowledge_verification_writer");
  });
  await transaction(values.pathDsn, false, async client => {
    await client.query("set local role ks_path_writer");
    const r = await client.query("select digest from ks_path.installation");
    requirePin(r.rows[0]?.digest === manifest.ks.lab.digest, "SCOPED_PATH_MISMATCH");
  });
}

export async function runSeed(state, pins, writing) {
  const location = target(state, pins.release);
  const { task, dsn } = location;
  const { roles, inserted } = await transaction(dsn, writing, async client => {
    await client.query("select pg_advisory_xact_lock(534901203)");
    await checkDatabase(client, task, pins);
    const roles = await provision(client, location, pins, writing);
    // A retry or upgrade must prove access before changing an existing installation.
    if (!roles.fresh && writing) {
      for (const dsn of Object.values(roles.values)) {
        await transaction(dsn, false, c => c.query("select 1"));
      }
    }
    const inserted = await loadRows(client, task, pins.seed, writing);
    return { roles, inserted };
  });
  await scopedReadback(roles.values, task, pins);
  roles.publish();
  return { rows: pins.seed.rows.length, inserted, changed: roles.fresh || inserted > 0,
    scopedReadback: true, wrongTenantRows: 0, pathDigest: manifest.ks.lab.digest };
}
