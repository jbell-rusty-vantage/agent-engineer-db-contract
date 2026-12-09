---
id: "fn:catalog.with_merged(uuid[])"
kind: function
schema: catalog
name: with_merged
domain: identity
lens: corpus
overloads: ["fn:catalog.with_merged(uuid[])"]
security: definer
volatility: stable
executors: [anon, app_reader, authenticated, control_plane, executor_service, pipeline_agent, service_role, verifier_agent]
raises: []
touches: { reads: [catalog.entity], writes: [] }
tokens: [catalog, with_merged, catalog.with_merged]
defined_in: ["20261119120000_build09_rv01_change_reasons_identity_proposals.sql"]
workspace_fingerprint: "sha256:05776aaa7d10c43050c5c5f68ceed462f4c0fe5966032e10f775cb877d4f5bed"
---
# catalog.with_merged

Domain `identity`, lens `corpus`.

## with_merged(uuid[]) → uuid[]

function, stable, security definer, language sql, config `search_path=""`. The given records plus every record merged into them.

| Argument | Type | Default | Mode |
| --- | --- | --- | --- |
| `p_ids` | `uuid[]` | — | — |

Execute: `anon`, `app_reader`, `authenticated`, `control_plane`, `executor_service`, `pipeline_agent`, `service_role`, `verifier_agent`.

Touches (best effort): reads [`catalog.entity`](../../relations/catalog/entity.md); writes —; calls [`catalog.canonical_entity`](canonical_entity.md).

TypeScript: `Database["catalog"]["Functions"]["with_merged"]`.

Defined in: `20261119120000_build09_rv01_change_reasons_identity_proposals.sql`.
