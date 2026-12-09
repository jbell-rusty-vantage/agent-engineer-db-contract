---
id: "fn:verification.chain_fail(text,text,text)"
kind: function
schema: verification
name: chain_fail
domain: evidence
lens: evidence
overloads: ["fn:verification.chain_fail(text,text,text)"]
security: invoker
volatility: volatile
executors: []
raises: ["%"]
touches: { reads: [], writes: [] }
tokens: [verification, chain_fail, verification.chain_fail]
defined_in: ["20261116130000_build08_governed_chain_writes.sql"]
workspace_fingerprint: "sha256:05776aaa7d10c43050c5c5f68ceed462f4c0fe5966032e10f775cb877d4f5bed"
---
# verification.chain_fail

Domain `evidence`, lens `evidence`.

## chain_fail(text, text, text) → void

function, volatile, security invoker, language plpgsql, config `search_path=""`.

| Argument | Type | Default | Mode |
| --- | --- | --- | --- |
| `p_code` | `text` | — | — |
| `p_state` | `text` | — | — |
| `p_detail` | `text` | `NULL::text` | — |

Execute: no configured role.

Raises (mechanically extracted): `%`.

TypeScript: `Database["verification"]["Functions"]["chain_fail"]`.

Defined in: `20261116130000_build08_governed_chain_writes.sql`.
