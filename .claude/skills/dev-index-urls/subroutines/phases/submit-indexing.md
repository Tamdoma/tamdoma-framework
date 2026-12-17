# Submit Indexing (paid step and resolution)

## Purpose
Spend the quote the operator approved at `url-indexing-quote`, and record the operator's answer when a batch is left `sent`. The indexer comes from each batch in the record, never from this phase. A POST is sent once and never retried or replayed; a batch is marked `sent` before its POST and `confirmed` after.

## Inputs
- `record_path`: the same record the quote wrote (website phase input, or `<network_root>/indexing-record.json` for a satellite network).
- The approved quote id: the `quote_id:` line in the `url-indexing-quote` phase execution log (blueprint), or the quote line the operator approved in chat (Direct Mode).
- `handoff.outputs.log_path`: required execution log path.

## Procedure
1. Read the handoff JSON. For a blueprint, the runner reads the quote ID captured from the completed quote log in the approved checkpoint outcome. Only Direct Mode adds `approved_quote_id` from the operator-approved quote.
2. Write a submit request JSON file:

```json
{
  "action": "submit",
  "record_path": "<record_path>"
}
```

3. Run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

4. Parse the runner's single stdout line as JSON.

   - `status: "halted"` with `halt.code: "SENT_BATCH_UNRESOLVED"`: a `sent` batch from an earlier run stops this run before any POST. Show the operator that batch (id, indexer, pages, balance before, current balance) and ask whether it was charged. Return the stop to the orchestrator. On a new dispatch with the answer, write a resolve request (step 5) and then resume submit. With no answer the batch stays `sent` and runs keep stopping; never resend its POST.
   - For PARTIAL_REJECT show the rejected URLs and credits from the batch result when available. Run submit again to display the unresolved batch and balances without a POST. Propagate other halts.
   - `halt.code: "INVALID_INPUT"` naming a Prime batch with no `project_name`: the approved quote holds an unnamed Prime batch, so nothing was read or sent. Show the batch and have the operator quote again, then approve the new quote before submitting.
   - `status: "ok"`: write the log summary with per-batch results (`project_name` and confirmed project id for Prime, tracking ids for Monkey, rejects, remaining credits) and return `DONE`. This phase keeps its after-run review checkpoint.

5. Resolution request, with the operator's answer:

```json
{
  "action": "resolve",
  "record_path": "<record_path>",
  "resolution": { "batch_id": "<sent batch id>", "answer": "charged | not charged | confirmed_subset" }
}
```

   `charged` confirms the batch (supply `projectId` for Prime or one `tracking_ids` entry per Monkey page when known, else marked operator-confirmed), `not charged` returns it to `quoted` under the same approval, and for a Monkey batch `confirmed_subset` requires the `urls` array and confirms the named pages while the complement returns to `quoted`. Run the runner again and parse its one line; HALT when halted, otherwise continue at step 3.

## Validation Checklist
- [ ] Approved quote id read from the checkpoint outcome (or the operator's yes in Direct Mode).
- [ ] Submit request carried `action: "submit"` and the record path; no page list, no indexer.
- [ ] Runner stdout parsed as exactly one JSON object.
- [ ] A `sent` batch stop was shown to the operator and resolved by the resolve action, never by resending.
- [ ] An unnamed Prime batch halt was shown to the operator with the instruction to quote again; no request was sent for it.
- [ ] HALT propagated when the runner returned `status: "halted"`.
