# Index From CSV (quote)

## Purpose
Quote a satellite network's `indexable-urls.csv` for indexing. The CSV is accepted only when it matches the derivation from the bound network's latest live (non-dry) DONE deploy; the script re-derives the expected lines from the ledger, config and each live site's on-disk sitemap and halts on any mismatch. This phase spends nothing.

## Inputs
- `network_id`: blueprint binding. Derive `network_root`, `ledger_path` and `config_path` from it through `lib/network-paths.ts` (`networkArtifactRoot`, `networkLedgerPath`, `networkConfigPath`), as every satellite phase does; the CSV sits at `<network_root>/indexable-urls.csv` and the record at `<network_root>/indexing-record.json`.
- `indexer`: `prime | monkey | none`, from the operator at the checkpoint. No default.
- `handoff.outputs.log_path`: required execution log path.

## Procedure
1. Read the handoff JSON before doing any work.
2. Derive the four paths from `network_id` through `lib/network-paths.ts`.
3. Write a quote request JSON file:

```json
{
  "action": "quote",
  "record_path": "<network_root>/indexing-record.json",
  "indexer": "<indexer>",
  "source": {
    "kind": "csv",
    "csv_path": "<network_root>/indexable-urls.csv",
    "network_root": "<network_root>",
    "ledger_path": "<ledger_path>",
    "config_path": "<config_path>"
  }
}
```

4. Run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

5. Parse the runner's single stdout line as JSON. HALT when `status` is `halted` (missing or empty CSV, or a CSV not written by the latest live deploy).
6. Write the log summary with `quote_id`, indexer, new pages, already-confirmed pages, duplicates dropped, cost, balance and `secret_refs` fields. The execution log must carry a `quote_id: <id>` line; the paid phase reads the approved quote id from this log.
7. Return `DONE`. The walk stops at this phase's checkpoint for the operator's approval; SKIP is refused. `indexer: none` quotes no pages and the paid step then ends with no call.

## Validation Checklist
- [ ] Paths derived from `network_id` through `lib/network-paths.ts`.
- [ ] Request JSON used `action: "quote"` with the CSV source naming all four paths.
- [ ] Runner stdout parsed as exactly one JSON object.
- [ ] Log carries the `quote_id:` line.
- [ ] HALT propagated when the runner returned `status: "halted"`.
