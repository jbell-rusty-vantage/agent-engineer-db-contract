# Install a target

Builds an AI Engineer database from nothing, or brings one to the current head, in one ordered, idempotent,
interrupt-safe run: the pinned Knowledge Services `knowledge_verification` component, this repository's
`supabase/migrations`, the custody and grant checks (including the closed `api` surface), the KS seal key, the Mission
Control common release, the release stamp (`util.database_release`, exposed through
`api.database_release()`; [version and release](version-and-release.md#database)), and a JSON receipt
(`changed: false` when nothing was applied). `--release <version>` installs a named earlier release from
[`releases/`](../releases) on a local disposable target, which is how an upgrade is proven. It is the only release and
fresh-install path; `db:start`, `db:migrate` and `scripts/apply-disposable-migration.mjs` are development tools.

- Code: [`scripts/install-ai-engineer.mjs`](../scripts/install-ai-engineer.mjs) (steps in its header),
  [`scripts/install-target.mjs`](../scripts/install-target.mjs) (remote gates),
  [`scripts/install-manifest.json`](../scripts/install-manifest.json) (what a wipe may remove).
- Tests: [`scripts/install-target.test.mjs`](../scripts/install-target.test.mjs) (`npm run test:installer`); the
  database-backed cases run only with a loopback `INSTALL_WIPE_PG_ADMIN_DSN` / `INSTALL_SEAL_PG_ADMIN_DSN`.
- Full reference: the README sections "Contract 0.5.0" and "Remote reinstall and wipe" ([README](../README.md#remote-reinstall-and-wipe-sprint-oc-wi-24)).

## Local disposable (the default)

For cloud tasks use [the isolated procedure](../docs/CLOUD.md), which adds project, installation, container and loopback checks. The canonical local store also has a `disposable-` prefix and must never be used for tests.

Refuses any workdir whose `project_id` is not `disposable-*` (`DISPOSABLE_PROJECT_REQUIRED`), so the populated shared
`aiengineer` stack is never the target. What CI runs (`./dev slow` prints all of it):

```sh
npx supabase db start --workdir .ci/disposable          # a copy of supabase/config.toml with project_id = "disposable-ci-aidb"
node scripts/install-ai-engineer.mjs --workdir .ci/disposable --ks-root .ci/knowledge-services \
  --component-installation-id 0195f0a0-5b08-7000-8000-0000000c1a1d --skip-mission-control --receipt .ci/install-receipt.json
```

Run it twice: the second receipt must say `changed: false`.

## Remote reinstall (aieng-db, `wkythqbofmckbuoothhn`)

**Held** pending [identity, release lock and restore evidence](../docs/CLOUD.md#hosted-transition).

Only with `--remote-reinstall --target <Mission Control deployments/ai-engineer/target.toml> --confirm-target
<project_ref>:<installation_id>`, after `wipe --dry-run` and `wipe --from-dry-run <receipt>`. The gates, in order:

1. `--confirm-target` equals the target file's `<project_ref>:<installation_id>`;
2. the DSN in the variable the target names (`database_url_env`, i.e. `AIENG_DB_ADMIN_DSN`) addresses exactly its
   host, port, user and database, with TLS off loopback;
3. identity: the Mission Control installation rows, or `--identity-evidence` (management API, under 24 h, bound by
   `system_identifier`).

A wipe never drops a database, the `public` schema, buckets or stored objects; it is all-or-nothing against a fresh
dry-run receipt. A remote reinstall needs a seal key (`SEAL_KEY_REQUIRED`) unless `--no-seal-key`.

<a id="wipe-manifest"></a>
## The wipe manifest

[`scripts/install-manifest.json`](../scripts/install-manifest.json) lists what the migration chain creates at its head:
the relations inside each schema and the objects it puts in `public` and `storage`. A wipe drops only the schemas on
the allow-list (`DOMAIN_SCHEMAS` in [`scripts/install-target.mjs`](../scripts/install-target.mjs)) and refuses a
relation the manifest does not know. Regenerate it after every migration change:

```sh
docker run -d --name <name> -e POSTGRES_PASSWORD=<local only> -p 127.0.0.1:<port>:5432 pgvector/pgvector:pg17
<NAME>=postgresql://postgres:<local only>@127.0.0.1:<port>/postgres node scripts/install-manifest.mjs --admin-dsn-env <NAME> --container <name>
npm run test:installer      # 36 pass without a database
```

Regenerated on 2026-11-20 for the 207-migration chain (D-120). What changed since the 2026-11-05 manifest: the chain
leaves no relation in `public` (Build 08 dropped the 41 `public.research_*` and `public.factory_*` tables); schemas
`acquisition`, `catalog`, `guidance` and `verification` are present; `corpus`, `knowledge`, `provenance`, `research` and
`research_private` are gone at the head. The allow-list keeps those five names, because a database at an earlier
release still holds them.

Two limits, both for the release to `aieng-db` (step S3):

- **The manifest describes the head, not an earlier release.** `aieng-db` ran 0.6.0 until 2026-11-26, when it was
  upgraded in place to 0.12.0 without a wipe (REL-S1). A wipe of a database at an earlier release with this manifest
  reports the relations the chain later dropped or renamed as `WIPE_UNEXPECTED_RELATION`, unless each is named with
  `--allow-extra-relations`. The 2026-11-05 manifest is in this repository's history (`git show v0.12.0:scripts/install-manifest.json`).
  For the checkpoint release the owner chose the upgrade in place (D-122).
- **Five database-backed tests still build a state from before Build 08** (a view on `public.research_starter_channels`,
  manifest tables in `public`). They run only with `INSTALL_WIPE_PG_ADMIN_DSN` and `INSTALL_WIPE_PG_CONTAINER`, so CI
  and the default run do not see them: the remote-like dry run, F1, F2, the full wipe, and the reinstall after the
  wipe. They need new fixtures before a wipe is trusted. The other database-backed cases pass, including the full
  chain in remote mode with a crash and a resume, the re-wipe, and both in-place component upgrades.

## Gotchas

- The remote is a separate authority: John's explicit go, resolved from the
  [data-plane registry](../../../docs/navigation/DATA-PLANES-AND-CREDENTIALS.md). About 33,000 paid transcript and
  intent objects live in the same project's Storage; a wipe keeps them, orphaned (counted per bucket in its receipt).
- These gates are unchanged by the kit. The schema workspace's own connection (local by default) is separate:
  [schema workspace](schema-workspace.md#connection).
- Mission Control's [`target.toml`](../../../platform/agentic-mission-control/deployments/ai-engineer/target.toml) still says
  `environment = "production"` and `release.lock.json` pins 1.4.2 (schema brief §3 e, m).
