# Version and release

One release number covers the whole AI Engineer database: the contract version. A release names exactly one migration
chain and pins the two guest components installed beside it (the Knowledge Services verification component and the
Mission Control component). KS checks the release at startup. The [cloud procedure](../docs/CLOUD.md) separately checks the MC component held by each database.

- Code: [`scripts/check-contract-version.mjs`](../scripts/check-contract-version.mjs) (the record, `--write` to cut),
  [`scripts/database-release.mjs`](../scripts/database-release.mjs) (the startup rule, `show`, `stamp`),
  [`scripts/install-ai-engineer.mjs`](../scripts/install-ai-engineer.mjs) (the `database-release` step, `--release`),
  [`scripts/pack-contract.mjs`](../scripts/pack-contract.mjs).
- Schema: [`20261120120000_database_release_record`](../supabase/migrations/20261120120000_database_release_record.sql)
  (`util.database_release`, `util.stamp_database_release`, `api.database_release`).
- Tests: `scripts/check-contract-version.test.mjs` and `scripts/database-release.test.mjs` (in `npm test`),
  [`supabase/tests/database_release.sql`](../supabase/tests/database_release.sql).
- Version table and per-version notes: [README](../README.md#versions-and-where-they-are-installed-2026-11-01-main-row-added-2026-11-15-070-080-090-and-0100-rows-added-2026-11-16-0110-row-added-2026-11-19).

<a id="record"></a>
## The record

[`contract.version.json`](../contract.version.json) is the record of the current release: `version`, `migration_head`,
`migrations`, `migrations_sha256` and `components` (the pins the installer holds for `knowledge_verification` and
`mission_control`). [`releases/<version>.json`](../releases) keeps earlier records. Local named installs require a recorded MC schema digest and KS manifest digest, plus the corresponding bytes. Older records without those pins are historical evidence only (`RELEASE_COMPONENTS_UNSUPPORTED` in `pinsForRelease`). A named release on a remote target is refused.

The following write steps require John’s approval of a new release. The writer can overwrite an existing record, so verify the version is new before writing. There is no `./dev release cut` verb. The check reads source only.

```sh
npm run version:check     # fails when supabase/migrations is past the recorded head, a file below it changed, the
                          # record's components are not the installer's pins, releases/<version>.json is missing or
                          # differs, or workspace/ was generated under another version or head (in npm test and CI)
# to cut a version:
#   bump package.json "version"
node scripts/check-contract-version.mjs --write      # writes the record and releases/<version>.json
npm run workspace:build -- --db-url <loopback DSN at the new head>
#   add a row to the README version table
npm run pack:contract     # stages a copy with LF migrations, pnpm pack -> .scratch/release/aiengineer-database-contract-<v>.tgz,
                          # prints name, path, size and sha256 (JSON); refuses a stale version or a non-ignored output dir
```

To change a pinned component, change the pin in `scripts/install-ai-engineer.mjs` (`KS_COMPONENT_PIN`, `PINS`) and cut a
version: the check refuses a record whose components are not the installer's.

<a id="numbers"></a>
## What the numbers mean

| Part | Lane | Meaning for a service |
| --- | --- | --- |
| patch | vocabulary | lookup rows and seed data; nothing a service compiled against changes |
| minor | additive | new tables, columns, functions; a service built on an earlier minor still works |
| major | breaking | a service must be rebuilt for it |

Until 1.0.0 every bump may break, so each service pins the exact version. The freeze cuts 1.0.0; from then a service
states a range such as `>=1.2.0 <2.0.0`.

<a id="database"></a>
## The database states its release

The installer's `database-release` step stamps the record into `util.database_release` (append-only, one row per
stamp) after the migrations and both components are in. `api.database_release()` returns the newest stamp
(`declared`), what is in the database when asked (`observed`: the live migration version and count and each installed
component version) and one `state`:

| State | Meaning |
| --- | --- |
| `current` | the live head is the stamped head and every component that is present matches its pin |
| `ahead` | migrations were applied after the stamp (the lab during a unit session) |
| `inconsistent` | the live head is behind the stamp |
| `component_drift` | a component that is present differs from its pin |
| `unstamped` | no stamp |
| `unverifiable` | the migration list cannot be read |

A component that is not installed in this database is reported as null and is not drift.

```sh
node scripts/database-release.mjs show --workdir <supabase workdir> [--range <range>]   # what the database says and the verdict; exit 1 when a service would refuse
node scripts/database-release.mjs stamp --workdir <disposable supabase workdir>         # stamp a database the installer did not build (the lab)
# The installer accepts --release only for a supported record on a disposable local target.
```

