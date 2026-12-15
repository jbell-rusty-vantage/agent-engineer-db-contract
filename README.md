# AI Engineer database contract

**Claude Code and Codex** · [Shared cloud setup and proof](docs/CLOUD.md) · [Development seed manifest](seeds/development/manifest.json) · [Database skill](.agents/skills/ai-engineer-cloud-db/SKILL.md)

Use four clean checkouts. The launcher starts an isolated Supabase project and a separate Mission Control stack. It needs no provider keys for synthetic verification. Leave the canonical local database and hosted deployment alone.

This repository is the canonical contract for the shared AI Engineer Supabase database, which also holds Mission Control's and Knowledge Services' schemas. **Start at [docs/DATABASE.md](docs/DATABASE.md)**: every copy of the database, how to read it, and `./dev release status` (which schema each copy carries against the accepted release). It owns:

- ordered Supabase migrations;
- local Supabase configuration;
- generated TypeScript types for every application-relevant schema;
- stable type-only entry points for application consumers.

Applications consume this repository as a pinned dependency. They do not maintain independent generated copies.

Working in this repository: `./dev status` (orient), `./dev check` (the fast gate), `./dev trace check` (provenance),
`./dev slow` (the disposable-stack commands CI runs). Each capability and the command that proves it:
[features](features/README.md).

