---
id: "fn:catalog._reopen_segment(uuid,text)"
kind: function
schema: catalog
name: _reopen_segment
domain: identity
lens: corpus
overloads: ["fn:catalog._reopen_segment(uuid,text)"]
security: invoker
volatility: volatile
executors: []
raises: []
touches: { reads: [], writes: [evidence.segment_support, temporal.segment] }
tokens: [catalog, _reopen_segment, catalog._reopen_segment]
defined_in: ["20261119120000_build09_rv01_change_reasons_identity_proposals.sql"]
workspace_fingerprint: "sha256:05776aaa7d10c43050c5c5f68ceed462f4c0fe5966032e10f775cb877d4f5bed"
---
# catalog._reopen_segment

Domain `identity`, lens `corpus`.

## _reopen_segment(uuid, text) → uuid

function, volatile, security invoker, language plpgsql, config `search_path=""`.

| Argument | Type | Default | Mode |
| --- | --- | --- | --- |
| `p_segment` | `uuid` | — | — |
| `p_reason` | `text` | — | — |

Execute: no configured role.

Touches (best effort): reads —; writes [`evidence.segment_support`](../../relations/evidence/segment_support.md), [`temporal.segment`](../../relations/temporal/segment.md); calls [`util.current_tenant_id`](../util/current_tenant_id.md).

TypeScript: `Database["catalog"]["Functions"]["_reopen_segment"]`.

Defined in: `20261119120000_build09_rv01_change_reasons_identity_proposals.sql`.
