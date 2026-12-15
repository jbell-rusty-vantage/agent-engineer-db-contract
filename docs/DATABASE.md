# The AI Engineer database

For Claude Code or Codex use the [isolated task procedure](CLOUD.md) and the [versioned development seeds](../seeds/development/manifest.json). Do not point a task at any named plane on this page.

One Postgres database (Supabase) holds AI Engineer, Mission Control's AI Engineer installation and Knowledge Services. This page describes the configured planes and dated evidence. Check the machine register for active stores. It replaces the missing `docs/navigation/DATA-PLANES-AND-CREDENTIALS.md` that older pages cite. Owner rules from 2026-12-09.

## One database, one version

| Schemas | Written by | Source of the SQL |
| --- | --- | --- |
| AI Engineer domain: `access`, `api`, `catalog`, `content`, `evidence`, `orchestration`, `product`, `temporal`, `util`, `verification` and the rest | this repository's migrations | `supabase/migrations/` |
| `mission_control`, `mission_control_runtime`, `mission_control_search` | the Mission Control component | `platform/agentic-mission-control/packages/mission-control-db-contract` |
| `knowledge_verification`, `knowledge_service` | the Knowledge Services component, plus this repository's binding migrations | `platform/agent-knowledge-services/packages/knowledge-db-contract` |

The [contract release](../contract.version.json) names one aggregate and pins both components. For 0.15.0 the pins are Mission Control 2.1.0 and Knowledge Services 2.7.0. A new component requires its own source approval and a new aggregate release before adoption.

- **Accepted means local.** The owner accepts one schema locally; that schema is the release. The remote follows only when the owner says so.
- `scripts/install-ai-engineer.mjs` is the only release installer. It stamps `util.database_release`. KS checks `api.database_release()` at startup. MC's own stack checks its separate component version.
- Review data changes and dependencies in each migration. A release number cannot establish that a migration preserves data.

Biotech has a separate owner. Do not infer a deployed MC component or a working deployment path from its wrapper.

## Where every copy lives

