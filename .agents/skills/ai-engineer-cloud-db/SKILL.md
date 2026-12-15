---
name: ai-engineer-cloud-db
description: Check the AI Engineer aggregate release, scoped task logins, development seed editions, recovery and refusal evidence for isolated BellLabs Claude Code and Codex tasks.
---

# Verify the task database

Read [the cloud procedure](../../../docs/CLOUD.md), [the pinned release](../../../contract.version.json) and [the seed manifest](../../../seeds/development/manifest.json). Run `./dev status` from the contract checkout. The shared entry on both platforms is `./belllabs-design/belllabs` from the parent of the four clones.

1. Inspect the selected commits and run `doctor`. Keep hosted credentials and private environment files out of the task. Run `install` and repeat `doctor`. Review the MC 2.1.0 aggregate pin separately from MC's own 2.1.8 stack.
2. Run `up ai-engineer`. Verify the owned project, release, KS migration digest, scoped logins and private storage. Preserve the installation UUID, tenant and state directory. A failed pin stops the affected operation. Never copy an observed digest into the reviewed settings.
3. Run `status`, `verify` and `evidence`. On retry require unchanged installer and seed receipts. Check the wrong-tenant denial and independent readback. Distinguish test results from live approvals. Hold human decisions, real spending and remote promotion.
4. Save only sanitized receipts and commit references. Run `down` to stop owned services. Resume with `up ai-engineer` in the same task. If state is lost, start fresh. Never reset an existing store.
5. For a seed change use the documented isolated upgrade proof and run `./dev check` plus `./dev trace check`. Keep both skill copies identical. An owner decision is required for release, grant, schema and generated-type policy changes.
