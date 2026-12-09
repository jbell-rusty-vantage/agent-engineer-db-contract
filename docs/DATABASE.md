# The AI Engineer database

One Postgres database (Supabase) holds AI Engineer, Mission Control's AI Engineer installation and Knowledge Services. This page says where every copy of it lives, how to read each one, and how to tell which schema it carries. It replaces the missing `docs/navigation/DATA-PLANES-AND-CREDENTIALS.md` that older pages cite. Owner rules from 2026-12-09.

## One database, one version

| Schemas | Written by | Source of the SQL |
| --- | --- | --- |
| AI Engineer domain: `access`, `api`, `catalog`, `content`, `evidence`, `orchestration`, `product`, `temporal`, `util`, `verification` and the rest | this repository's migrations | `supabase/migrations/` |
| `mission_control`, `mission_control_runtime`, `mission_control_search` | the Mission Control component | `platform/agentic-mission-control/packages/mission-control-db-contract` |
| `knowledge_verification`, `knowledge_service` | the Knowledge Services component, plus this repository's binding migrations | `platform/agent-knowledge-services/packages/knowledge-db-contract` |

**There is one version number for the whole database: the contract release** (`contract.version.json`, now 0.12.0). Any accepted change, in any of the three parts, is a new release. The parts' own version numbers (Mission Control 1.9.0, Knowledge Services 2.5.0) are only recorded inside the release so the installer knows what to apply; nobody has to track them separately.

- **Accepted means local.** The owner accepts one schema locally; that schema is the release. The remote follows only when the owner says so.
- `scripts/install-ai-engineer.mjs` is the only way a release reaches a database, local or remote. It stamps `util.database_release`, and every service reads `api.database_release()` at startup and refuses a release it was not built for.
- A migration that does not touch a table leaves it and its data alone. Only a table whose shape changes in a way its rows cannot be converted loses data.

Biotech is a separate database (`bxnetwiimwhtlrjlbtab`) with its own contract. Mission Control installs its component there too; nothing on this page applies to it.

## Where every copy lives

| Plane (`config/planes.toml`) | What it is | Posture |
| --- | --- | --- |
| `aieng-db` | Remote Supabase project `wkythqbofmckbuoothhn` ("supabase-blue-ocean") | **Tables disposable.** The owner may wipe and reinstall them |
| `aieng-storage` | The same project's buckets | **Protected.** `ai-engineer-transcripts` and `matthew-berman-transcripts` are written daily by the source-intake task (`aiengineer/ai-engineer-services/packages/source-intake`, storage objects only, no tables); `research-ingestion-intents` and `ai-engineer-cloud-bucket` cannot be recreated. The installer's wipe never drops a bucket or a storage object; it removes only this repository's own policies and triggers on `storage.objects`, which the reinstall recreates (`scripts/install-target.mjs`) |
| `lab-aieng-research` | Local container `supabase_db_disposable-aieng-research-012`, port 55722 (`platform/ai-engineer-research-2026-11-02/research-lab`) | Local lab with checkpoints |
| `lab-aieng-build04` | Local container `supabase_db_disposable-aieng-build04`, port 55622 (`.../lab`) | Older Build 08 lab, unstamped |

Mission Control's `./dev up` stacks (`mission-control-local-*`, `mc-disposable-*`) are plain `postgres:16` today and hold only Mission Control's schemas. Moving them onto the shared local Supabase database is planned (next steps below).

## How to read any copy

| Want | Do |
| --- | --- |
| Which schema version is every copy at, against the accepted release | `./dev release status --yes-remote` (this repository) |
| One plane's server, login and heads | `./dev db status --plane <plane>` (add `--yes-remote` for `aieng-db`) |
| Tables, columns, a query | `./dev db schema --plane <plane> --schema <s>`; `./dev db query --plane <plane> --sql "..."` (read-only; DDL refused) |
| The remote from an agent session | the claude.ai Supabase connector, project `wkythqbofmckbuoothhn` (`execute_sql`, `list_tables`, `list_migrations`) |
| A local lab without Python | `docker exec <container> psql -U postgres -Atc "<sql>"` |

The version of a copy, by hand:

```sql
select contract_version, migration_head, migrations, components, stamped_at
from util.database_release order by release_seq desc limit 1;
select max(version), count(*) from supabase_migrations.schema_migrations;
```

`./dev release status` verdicts: `at-accepted`, `behind` (accepted migrations missing), `ahead` (migrations not in any release), `diverged` (both), `drift` (same migrations, a component version differs), `empty`. Lab drafts already folded into released migrations (`supabase/drafts/`) are reported as a note, not as new schema.

Remote reads currently go through the admin login inside a read-only transaction: the read-only login `AIENG_DB_READER_DSN` (owner to-do J4) has not been created. That is a warning, not a blocker.

## State on 2026-12-09 (`./dev release status --yes-remote`)

| Plane | Verdict | Detail |
| --- | --- | --- |
| accepted | 0.12.0 | 207 migrations, head `20261120120000`; pins Mission Control 1.9.0, Knowledge Services 2.5.0 |
| `aieng-db` | drift | 207 migrations, stamped 0.12.0; Mission Control component 1.13.0 (the pre-refactor lineage, 182 tables) |
| `lab-aieng-research` | at-accepted | stamped 0.12.0; 23 folded Build 08 drafts |
| `lab-aieng-build04` | behind | unstamped; 16 accepted migrations missing |

Outside the release: Mission Control's code is on its new lineage (cut 1.6.55, being renumbered 2.0.0) and Knowledge Services' package is 2.6.0. Neither is in a release yet.

## Next steps (owner decisions of 2026-12-09)

1. Mission Control renumbers its post-refactor lineage to 2.0.0, so versions only go up.
2. Cut 0.13.0: pin Mission Control 2.0.0 and Knowledge Services 2.6.0.
3. One shared local Supabase database at the accepted release, installed by `install-ai-engineer.mjs`; Mission Control's `./dev up` points at it and keeps only Temporal and object storage in its own compose.
4. Generated types for both languages from that database: TypeScript (`src/database.generated.ts`, today) and Python (to add), consumed by pinned release.
5. Promote to `aieng-db` when the owner says so; `./dev release status --yes-remote` must then say `at-accepted`.