A stamp may not claim a head the database is not at. The lab is built from drafts, so its migration count differs from
the chain's; the state is decided by the head.

Proven on 2026-11-20 on two throwaway local stacks: `--release 0.11.0` from empty, then the current release (one
migration applied, stamped 0.12.0, state `current`), then a repeat with `changed: false`; and the current release from
empty. The two schemas (`pg_dump --schema-only`) are identical. CI does not run this upgrade proof yet.

<a id="check"></a>
## The startup check

The reference implementation is `inRange` and `releaseVerdict` in `scripts/database-release.mjs`. The package includes [shared cases](../release-check.cases.json). Check each service’s implementation and build separately.

| Database answers | Verdict | In `enforce` mode |
| --- | --- | --- |
| nothing (function missing or another format) | `unknown` | refuse |
| `release` is null | `unstamped` | refuse |
| release outside the service's range | `incompatible` | refuse |
| in range, state `inconsistent` | `inconsistent` | refuse |
| in range, state `ahead`, `component_drift` or `unverifiable` | `ok`, with a warning | start |
| in range, state `current` | `ok` | start |

`AIENG_DB_RELEASE_CHECK` sets the mode: `enforce` (default), `warn` (start and log the verdict), `off` (do not ask).

KS can report `not_applicable` when there is no `api` schema. An `api` schema without the function gives `unknown`. AI Engineer services require the contract. MC checks its own component independently.

<a id="consumers"></a>
## Consumers

Run `./dev consumers` here in the BellLabs layout. It reads the expected release from `contract.version.json`, hashes both expected vendor archives and reads their package and release metadata without unpacking to disk. It compares each dependency declaration and the installed `node_modules/@aiengineer/database-contract/{package.json,contract.version.json}` at these locations, following package links.

| Owner from BellLabs | Direct imports | Source of the default range |
| --- | --- | --- |
| `platform/agent-knowledge-services` | `packages/knowledge-db`, `packages/persistence`, `apps/verification-executor` | `packages/persistence/src/database-release.ts` reads the installed record |
| `aiengineer/ai-engineer-services` | `packages/application` | `packages/application/src/pinned-contract.ts` reads the installed record |

Exit 1 lists missing or inconsistent inputs. Keep discrepancies visible until a separately authorized dependency refresh. Exit 0 covers metadata agreement and equal archive hashes only. Verify each lockfile’s importer, resolution and integrity, the resolved package bytes, the staged build and the actual database independently. Neither an archive nor a checkout establishes what a running process loaded.

The [cloud checks](../docs/CLOUD.md#diagnose-a-pin) additionally validate KS vendor contents and specific MC and KS inputs. The MC schema pinned by the aggregate and the separately selected MC stack can differ. Compare `seeds/development/manifest.json` with the highest served version under MC’s `packages/mission-control-db-contract/versions` and its range in `src/mission_control/release.py`. A newer served version can cause `MC_RANGE_MISMATCH` even when the aggregate matches. Preserve the pins and use the reviewed source revision for qualification.

## Gotchas

- This repository ignores tarballs. Track publication through the exact pushed commit and `releases/<version>.json`. Verify any tag separately.
- The committed workspace records one head, and CI compares it with the fresh install: build it from a database at
  exactly the migration head (keep one lab draft per promotion, or give the promoted migration the last draft's version).
- Mission Control's runtime roles are created by its component after this repository's migrations, so the migration
  cannot grant to them. The `database-release` step and the `stamp` command grant USAGE on schema `api` and EXECUTE
  on `api.database_release()` to `mission_control_runtime` and `mission_control_readonly` when they exist. Mission
  Control's login role inherits from `mission_control_runtime`. USAGE opens nothing else: every `api` view and
  function is granted by name.
- The [aggregate](../contract.version.json) records component pins. See [database history and the promotion hold](../docs/DATABASE.md#release-hold-2026-12-12) for dated observations.
- The wipe manifest `scripts/install-manifest.json` was regenerated for the current chain on 2026-11-20 (D-120; it
  had been pinned at 191 migrations since 2026-11-05), and the wipe allow-list gained the schemas Build 08 made:
  `acquisition`, `verification`, and `catalog` and `guidance` (renamed from `corpus` and `knowledge`). See
  [install a target](install-a-target.md#wipe-manifest) for what that manifest can and cannot wipe.
- The intent contract changed shape under one label (`typedPayload` became `attributes`, still
  `knowledge-ingestion-intent/v1`): an open decision for the schema session (brief §3 g).