| Plane (`config/planes.toml`) | What it is | Posture |
| --- | --- | --- |
| `aieng-local` | **The canonical local database** (owner, 2026-12-09): Supabase workdir `aiengineer/aieng-local`, container `supabase_db_disposable-aieng-local`, port 55822 (API 55821). The canonical KS and coordinator store. Active Mission Control and the research corpus use separate stores. Check the BellLabs root register at `_local-launchers/DATABASES.md` and verify the installed release separately. Install only through `install-ai-engineer.mjs` (the plane's `installer` line in `config/planes.toml`) | Development data. "disposable-" is the installer's local gate |
| `aieng-db` | Remote Supabase project `wkythqbofmckbuoothhn` ("supabase-blue-ocean") | **Tables disposable.** The owner may wipe and reinstall them |
| `aieng-storage` | The same project's buckets | **Protected.** `ai-engineer-transcripts` and `matthew-berman-transcripts` are written daily by the source-intake task (`aiengineer/ai-engineer-services/packages/source-intake`, storage objects only, no tables); `research-ingestion-intents` and `ai-engineer-cloud-bucket` cannot be recreated. The installer's wipe never drops a bucket or a storage object; it removes only this repository's own policies and triggers on `storage.objects`, which the reinstall recreates (`scripts/install-target.mjs`) |
| `lab-aieng-research` | Local container `supabase_db_disposable-aieng-research-012`, port 55722 (retained corpus) | Local lab with checkpoints |
| `lab-aieng-build04` | Local container `supabase_db_disposable-aieng-build04`, port 55622 (`.../lab`) | Older Build 08 lab, unstamped |

Preserve registered databases regardless of a `disposable-` prefix. Active MC uses a separate store.

## How to read any copy

**Offline** `./dev status` reads checkout and Docker metadata. `./dev planes check` checks registry consistency. `./dev consumers` [compares packages](../features/version-and-release.md#consumers) without contacting a database.

**Live** The commands below require separate authority. Limit `./dev release status` with `--plane <plane>` or it attempts every active Postgres plane, including a remote with a configured reader. A successful process can contain `not-read` or `unreachable` results. Check each plane. An `at-accepted` verdict compares stamp version, migration IDs and observed component versions. It does not prove SQL bytes or completeness. Inspect `unobserved_components` and independently verify any missing component before claiming compatibility.

| Want | Do |
| --- | --- |
| Which schema version is every copy at, against the accepted release | `./dev release status` (this repository) |
| One plane's server, login and heads | `./dev db status --plane <plane>` |
| Tables, columns, a query | `./dev db schema --plane <plane> --schema <s>`; `./dev db query --plane <plane> --sql "..."` (read-only; DDL refused) |
| The remote from an agent session | the claude.ai Supabase connector, project `wkythqbofmckbuoothhn` (`execute_sql`, `list_tables`, `list_migrations`) |
| A local lab without Python | `docker exec <container> psql -U postgres -Atc "<sql>"` |

The version of a copy, by hand:

```sql
select contract_version, migration_head, migrations, components, stamped_at
from util.database_release order by release_seq desc limit 1;
select max(version), count(*) from supabase_migrations.schema_migrations;
```

`./dev release status` verdicts: `at-accepted`, `behind` (accepted migrations missing), `ahead` (migrations not in any release), `diverged` (both), `drift` (same migrations, stamp absent or stamp or observed component version differs), `empty`. Lab drafts already folded into released migrations (`supabase/drafts/`) are reported as a note, not as new schema.

Remote reads use the read-only login `aieng_reader` (`AIENG_DB_READER_DSN` in `.secrets/aieng-db.env`, created by the owner on 2026-12-09; `default_transaction_read_only` on), so `--yes-remote` is no longer needed to read.

## Changing the database: accepted change to remote

Owner rules of 2026-12-09. [Schema-change notes](../features/schema-change.md) are historical. A change is "accepted" when it is a release **locally**; the remote is a separate, later decision.

**Promotion is held.** Treat each gate below as a requirement. A release record alone proves none complete. Seek separate evidence for approval, trial, migration, installation, consumer re-pinning, qualification and deployment. Even a matching migration head leaves component versions unresolved.

**Remote state today is unknown without a fresh authorized read.** On 2026-12-14 the reader reported a 0.12.0 stamp and MC 1.13.0. [Release 0.12.0](../releases/0.12.0.json) pins MC 1.9.0 and KS 2.5.0. The MC observation disagrees with its pin. Remote KS was **unobserved** in that report. Neither its installed version nor a difference from the current KS pin can be inferred.

1. **Edit only the owning source:** AI Engineer schemas in `supabase/migrations/` here; Mission Control in `mission-control-db-contract` (`mc-db-contract` cuts its component); Knowledge Services in `knowledge-db-contract` plus binding migrations here. Never change a lab or the remote by hand.
2. **Recommend, then John approves** the exact change. No unapproved migration, version cut or grant change.
3. **Draft and trial** in `supabase/drafts/` on a disposable local lab (`scripts/apply-disposable-migration.mjs`), run the affected suites, then **promote**: the migration in `supabase/migrations/` and regenerated `src/database.generated.ts` in one commit.
4. **Cut one contract release** after choosing a new package version. The [record writer](../features/version-and-release.md#record) can overwrite records, so preserve earlier versions. Rebuild the workspace and add the README row.
5. **Prove it:** `install-ai-engineer.mjs` on an empty `disposable-*` database, run twice (the repeat must report `changed: false`), every SQL suite, `./dev check`; CI runs a narrower proof with `--skip-mission-control` and selected SQL suites.
6. **Consumers re-pin and qualify** the release. Run `npm run pack:contract`, then verify each vendored archive, lockfile and installed package against the selected pins. Test the actual consumer builds against the candidate.
7. **Remote promotion remains blocked.** Resolve [the missing identity tooling and deployment lock](#release-hold-2026-12-12), prove wrong-target refusal and rehearse verified backup, restore and rollback including objects. Obtain John's separate, explicit go for the exact release, target and recovery plan. Drain writers and recheck identity and backups before any authorized change.
8. **Keep roles and gates separate.** Inspect with read-only `aieng_reader` only. The gated installer requires admin credentials for writes. Its remote install path requires `--remote-reinstall`, `--target <target.toml>` and `--confirm-target <project_ref>:<installation_id>`, plus verified live identity. A wipe requires separate authorization, a clean reviewed `wipe --dry-run` receipt and `--from-dry-run` with identical target and flags within two hours. Neither action authorizes the other.
9. **Verify before switching traffic.** Require `./dev release status --plane aieng-db` as reader to report `at-accepted`. Independently check migrations, both component versions, grants and buckets. Perform an approved consumer smoke write and read it back independently. Record the deployment lock and recovery point. Follow [the hosted transition and rollback checks](CLOUD.md#hosted-transition).

A `behind`, `drift` or `diverged` result calls for investigation. It gives no authority to apply changes.

### Reading, in short

1. `./dev release status` (here) for every copy against the accepted release; `./dev db status|schema|query --plane <plane>` for one copy. The remote is read as `aieng_reader`, which is read-only; use no admin login to read.
2. From an agent session without the repo tools: the claude.ai Supabase connector (project `wkythqbofmckbuoothhn`) or `docker exec <container> psql` for a lab.
3. A claim about what is deployed needs a read of that copy now (`util.database_release`, `supabase_migrations.schema_migrations`), not a doc. `AIENG_DB_READER_DSN` is a secret: never print or commit it. The reader holds `pg_read_all_data`, so it can also read `vault` and `auth` unless the owner revokes that.

## State on 2026-12-14, after the 0.15.0 cut (`./dev release status`)

| Plane | Verdict | Detail |
| --- | --- | --- |
| accepted | 0.15.0 | 207 migrations (the 0.12.0 chain), head `20261120120000`; pins Mission Control 2.1.0 (schema digest), Knowledge Services 2.7.0 |
| `aieng-local` | at-accepted | stamped 0.15.0; Mission Control 2.1.0, Knowledge Services 2.7.0 |
| `aieng-db` | drift | stamped 0.12.0. Mission Control 1.13.0 differed from the 1.9.0 pin. Knowledge Services unobserved. |
| `lab-aieng-research` | drift | stamped 0.12.0; 23 folded Build 08 drafts (read 2026-12-09; container not running on 2026-12-12) |
| `lab-aieng-build04` | behind | unstamped; 16 accepted migrations missing (read 2026-12-09; container not running on 2026-12-12) |

Mission Control 2.0.0 (FV-D265) adds the catalog search index and replaces the old projection; 2.0.1 (approved 2026-12-09) lets a query word match inside a word ("site" in "website"). 2.1.0 (approved 2026-12-12, release 0.14.0) renames every operation `<domain>_<verb>` and passes operation names into the contract functions; the upgrade carries grants, pending staged acts and commands to the new names. All three install from empty and upgrade in place from every earlier version (`mc-db-contract prove-upgrade`). Knowledge Services package 2.6.0 supplies the 2.7.0 SQL component installed by 0.15.0.

## Release hold (2026-12-12)

The accepted record (0.15.0 since 2026-12-14) is local. A reader check found 0.12.0 on the remote with Mission Control 1.13.0. Check both vendor archives and all four installed records independently using [the consumer comparison](../features/version-and-release.md#consumers). 0.15.0 pins the KS component 2.7.0 that the KS source had already reached. Replay with pinned inputs. Qualify consumer packages against the chosen candidate before promotion.

Step 7 is blocked. The installer dispatches wipe and remote reinstall separately (scripts/install-ai-engineer.mjs, main entry). The list of gates above does not authorize either action or establish an executable sequence. The installer still uses mission-db inspect and the referenced deployment lock is absent in the current Mission Control checkout. Restore equivalent identity checks, prove wrong-target refusal, resolve lock ownership and verify the recovery path before any remote operation. Keep the existing gates in place.

## Next steps (owner decisions of 2026-12-09)

1. Done: Mission Control's post-refactor lineage is 2.0.0.
2. Release 0.15.0 pins Knowledge Services 2.7.0 and Mission Control 2.1.0.
3. Keep Mission Control's separate database while its selected release differs from the aggregate. A shared runtime needs a future compatible release and explicit review.
4. Generated types for both languages from that database: TypeScript (`src/database.generated.ts`, today) and Python (to add), consumed by pinned release.
5. Promote to `aieng-db` when the owner says so; a scoped reader inspection must then say `at-accepted`. The remote identity gate still calls the removed `mission-db inspect` and must be reworked first.
