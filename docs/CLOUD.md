# AI Engineer task database

Use a fresh private task with four reviewed checkouts. Start at the [shared launcher](https://github.com/jbell-rusty-vantage/belllabs-design/tree/main/platform/environment) for both Claude Code and Codex. In a multi-repository session read this repository's [agent instructions](../AGENTS.md) and [database skill](../.agents/skills/ai-engineer-cloud-db/SKILL.md) explicitly if the client starts in the parent folder.

## Start and verify

From the parent of `belllabs-design`, `agent-engineer-db-contract`, `agent-knowledge-services` and `agentic-mission-control` run these commands. The launcher also recognizes the BellLabs nested checkout layout. Use `.\belllabs-design\belllabs.ps1` in PowerShell. No keys or private environment files are needed.

```bash
./belllabs-design/belllabs doctor
./belllabs-design/belllabs install
./belllabs-design/belllabs up ai-engineer
./belllabs-design/belllabs status
./belllabs-design/belllabs verify
./belllabs-design/belllabs evidence
./belllabs-design/belllabs down
```

Resolve missing tools and rerun `doctor` after `install`. Resolve any remaining failed checks before starting. `up` owns one loopback-only Supabase project, a private state directory and a separate MC database. [The root installer](../scripts/install-ai-engineer.mjs) is the only release path. Run `up` again with the same state to resume. Compare installer and seed receipts for `changed: false`. The contract's ordinary `supabase/seed.sql` remains untouched.

Keep the project, component UUID, container IDs, image pins and workdir together. Never choose an existing project by name. Retain the launcher's sanitized evidence before stopping. A lost workspace needs a new installation and a fresh proof. Keep `roles.json`, `roles.pending.json`, KS settings, local keys and raw logs out of any export.

The synthetic path requires no model spend. Report sealing stays unavailable without a registered key. For a real submission via `mission` stop at the person's exact approval boundary. No test login can stand in for that person.

## Diagnose a pin

From the contract checkout set `MC` and `KS` to the absolute sibling paths. Use Node 24 and Python 3. The first check runs without installed packages or a database. The second requires the frozen installations and KS build.

```bash
node scripts/cloud.mjs check --mc-root "$MC" --ks-root "$KS"
node scripts/cloud.mjs check --mc-root "$MC" --ks-root "$KS" --installed
node --test scripts/cloud.test.mjs
AIDB_TEST_MC_ROOT="$MC" AIDB_TEST_KS_ROOT="$KS" npm run test:installer
./dev check
./dev trace check
```

The installer tests use the two checkout paths for offline pin checks. Keep all seal and wipe administrator variables absent.

| Boundary | Required agreement |
| --- | --- |
| Aggregate | [Current record](../contract.version.json), [immutable release](../releases/0.15.0.json), workspace head, both installer pins and 207 ordered migration files. The live proof checks copied migration bytes, installed versions, names and ordered statement bytes, release stamp, component receipts, grants and private source bucket. |
| MC | Aggregate schema 2.1.0 and runtime stack 2.1.8 have separate SQL hashes. Check the version range and installed Python package's `choose_version()`. In the aggregate read `mission_control.contract_version()` as `mc_installation`. This generation has no `application_installation` table. An accepted `--mc-installation-id` argument alone proves no MC identity. |
| KS | Package 2.6.0 supplies SQL 2.7.0. Compare the built installer manifest digest with `contract.version.json`. Compare the ordered migration key and hash list independently with the reviewed worker digest in [the manifest](../seeds/development/manifest.json). Never copy an observed digest into an expected binding. |
| Consumer bytes | Verify archive SHA-256, pnpm SHA-512 integrity and three direct importer declarations and lock entries. Resolve each installed package in its own importer. [The archive check](../scripts/cloud/vendor.py) reads members without extraction and compares every installed archive member with its pinned bytes. |

## Reproduce the development data

[The manifest](../seeds/development/manifest.json) binds both editions to one release digest and synthetic tenant. It pins KS fixture paths, original revisions, capture digests and the lab-only workflow journal. KS owns source ingestion, the quota question and evidence retrieval. MC owns the workflow catalog, grants and approvals.

The seed writes reference facets in `taxonomy.facet` with fixed IDs and timestamps. It never supplies a quota answer. [Edition one](../seeds/development/quota-v1.json) identifies quota scope. [Edition two](../seeds/development/quota-v2.json) preserves the first row and adds a date facet. [The loader](../scripts/cloud/seed.mjs) accepts fresh, identical or explicitly compatible prior rows under a transaction lock. Drift or a downgrade refuses without overwriting data. Preserve old files and capture hashes. Require a reviewed compatibility entry and new fresh and upgrade proofs for a future release.

For an existing launcher task, set `STATE` to its absolute private state directory. This command is read-only.

```bash
node scripts/cloud.mjs verify --state "$STATE" --mc-root "$MC" --ks-root "$KS"
```

For an isolated integration test only, use a fresh launcher project after root installation and before the first seed. [The test](../scripts/cloud-proof.mjs) refuses a wrong release and stale component ledger, loads v1 twice, upgrades to v2, retries v2, refuses downgrade and checks fresh scoped connections. Expected insert counts are `1, 0, 1, 0` with two final rows and zero visible for a different tenant.

```bash
node scripts/cloud-proof.mjs --state "$STATE" --mc-root "$MC" --ks-root "$KS"
```

For manual replay, `node scripts/cloud.mjs seed --state "$STATE" --mc-root "$MC" --ks-root "$KS" --edition quota-v2` repeats the chosen edition without resetting data. The same CLI accepts `--edition quota-v1` on an empty installation. Success returns JSON and exits 0. A refusal exits 2 and reports only a code.

### Credentials and recovery

On the owned installation only, [the provisioning step](../scripts/cloud/logins.mjs) uses the existing paired-lab memberships. It installs the pinned KS `fixtures/knowledge-path/install.sql` test fixture for its own 1.2.0 workflow journal. No AI Engineer extension grants, production migration or version changes follow from this fixture.

| Private output | Consumer and scope |
| --- | --- |
| `KS_AIENG_DB_RUNTIME_DSN` | Runtime login inherits `executor_service`. Reads the release and fixture rows in an explicit tenant session. |
| `KS_AIENG_DB_COMPONENT_DSN` | Separate NOINHERIT login selects `knowledge_verification_reader` or `knowledge_verification_writer`. |
| `pathDsn` | Fixture's NOINHERIT login selects the path writer or verification reader. |
| `KS_AIENG_DB_URL` and `KS_AIENG_DB_SECRET_KEY` | Launcher adds the storage gateway and local storage credential to KS's private settings. |

Passwords are random and persist once per task. A pending file lets the same transaction recover after a lost response. Never repair by changing an existing role, enlarging a grant or delegating an administrator connection. For rotation retire the task and start a new one.

| Refusal | Next check |
| --- | --- |
| `RELEASE_MISMATCH`, `KS_BUILD_MISMATCH` or `INSTALLED_ARCHIVE_MISMATCH` | Check checkout selection and rebuild locked dependencies. Do not regenerate an archive to silence drift. |
| `TASK_*` or `MIGRATION_LEDGER_MISMATCH` | Check original workdir, container ID, bind address, port and release. Stop on a foreign identity. |
| `CREDENTIALS_MISSING`, `LOGIN_SCOPE_DRIFT` or `PATH_PIN_MISMATCH` | Preserve the task. Investigate missing state or drift. Use a new task for independent proof. |
| `SEED_CONFLICT` | Compare the selected edition and manifest digest to the retained receipt. No overwrite or rollback by downgrade. |
| Generated types stale | Keep the [calendar diagnostic and failing check](../features/type-generation.md). The schema owner decides generation policy changes. |

## Hosted transition

**Held.** The [dated database record](DATABASE.md#release-hold-2026-12-12) describes the remote at 0.12.0. It supplies no current deployment evidence. Do not expose a hosted DSN or use the development loader for a hosted transition.

1. Verify the live target through its scoped reader. Reconcile project, installation, host, TLS, system identifier, migration ledger and consumer locks. Replace the absent `mission-db inspect` dependency with a reviewed equivalent. Resolve deployment lock ownership. Prove wrong-target refusal.
2. Before a retained-store change take a `pg_dump` under `D:\backups\<store>\`, push through `_local-launchers/backup-to-cloud.ps1` and verify the upload. Separately preserve artifacts, object bytes, bucket metadata, checksums, policies and key recovery references. A database dump alone cannot restore Storage.
3. Rehearse on separate staging infrastructure. Restore database and objects, verify checksums, test all scoped consumers and rehearse rollback. Retain the prior database, storage snapshots, service builds and lock.
4. The existing remote installer requires the [gated reinstall path](DATABASE.md#changing-the-database-accepted-change-to-remote). An alternative in-place path would require a separate design decision. A wipe needs a fresh reviewed dry run, identical target and flags, and explicit authorization. Obtain John's decision on exact release, target, data set, downtime, recovery point and abort criteria.
5. Drain writers. Reconfirm identity and backup coverage. Use the gated installer from a controlled deployment environment. Verify `at-accepted`, grants, buckets and an approved write with independent readback before switching traffic. Record the new lock and recovery point.
6. On failure keep traffic closed to the new deployment. Restore or route back to the prior compatible database, object versions, service builds and lock. Reconcile writes since the backup and recheck independent reads before reopening.