Repository: public [`jbell-rusty-vantage/agent-engineer-db-contract`](https://github.com/jbell-rusty-vantage/agent-engineer-db-contract), `main` only. History starts at the 2026-11-06 clean-slate baseline, so commit IDs cited below and in older documents do not resolve here ([repository history](docs/REPOSITORY-HISTORY.md)).

## Versions and where they are installed (2026-11-01; `main` row added 2026-11-15; 0.7.0, 0.8.0, 0.9.0 and 0.10.0 rows added 2026-11-16; 0.11.0 row added 2026-11-19)

| Contract | Migration head | Committed | Installed |
| --- | --- | --- | --- |
| **0.15.0** (current; recorded in [`contract.version.json`](contract.version.json) and [`releases/0.15.0.json`](releases/0.15.0.json)) | `20261120120000_database_release_record` (207 migrations, unchanged) | cut 2026-12-14 on local `main`, approved by John the same day: Knowledge Services component **2.7.0** (`sha256:16c2a924…d1d5`; adds `0009_output_candidates` and `0010_report_admission`, the restricted MC output candidates and revision-bound report admissions). Mission Control stays 2.1.0. Installed into `aieng-local` after a `pg_dump -Fc` checkpoint (only the component and database-release steps applied); not installed on aieng-db |
| **0.14.0** (recorded in [`releases/0.14.0.json`](releases/0.14.0.json)) | `20261120120000_database_release_record` (207 migrations, unchanged) | cut 2026-12-12 on local `main`, approved by John the same day: Mission Control **2.1.0** (the operation-domains rename: every operation is named `<domain>_<verb>`, and the contract functions take the operation name instead of spelling it; grants, pending staged acts and commands carried over to the new names; new `operation_rename` table and `admit_catalog_item`); Knowledge Services still 2.5.0 | `aieng-local`, upgraded in place from 0.13.1 after a `pg_dump` checkpoint: only the Mission Control step (2.0.1 to 2.1.0) and the release stamp applied; a repeat applied nothing (`changed: false`); `./dev release status` at-accepted. Mission Control 2.1.0 proven from empty (`mc-db-contract cut`) and by upgrade from each of its 65 earlier versions plus a 2.0.1 rename fixture (`prove-upgrade`). Not installed on `aieng-db` |
| **0.13.1** (recorded in [`releases/0.13.1.json`](releases/0.13.1.json)) | `20261120120000_database_release_record` (207 migrations, unchanged) | cut 2026-12-09 on local `main`, approved by John the same day: Mission Control **2.0.1**, one function changed (`catalog_find`: a query word of three or more characters also matches inside a word of a row's title, summary or keywords, ranked below every full-text match); Knowledge Services still 2.5.0 | `aieng-local`, upgraded in place from 0.13.0: only the Mission Control step and the release stamp applied; a repeat applied nothing (`changed: false`); `./dev release status` at-accepted. Mission Control 2.0.1 proven from empty (`mc-db-contract cut`) and by upgrade from each of its 64 earlier versions, 2.0.0 included. Not installed on `aieng-db` |
| **0.13.0** (recorded in [`releases/0.13.0.json`](releases/0.13.0.json)) | `20261120120000_database_release_record` (207 migrations: the 0.12.0 chain unchanged) | cut 2026-12-09 on local `main`: the same domain chain, with Mission Control's component moved to its post-refactor schema **2.0.0** (the catalog search index, FV-D265; `mc-db-contract install`, pinned by its `schema.sql` digest) and Knowledge Services still at 2.5.0. The installer's Mission Control step now runs `mc-db-contract install` instead of the removed `mission-db` | the canonical local database `aieng-local` (`aiengineer/aieng-local`, container `supabase_db_disposable-aieng-local`, port 55822), from empty on 2026-12-09: every step applied, stamped 0.13.0; a repeat applied nothing (`changed: false`). Mission Control 2.0.0 is proven from empty and by upgrade from each of its 63 earlier versions (`mc-db-contract prove-upgrade`). Not installed on `aieng-db` (remote only on John's go; the remote's identity gate still uses `mission-db inspect` and needs reworking first) |
| 0.12.0 (recorded in [`contract.version.json`](contract.version.json) and [`releases/0.12.0.json`](releases/0.12.0.json)) | `20261120120000_database_release_record` (207 migrations: the 0.11.0 chain plus that one) | cut 2026-11-20 on local `main` and committed with its migration; not pushed when cut, and CI has not run on it | disposable lab `disposable-aieng-build04` (head `20261120120000`, applied from its lab draft, then stamped with `database-release.mjs stamp`; a populated database) and, on 2026-11-20, two throwaway local stacks dropped afterwards (root installer, `--skip-mission-control`): `--release 0.11.0` from empty, then this release (it applied `20261120120000` and stamped 0.12.0), then a repeat that applied nothing; and this release from empty (207 migrations), then a repeat that applied nothing. `pg_dump --schema-only` of the upgraded and the fresh database are identical. `supabase/tests/database_release.sql` passes on the lab and on the installer-built database; the other SQL suites were not run for this version. The Mission Control step was skipped in every run. Since 2026-11-26 also the remote `aieng-db` (`wkythqbofmckbuoothhn`), upgraded in place from 0.6.0 by the root installer (`--remote-reinstall --skip-mission-control --no-seal-key`, no wipe; REL-S1, D-122 to D-126): 20 migrations applied, stamped 0.12.0, a repeat applied nothing, state `component_drift` (Mission Control component 1.13.0 against the pinned 1.9.0), after a rehearsal on a local copy of the remote |
| 0.11.0 | `20261119122000_build09_rv01_old_replacements_unlabelled` (206 migrations: the 0.10.0 chain plus `20261119120000`, `20261119121000` and `20261119122000`) | cut 2026-11-19 on local `main` and committed with its migrations; not pushed when cut, and CI has not run on it | disposable lab `disposable-aieng-build04` only (head `20261119122000`, applied from its lab drafts; a populated database). No fresh install from empty has been run for this version. No SQL suite covers the new tables and functions yet; the unit's prototype script asked 14 questions and ran 11 checks on the lab. No remote installation of this version is recorded |
| 0.10.0 | `20261116150000_build08_capture_receipt_unit_text` (203 migrations: the 0.9.0 chain plus that one) | cut 2026-11-16 in the working tree of local `main`; not committed or pushed when cut, and CI has not run on it | disposable lab `disposable-aieng-build04` only (head `20261116150000`, applied from its lab draft; a populated database). No fresh install from empty has been run for this version. On the lab 29 of 30 suites pass; `knowledge_model_grants` fails as before (it needs an empty database). No remote installation of this version is recorded |
| 0.9.0 | `20261116140000_build08_authoring_review_reads` (202 migrations: the 0.8.0 chain plus that one) | cut 2026-11-16 in the working tree of local `main`; not committed or pushed when cut, and CI has not run on it | disposable lab `disposable-aieng-build04` only (head `20261116140000`, applied from its lab draft; a populated database). No fresh install from empty has been run for this version. On the lab 29 of 30 suites pass; `knowledge_model_grants` fails as before (it needs an empty database). No remote installation of this version is recorded |
| 0.8.0 | `20261116130000_build08_governed_chain_writes` (201 migrations: the 0.7.0 chain plus that one) | cut 2026-11-16 in the working tree of local `main`; not committed or pushed when cut, and CI has not run on it | disposable lab `disposable-aieng-build04` only (head `20261116130000`, one lab draft; a populated database). **No fresh install from empty has been run for this version**, so the 28-suite pass that a fresh install gives is unproven for it: on the lab 28 of 29 suites pass and `knowledge_model_grants` fails as it did before the change (it opens a knowledge batch at head 0, which only an empty database has). No remote installation of this version is recorded |
| 0.7.0 | `20261116120000_build08_api_default_closed` (200 migrations: the unversioned `main` chain of the next row plus `20261115130000_build08_d82_signed_in_knowledge_reads` and `20261116120000_build08_api_default_closed`) | cut 2026-11-16 on local `main`; not pushed when cut, and CI has not run on it | disposable lab `disposable-aieng-build04` (head `20261116120000`) and, on 2026-11-16, three fresh installs from empty on a throwaway disposable stack (root installer: component, 200 migrations; `pg_dump --schema-only` equal to the lab's apart from carriage returns in five function bodies that a CRLF working copy of a lab draft left on the lab), dropped afterwards. No remote installation of this version is recorded; read the target's `supabase_migrations.schema_migrations` before claiming one |
| `main`, unversioned (package.json still says 0.6.0) | `20261115120000_build08_loop7_search_collapse_restatements` (198 migrations: the 0.6.0 chain plus four product migrations `20261105010000`–`20261105010300` and seven Build 08 migrations `20261108120000`–`20261115120000`) | yes; the product migrations are on `origin/main` (CI passed on 9dd8439, 2026-11-08); the Build 08 commits 75362e6–37f594b are local only, not pushed, and CI has not run on them | disposable lab `disposable-aieng-build04` (head `20261115120100`, drafts included) and replay `disposable-aieng-b08replay` (head `20261115120000`, populated upgrade). No remote installation of this chain is recorded; read the target's `supabase_migrations.schema_migrations` before claiming one. No contract version has been cut for this chain |
| **0.6.0** (last versioned) | `20261031010000_operation_receipt_targets` (187 migrations) | yes (`44c980c`; version bump OVE-206) | local disposable `supabase_db_disposable-overnight-20261029` (2026-10-31), and the owner-declared **disposable** remote `wkythqbofmckbuoothhn` on 2026-11-01 (`20261025010200` → `20261031010000`, contract installer `--remote-reinstall --skip-mission-control`; [receipt summary](docs/knowledge-model/SCHEMA-SUMMARY.md#native-ledger-provenance-migration-20261031010000)) |
| 0.5.0 | `20261025010200` (186 migrations) | yes (`25f82ed`, `306efd7`) | Sprint OC W0 (2026-10-28) on the owner-declared **disposable** remote `wkythqbofmckbuoothhn` (`supabase-blue-ocean`), after the WI-24 wipe (Mission Control `docs/specs/provider-consolidation-2026-10/sprint-oc/release/RELEASE-BUNDLE.md`, sections 1 and 4) |
| 0.4.0 / 0.3.0 | `20260913020000` / `20260912011200` | yes | historical: deployed to the same project `wkythqbofmckbuoothhn` in 2026-09; the W0 wipe dropped those schemas and their data |

The remote project `wkythqbofmckbuoothhn` is a disposable target ([docs/DATABASE.md](docs/DATABASE.md),
plane **aieng-db**); it is no longer the populated shared database the 0.3.0/0.4.0 notes below describe. Deployment
claims still require current evidence: read the target's `supabase_migrations.schema_migrations` before asserting a head.

Contract 0.12.0 introduced the database release record (VER-S1). Each version names a migration chain and
pins both guest components. The installer stamps it into `util.database_release`. KS checks
`api.database_release()`. MC's own stack checks its selected component separately. See the
[release records](releases) and [verification procedure](docs/CLOUD.md).

Contract 0.6.0 is the provenance slice 3 schema (OVE-204): `origin_digest`/`origin_kind` and the Mission Control
`mc_*` coordinates on `orchestration.operation_intent`, `origin_digest` on `orchestration.operation_receipt`, the
normalized `orchestration.operation_receipt_target`, `evidence.claim.producer_origin_digest` with
`claim_producer_identity`, and the view `orchestration.mission_run_effects`
([schema summary](docs/knowledge-model/SCHEMA-SUMMARY.md#native-ledger-provenance-migration-20261031010000)).
For type consumers of 0.5.0 it is additive except that `evidence.claim.producer_attempt_id` is now nullable. Knowledge
Services vendors the packed 0.6.0 tarball (`vendor/aiengineer-database-contract-0.6.0.tgz`, produced by `pnpm pack`).

Contract **0.11.0** (Build 09, unit RV01) records why knowledge changed. A fact that replaces another is a `world_change` or a `correction`, and a correction carries a coded reason from `temporal.correction_reason` or `temporal.assert_state` refuses it; a change may name its cause event. An edge is ended through `temporal.close_relationship`. Two duplicate records are merged by `catalog.merge_entities` (undone by `catalog.undo_merge`) and a record that mixed several things is split by `catalog.split_entity`; every row touched is logged in `catalog.identity_move`. Renames, split-outs and new stewards in the world are events and edges (`split_from`, `supersedes`, `split_out`, `stewardship_transferred`), not merges. `catalog.proposal` holds our own view of relationships, causes and identities: never a fact, private unless a person publishes it, and shown by no read but `api.proposals` and `api.change_explanation`. `api.changes_since` and `api.current_facts` gain columns; `api.entity_history` and `api.change_explanation` are new; search maps a merged record to its winner.

Contract **0.10.0** closes two gaps in the evidence trail of a research mission. `orchestration.intent_type` declares
`capture_registration`, so a Knowledge Services capture registration (`source_prepare_captured`, written as `executor_service`) files an
operation intent, a receipt and receipt targets (the capture as subject, its source and fetch as provenance) instead of reporting
`INTENT_TYPE_UNDECLARED`; the receipt-target checks already allowed those targets. `verification.chain_anchor`, behind every new evidence
anchor of `api.record_claim` and `api.record_probe_run`, refuses a unit with no text (NULL, empty or only whitespace) with
`QUOTE_NOT_IN_UNIT` and a quote of only whitespace with `QUOTE_REQUIRED`; before, a quote of tabs, newlines or no-break spaces normalised
to nothing and was accepted against any unit. No error code was added. `app_reader` loses its SELECT on `content.document_about_entity`
(row-secured, no policy for it; it reads documents' entities through owner-run `api` views), and the suite's "no grant without a usable
policy" rule now covers every bounded role. For a type consumer of 0.9.0 nothing changes (`src/database.generated.ts` is unchanged).
Suite: `supabase/tests/governed_chain_writes.sql` (72 assertions). `npm run pack:contract` builds `aiengineer-database-contract-0.10.0.tgz`.

Contract **0.9.0** gives an authoring agent the reads and the hand-off it lacked, inside the product API (`api.product_read` /
`api.product_command`, same signatures and grants): `list_workspaces` (the caller's own memberships, narrowed by a client grant that names
workspaces), `get_revision_structure` (a saved revision's bindings, parts, outcomes, requirements with their routes, prerequisites, runtime
requirements and statements, for members of its workspace), `mark_ready_for_review` (the author's own act: an `authoring.event` of kind
`revision_proposed` with the closure the database computes; it records no review) and `list_reviews` (requests with a derived status, the reviews
recorded since, replies in the hand-over conversation). Two new dispatchers, `product.dispatch_authoring_read` and
`product.dispatch_authoring_command`, are executable by no role but their owner. For a type consumer of 0.8.0 it is additive (`src/database.generated.ts` gains the two product
functions; no table or column changed). Suite:
`supabase/tests/authoring_review_reads.sql`. Task pages: [read back a revision](workspace/tasks/read-back-saved-revision.md),
[hand over for review](workspace/tasks/hand-over-for-review.md). `npm run pack:contract` builds `aiengineer-database-contract-0.9.0.tgz`.

Contract **0.8.0** adds the governed writes of the research verification chain: nine `api` functions (`record_claim`, `restate_claim`, `register_probe`,
`record_probe_run`, `propose_verdict`, `record_triage`, `record_source_assessment`, `raise_attention_sweep`, `settle_attention_sweep`) that a bounded agent
or service role calls instead of inserting rows. Each resolves the tenant from the session, is idempotent on a caller-supplied key, and leaves an operation
intent, a receipt and receipt targets naming the session role and the Mission Control invocation. Three rules are now enforced on the tables: a claim is
`verified` only through a Knowledge Services admission (unchanged); a row that records a person's judgment (`review_state` `human_confirmed` / `human_rejected`,
assessment `method` `reviewed`) is not writable by a bounded role; verdicts, triage rows and source assessments are append-only. It also gives
`product_api_owner` a tenant-scoped SELECT policy on the two row-secured tables its functions read (`evidence.claim`, `evidence.source_capture`) and revokes
the unused SELECT on 16 others. For a type consumer of 0.7.0 it is additive (`src/api.ts` gains the argument, result, actor, anchor and error-code types of the
nine functions). `npm run pack:contract` builds `aiengineer-database-contract-0.8.0.tgz`; Knowledge Services still vendors 0.6.0. Task pages:
[write the chain](workspace/tasks/write-verification-chain.md), [what an agent may not write](workspace/tasks/what-agents-may-not-write.md).

Contract **0.7.0** is the Build 08 knowledge continuum: the product schema (`20261105010000`–`20261105010300`), the R2 rewrite
(`corpus` became `catalog`, `knowledge` became `guidance`, `research`, `provenance` and the `public` starter tables were retired),
loops 2 to 7 (benchmarks, libraries, source intelligence, probes, verified claims, restatements), signed-in knowledge reads, and
a closed `api` surface. It is a breaking type change for a consumer of 0.6.0 (schemas renamed and dropped). Knowledge Services
still vendors the 0.6.0 tarball; `npm run pack:contract` builds `aiengineer-database-contract-0.7.0.tgz` into the git-ignored
`.scratch/release/` and prints its sha256.

**Cutting a version.** The version in `package.json` identifies one migration chain, recorded in `contract.version.json` (head,
file count, digest). `npm run version:check` (also a CI step and part of `npm test`) fails when `supabase/migrations` is newer
than the recorded head, when a file below the head changed, or when the committed schema workspace was generated under another
version or head. To cut one: bump `package.json`, run `node scripts/check-contract-version.mjs --write`, rebuild the workspace,
add a row to the table above. The schema workspace records one migration head and CI compares it with the fresh install, so
the committed workspace is built from a database whose head equals the migration head: keep one lab draft per promotion (as
0.7.0 did), or give the promoted migration the version of the last draft it folds.

The historical knowledge model is documented in [Schema summary](docs/knowledge-model/SCHEMA-SUMMARY.md) and [Migration result](docs/knowledge-model/MIGRATION-RESULT.md). Contract 0.3.0 targeted the cloud database; the populated local shared database was left unchanged. Use an explicit project ID when regenerating the cloud contract.

Contract **0.4.0** added [research report packages v1](docs/knowledge-model/REPORTS.md), deployed then to the same identified cloud project with migration head `20260913020000`. The private `research-reports` bucket stores immutable report files; table projections retain sections, assertions, coverage and ingestion lineage. [Deployment evidence](docs/knowledge-model/REPORT-CONTRACT-DEPLOYMENT.json) verifies preservation of existing report and protected starter content at that time. Import report row types from `@aiengineer/database-contract/reports`.

## Contract 0.5.0: Sprint V cutover (committed; installed at W0)

Migration `20261025010000_withdraw_legacy_verification_truth` withdraws the AIDB-owned verification,
report-seal and recovery truth now owned by the common `knowledge_verification` component (KS
`packages/knowledge-db-contract`, originally pinned at 2.4.0, now **2.7.0** in the [current record](contract.version.json)):
`evidence.verification_run/finding`, `executable_verification`, `claim_evidence_assessment`, the
verification case and adjudication ledgers, the drift revalidation outbox, `research.report_package_seal`,
`report_assessment`, `report_ingestion_link` and the `knowledge_service.recovery_*` ledger. A claim reaches
`verified` only under a receipt bound to an admitted use decision; the v1 report projection is closed for
new rows (`REPORT_V1_WITHDRAWN`). Removed type exports: `ResearchReportSeal`, `ResearchReportIngestionLink`,
`ResearchReportAssessment` (replaced by the `ResearchReportV2*` projection rows). This is a breaking type
change for consumers still pinned to 0.4.16.

The component must be installed **before** these migrations (`20261024010000` refuses otherwise), so
`db:start`/`db:migrate` alone no longer build a fresh database. Use the root installer against an
explicitly disposable workdir (`project_id = "disposable-*"`, database container started first):

```sh
npx supabase db start --workdir <disposable-workdir>
node scripts/install-ai-engineer.mjs --workdir <disposable-workdir>   --component-installation-id <uuid> --mc-installation-id <uuid> [--skip-mission-control]
```

It installs the pinned component (version + digest checked) with the KS CLI, applies this repository's
migrations, verifies the binding pin, capability grants, custody RLS and that the `api` surface is closed (no `api` routine
executable and no `api` relation readable by PUBLIC or `anon`; `API_SURFACE_OPEN` otherwise), installs Mission Control
2.1.0 through `mc-db-contract` from the checkout selected by `--mc-root`, stamps the release and writes a JSON receipt.
The KS component pin is the single `KS_COMPONENT_PIN` line. Keep the same `--component-installation-id` on retry.
`--ks-root` selects the KS checkout (default
`../../platform/agent-knowledge-services`) and `--ks-component-root` an explicit component tree (the pin still applies). Every step is
idempotent; rerun after an interruption; a repeat run reports `changed: false`. The `seal-key` step (OVE-169 W1 D25)
pins the PUBLIC half of the KS executor's run-seal key in `knowledge_verification.seal_signing_key` through the KS CLI
`knowledge-db seal-key` (derived from the private PEM, never printed; `current` on repeat, `SEAL_KEY_CONFLICT` for another
key under the id, `--retire-seal-key-ids` moves earlier ids to `retiring`). It reads `--seal-key-id`/`--seal-key-file`/
`--seal-issuer`, else `KS_KNOWLEDGE_SEAL_KEY_ID`/`KS_KNOWLEDGE_SEAL_KEY_FILE`/`KS_KNOWLEDGE_SEAL_ISSUER`/
`KS_KNOWLEDGE_SEAL_RETIRE_KEY_IDS` (the runtime generator's `install.env`). `--remote-reinstall` refuses `SEAL_KEY_REQUIRED` without a key unless
`--no-seal-key` is passed; a local run without one warns on stderr and skips; until a key
is registered `report.seal` refuses `CAPABILITY_UNAVAILABLE` / `seal_key_unregistered`. It refuses the shared
`aiengineer` project (`DISPOSABLE_PROJECT_REQUIRED`) unless the remote-reinstall flag below is used.

### Remote reinstall and wipe (Sprint OC WI-24)

**Held.** Read the [release hold](docs/DATABASE.md#release-hold-2026-12-12) and [recovery prerequisites](docs/CLOUD.md#hosted-transition) first. The historical interface below is outside cloud development.

The owner-declared disposable remote (Mission Control `deployments/ai-engineer/target.toml`, OC-D184) is reinstalled
by wiping what this repository and its components own and running the same installer against that target file. Both
commands pass the gates in [`scripts/install-target.mjs`](scripts/install-target.mjs), in order:

1. `--confirm-target` equals the file's `<project_ref>:<installation_id>`.
2. The credential in the variable named by `database_url_env` addresses exactly its host/port/user/database; a
   non-loopback host needs `sslmode=require|verify-ca|verify-full` (`require` encrypts without verifying, as libpq).
3. Identity: installation rows in `mission_control.application_installation` must all carry that ref, id and
   application. `--identity-evidence <file>` is checked in full whenever it is supplied, and is the only proof for a
   pre-1.6.0 Mission Control (`mission_control` present, no row; the remote stops at 0044). With no `mission_control`
   at all (e.g. after a wipe) the exact route (`postgres.<ref>` pooler login or `db.<ref>.supabase.co`) or the
   evidence proves it.

```sh
# from this repository root, with AIENG_DB_ADMIN_DSN (the target's database_url_env) exported or in .env (values never printed)
T=../../platform/agentic-mission-control/deployments/ai-engineer/target.toml
node scripts/install-ai-engineer.mjs wipe --dry-run --target $T --confirm-target <ref>:<installation_id> --identity-evidence <file> [flags]
node scripts/install-ai-engineer.mjs wipe --target $T --confirm-target <ref>:<installation_id> --identity-evidence <file> [same flags] \
  --from-dry-run .scratch/sprint-oc/evidence/wipe/dry-run-<ref>-<stamp>.json
node scripts/install-ai-engineer.mjs --remote-reinstall --target $T --confirm-target <ref>:<installation_id> --component-installation-id <uuid> \
  [--seal-key-id <KS_KNOWLEDGE_SEAL_KEY_ID> --seal-key-file <runtime/ai-engineer/ks-seal.pem>]
```

Flags (identical on the dry-run and the real run, compared order-insensitively): `--drop-public-extra a,b`, `--keep-public-extra c`,
`--allow-extra-relations schema.rel,...`, `--allow-sessions`, `--schemas a,b`.

Identity evidence is JSON written by the operator from the Supabase management API, under 24 h old. Its `project_ref`,
`name` and `installation_id` must equal the target's `project_ref`, `project_label` and `installation_id`, the route
must carry the ref, and `system_identifier` must equal `select system_identifier::text from pg_control_system()` read
over the DSN (`TARGET_SYSTEM_IDENTIFIER_MISMATCH` otherwise):
`{"source": "management-api", "project_ref": "...", "name": "...", "region": "...", "installation_id": "...", "system_identifier": "...", "observed_at": "<ISO-8601>"}`.

- **Wipe**, one transaction per step, Mission Control last: (1) the `public` objects the migration chain creates
  (pinned in [`scripts/install-manifest.json`](scripts/install-manifest.json): 41 tables, 3 functions, 17 types) and
  its `storage.objects` trigger and policies, by name; (2) the 18 domain schemas; (3) every row of
  `supabase_migrations.schema_migrations` (the disposable project's ledger, versions recorded); (4) `knowledge_service`,
  `knowledge_verification`; (5) `capability_search` (MC legacy), `mission_control_runtime`, `mission_control_search`,
  `mission_control`. It never drops a database, the `public` schema, extension-owned objects, buckets or stored objects
  (orphaned objects are counted per bucket in the receipt).
- **All or nothing.** A real wipe requires `--from-dry-run`: a `dry-run-clear` receipt of the same target, installation
  id, schemas and flags, under 2 h old (`WIPE_DRY_RUN_REQUIRED`, `_BLOCKED`, `_STALE`, `_MISMATCH`). Before committing
  anything it re-runs the whole plan as a dry-run; any blocker refuses with `WIPE_PLAN_BLOCKED`, and an inventory
  digest (objects per step, cascade dependents, `public` manifest and extra sets, ledger versions; not row counts)
  different from the receipt's refuses with `WIPE_DRY_RUN_MISMATCH`. Nothing is changed in either case.
- **Blockers**: a `public` object outside the manifest not named in `--drop-public-extra`/`--keep-public-extra`
  (`WIPE_PUBLIC_EXTRA`); an allow-listed schema not owned by the target's session user
  (`WIPE_SCHEMA_OWNER_UNEXPECTED`) or holding a relation the migrations do not create, unless named in
  `--allow-extra-relations` (`WIPE_UNEXPECTED_RELATION`); a non-platform session on the database unless
  `--allow-sessions` (`WIPE_SESSIONS_ACTIVE`; platform = `authenticator`, `dashboard_user`, `supabase_admin`,
  `supabase_auth_admin`, `supabase_storage_admin`, `supabase_realtime_admin`, `pgbouncer`, `supabase_replication_admin`,
  `supabase_read_only_user`, and `postgres` sessions of Supabase Studio, pg_meta or PostgREST); and any cascade that
  would remove something outside what the plan removes (`WIPE_CASCADE_OUTSIDE_ALLOW_LIST`, now also covering indexes,
  column defaults, rules and extended statistics): only the planned objects and the policies, triggers, constraints,
  indexes, rules and statistics of the manifest's own tables may go, so a kept extra view on a manifest table,
  or a trigger on a kept table that calls a manifest function, blocks. Absent objects are no-ops.
- **`--dry-run`** runs every gate and every step with a 5 s lock timeout and rolls each back. Its receipt lists, per
  step, object counts and relation names, estimated rows, cascade dependents and blockers; for `public`, exact
  `count(*)` of every manifest table and extra, and the extra objects; the ledger versions to delete; orphaned storage
  objects per bucket; every other client session (`usename`, `application_name`, state, `backend_start`; never query
  text; background workers such as autovacuum are not sessions);
  and the inventory digest. Status `dry-run-clear` or `dry-run-blocked`.
- Receipts: `.scratch/sprint-oc/evidence/wipe/{dry-run,wipe}-<ref>-<UTC>-<tag>.json` plus a `.txt` summary and a
  `.journal.jsonl` of step starts/ends, always written (also for a refusal or a failure, with `failedStep`); target,
  identity, schemas, timestamp and actor, never a credential. `--evidence-dir` must be git-ignored.
- **Remote reinstall** replaces the disposable-workdir gate with gates 1–3, runs domain migrations through
  `supabase migration up --db-url` (the CLI has no environment-variable form, so the DSN is an argument of a
  shell-less child process; output is scrubbed), and installs Mission Control with the target file and its
  `installation_id`. Fresh = wipe + install; repeat = install again and observe `changed: false`; interrupted =
  kill it, rerun (the dead run's lock is taken over).
- Migrations that touch objects a wipe keeps are idempotent: the `research_starter_videos` channel FK, the
  `factory_runtime_event` checks and the `registered_storage_delete_guard` trigger drop-if-exist before re-adding.
- Refusal codes (exit 2): `CONFIRM_TARGET_REQUIRED`, `CONFIRM_TARGET_MISMATCH`, `TARGET_REQUIRED`, `TARGET_INVALID`,
  `TARGET_DSN_MISSING`, `TARGET_DSN_MISMATCH`, `TARGET_DSN_TLS_REQUIRED`, `TARGET_INSPECT_FAILED`,
  `TARGET_IDENTITY_MISMATCH`, `TARGET_IDENTITY_UNPROVEN`, `TARGET_SYSTEM_IDENTIFIER_MISMATCH`,
  `TARGET_SYSTEM_IDENTIFIER_UNREADABLE`, `IDENTITY_EVIDENCE_INVALID`, `WIPE_SCHEMA_NOT_ALLOWED`, `WIPE_MANIFEST_STALE`,
  `WIPE_PUBLIC_EXTRA`, `WIPE_EXTENSION_OBJECT`, `WIPE_SCHEMA_OWNER_UNEXPECTED`, `WIPE_UNEXPECTED_RELATION`,
  `WIPE_SESSIONS_ACTIVE`, `WIPE_CASCADE_OUTSIDE_ALLOW_LIST`, `WIPE_LOCK_TIMEOUT`, `WIPE_PLAN_BLOCKED`,
  `WIPE_DRY_RUN_REQUIRED`, `WIPE_DRY_RUN_BLOCKED`, `WIPE_DRY_RUN_STALE`, `WIPE_DRY_RUN_MISMATCH`,
  `EVIDENCE_DIR_NOT_IGNORED`, `REMOTE_REINSTALL_FLAG_REQUIRED`, `REMOTE_REINSTALL_CONFLICT`,
  `MC_INSTALLATION_ID_MISMATCH`.
- **Manifest**: regenerate after any migration change with `node scripts/install-manifest.mjs --admin-dsn-env <NAME> --container <name>`
  (`--check` to verify); the wipe refuses a manifest that predates `supabase/migrations` (`WIPE_MANIFEST_STALE`).
- **Tests**: `npm run test:installer`. With `INSTALL_WIPE_PG_ADMIN_DSN` (loopback admin DSN) and `INSTALL_WIPE_PG_CONTAINER` they replay the full
  chain on throwaway `disposable_*` databases: the real installer in remote mode (crash after domain migrations,
  resume, repeat `changed: false`), a remote-like state (foreign ledger rows, extra `public` objects, an unknown
  relation, storage objects, application and platform sessions), dry-run, every refusal, a late blocker after a clean
  dry-run that commits nothing, stale/mismatched/changed receipts, kept extras protected from cascades, wipe,
  re-wipe, reinstall and catalog equality with the fresh install; a simulated legacy Mission Control (0044, no
  identity table) with evidence bound by `system_identifier`; cast, column and owner refusals.
- **Local Supabase stub** (tests and manifest only, never a Supabase project; set `INSTALL_WIPE_PG_CONTAINER` to the
  container that publishes the admin DSN's port): [`scripts/supabase-stub/`](scripts/supabase-stub/) creates, inside
  each throwaway database, schemas `auth`, `storage`, `extensions` and the database `search_path`
  `"$user", public, extensions`; `auth.users(id)` and `auth.jwt()`; `storage.buckets`, `storage.objects` (RLS on) and
  `storage.foldername()`; `pgcrypto` in `extensions`. Cluster-wide pieces leave no shared state: roles `anon`,
  `authenticated`, `service_role`, `postgres` (NOLOGIN) are created only when absent and dropped after the run (so are
  the chain's app roles when the run created them); the stub `pg_jsonschema` extension (its `jsonb_matches_schema()`
  always returns true) has its files on the server only while one test database registers it, then they are deleted,
  so no other database can create it. The run refuses to start if `pg_jsonschema` files already exist there.
  GoTrue, Storage API, PostgREST, Realtime, Vault and Supabase's own grants are not stubbed.

## Schema boundaries

Contract **0.4.16** includes explicit recovery-original references to either a native
`knowledge_service.operation` or an `orchestration.operation_intent` of kind
`verify_claim`. Tenant-scoped foreign keys and an exclusive-source constraint
preserve authority. Equal bindings can retain distinct original claim IDs within
one case; immutable unique binding ownership prevents resetting them through another
case, including under repeatable-read and serializable transactions. Migration
head `20260916020200` is verified on
the guarded pre-Mission-Control disposable databases; this is not a deployment
claim for the populated shared or cloud database.

- `api` is the application-facing Data API surface (L1 catalog views such as `api.models`, L2 functions such as `api.changes_since`, L3 `api.search_knowledge` for a signed-in session, `api.search_unified` for trusted callers). It is closed by default since `20261116120000`: each function is granted to named roles, `anon` holds nothing, and a migration that creates an `api` function revokes EXECUTE from PUBLIC itself (PostgreSQL grants it on creation). `supabase/tests/api_default_closed.sql` and the installer fail otherwise. Since `20261116130000` it also holds the governed writes of the verification chain, granted to bounded service roles only (`supabase/tests/governed_chain_writes.sql`).
- `catalog`, `content`, `temporal`, `evidence`, `verification`, `acquisition`, `guidance`, `retrieval`, `ranking`, `taxonomy`, `staging` and the product schemas (`authoring`, `learning`, `access`, `library`, `inquiry`, `conversation`, `dataset`, `product`) are internal database namespaces. `public` holds no retained families any more (the pre-research `public.research_*`, the factory tables, `research`, `provenance` and `research_private` were retired by the Build 08 R2 draft; lab only until promoted).

The generated contract includes internal schemas for server-side consumers. This does not expose those schemas through PostgREST; Data API exposure remains controlled by `supabase/config.toml`, grants, and RLS.

## Local workflow

**Release path (integrator decision, SV-17, 2026-10-25).** `scripts/install-ai-engineer.mjs` is the only release
and fresh-install path. `db:start`, `db:migrate` and `scripts/apply-disposable-migration.mjs` remain disposable
development tools for incremental local work; they are never a release, cutover or service-startup path.

Use the pinned Supabase CLI from this repository (development only). pnpm (`packageManager` in `package.json`) installs
dependencies from `pnpm-lock.yaml`, the only lockfile; scripts run with `npm run` or `pnpm run`:

```sh
pnpm install
npm run db:start
npm run db:migrate
npm run types:generate
```

Commit each migration and its regenerated `src/database.generated.ts` in the same change.

`db:migrate` incrementally applies pending migrations to the local database. The shared `aiengineer` project contains accumulated source captures, provider receipts and accounting evidence; resetting it destroys those registrations even when physical Storage files survive. `db:reset` therefore refuses the shared project and all caller-supplied target arguments. Fresh-chain proofs belong in a separate workspace with an explicit `vfy-` or `disposable-` project identity. Preserve populated data before migration work, and retain isolated proof receipts and volumes. Do not change the shared project identity to bypass this guard.

CI (`.github/workflows/contract.yml`) proves the head on a fresh install from empty: `npm run typecheck`, `npm test`,
`npm run version:check`, the root installer twice (the repeat must change nothing), every SQL suite under `supabase/tests` that
applies to the head (a suite fails on a psql error, a pgTAP `not ok` or a plan mismatch; the few left out are named in the
workflow with their reason), the generated types, and `workspace:check` and `workspace:validate` against the installed database.
Locally, contract drift is detected with:

```sh
npm run types:check
```

When local PostgreSQL is available but Docker management is unavailable, use the
pinned Node generator with `AIENG_DB_LOCAL_DSN` (loopback DSN, from the environment or this repository's `.env`):

```sh
corepack pnpm types:generate:native
corepack pnpm types:check:native
```

This opt-in mode accepts only `postgres` on a loopback port (54322, or 55822 for the canonical `aieng-local`), passes only `AIENG_DB_LOCAL_DSN`
(never the rest of `.env`) to the generator process, and forces read-only database sessions with bounded queries. It uses the same
canonical schema list and writes the generated file only after successful
introspection. Linked/project targets are rejected. The pinned `postgres-meta`
0.95.2 output is structurally equivalent to the preceding generated contract;
formatting can differ from other CLI generator versions. The usual CLI commands
remain available for their configured environments.

## Environment

Database variables are `AIENG_DB_ADMIN_DSN` (installers; schema-workspace only with `--target remote`), `AIENG_DB_LOCAL_DSN` (loopback typegen and disposable installs) and the declared-but-unread `AIENG_DB_PROJECT_REF`. Package scripts load a git-ignored `.env` through `node --env-file-if-exists=.env`; copy `.env.example`. Every name, reader and failure mode: [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) and `config/env.registry.yaml`. Older names (`POSTGRES_URL*`, `MC_INSTALL_DISPOSABLE_DSN`) are no longer read.

## Consuming the contract

Install a pinned commit or release of this repository. Import only types:

```ts
import type { Database } from "@aiengineer/database-contract";
import type { ApiModel, ApiSearchHit } from "@aiengineer/database-contract/api";
```

Supabase-generated types describe rows, inserts, updates, enums, and functions. They do not validate arbitrary SQL strings passed to `pg` at compile time.
