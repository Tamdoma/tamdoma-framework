# Index From CSV (quote)

## Purpose
Quote a satellite network's `indexable-urls.csv` for indexing. The CSV is accepted only when it matches the derivation from the bound network's latest live (non-dry) DONE deploy; the script re-derives the expected lines from the ledger, config and each live site's on-disk sitemap and halts on any mismatch. This phase spends nothing.

## Inputs
- `network_id` from blueprint bindings and `deploy_log_path` from the latest live network-deploy handoff's outputs.log_path. Omit the log field for `none`. For a paid provider its DONE sidecar and INDEXABLE_URLS line must match the network CSV.
- `indexer`: `prime | monkey | none`, chosen by the operator before quote dispatch. No default.
- `handoff.outputs.log_path`: required execution log path.

## Procedure
1. Read the handoff JSON before doing any work.
2. Derive the network root for the record from `network_id` through `lib/network-paths.ts`.
3. Write a quote request JSON file.

```json
{
  "action": "quote",
  "record_path": "<network_root>/indexing-record.json",
  "indexer": "<indexer>",
  "source": {
    "kind": "csv",
    "network_id": "<network_id>",
    "deploy_log_path": "<deploy_log_path>"
  }
}
```

4. Run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

5. Parse the runner's single stdout line as JSON. HALT when `status` is `halted` (missing or empty CSV, or a CSV not written by the latest live deploy, or a Prime quote whose bound network config has no nonblank `client.name`).
6. Write the log summary with `quote_id`, indexer, new pages, already-confirmed pages, duplicates dropped, cost, balance and `secret_refs` fields. The execution log must carry a `quote_id: <id>` line, alone on its own line; the checkpoint captures this ID on approval. For a Prime quote, each batch's `project_name` (`PBN - <client.name>` from the bound network config, with ` - part <n>` on the second and later batches) goes in the handoff notes the post-phase checkpoint presents before approval, so the operator approves the name Prime will create the project under.
7. Return `DONE`. The walk stops at this phase's checkpoint for the operator's approval; SKIP is refused. `indexer: none` quotes no pages and the paid step then ends with no call.

## Validation Checklist
- [ ] Paths derived from `network_id` through `lib/network-paths.ts`.
- [ ] Request JSON used `action: "quote"` with the CSV source naming the network and deploy log.
- [ ] Runner stdout parsed as exactly one JSON object.
- [ ] Log carries the `quote_id:` line alone on its own line, and for Prime the handoff notes carry each batch's `project_name`.
- [ ] HALT propagated when the runner returned `status: "halted"`.
