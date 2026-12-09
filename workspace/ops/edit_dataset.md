---
id: "op:edit_dataset"
kind: operation
name: edit_dataset
dispatcher: research
function: product.dispatch_research_command
call: api.product_command
lens: ours
relations: []
tokens: [edit_dataset, research, api.product_command]
workspace_fingerprint: "sha256:05776aaa7d10c43050c5c5f68ceed462f4c0fe5966032e10f775cb877d4f5bed"
---
# edit_dataset

Product operation: the `when 'edit_dataset' then` arm of [`product.dispatch_research_command`](../functions/product/dispatch_research_command.md) (dispatcher `research`), reached through [`api.product_command`](../functions/api/product_command.md). Derived from the function body; relation list is best effort.

## How to call

```sql
select api.product_command(p_workspace_id, 'edit_dataset', p_idempotency_key, p_expected_head, p_payload)
```
Execute: `authenticated`. The payload is a JSON object; errors come back as `product.fail(code, detail)` exceptions.

## Relations the arm touches

_None._

## Helpers called

[`product.dataset_draft_no`](../functions/product/dataset_draft_no.md), [`product.dataset_edit`](../functions/product/dataset_edit.md), [`product.dataset_work`](../functions/product/dataset_work.md), [`product.require_role`](../functions/product/require_role.md)
