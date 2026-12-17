# Whole Skill Default (Direct Mode)

## Purpose
Quote an operator-provided URL list against a named record, show the quote, and on the operator's yes submit that same approved quote. Already-paid pages are listed and left out unless the request sets `include_paid: true`, which quotes them again and counts them separately. This is the route for resubmitting changed pages after Technical SEO Fix.

## Inputs
- `urls`: required string array supplied by the handoff.
- `project_name`: the whole Prime project name from the operator's words, carried in the request as `source.project_name`. Required for a Prime quote; the runner halts `INVALID_INPUT` before any balance read when it is missing or blank. Ignored for monkey and none.
- `indexer`: `prime | monkey | none`, from the operator in chat. No default.
- `record_path`: required; the site's or network's existing indexing record, or a new path for a first quote.
- `include_paid`: optional boolean.
- `handoff.outputs.log_path`: required execution log path.

## Procedure
1. Read the handoff JSON before doing any work. A forked skill cannot wait for chat: this run ends after printing the quote; the orchestrator shows it to the operator.
2. Write a quote request JSON file with the full URL list, the named record path, the indexer and the include-paid flag. Set it to true only on explicit request. For a Prime quote, set `source.project_name` to the whole project name the operator gave (required for Prime; the second and later batches add ` - part <n>` automatically). Show the operator `already_confirmed_urls` alongside the new page count.

```json
{
  "action": "quote",
  "record_path": "<record_path>",
  "indexer": "<indexer>",
  "include_paid": false,
  "source": { "kind": "urls", "urls": ["<url-1>", "<url-2>"], "project_name": "<whole Prime project name, Prime quotes only>" }
}
```

3. Run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

4. Parse the runner's single stdout line as JSON. HALT when `status` is `halted`; a `SENT_BATCH_UNRESOLVED` halt follows `phases/submit-indexing` step 4 (show the batch and balances, resolve with the operator's answer, then quote again).
5. Write a log summary with `quote_id`, indexer, new pages, already-paid pages, duplicates dropped, requoted paid pages, cost, balance, record path and `secret_refs` fields.
6. End this run after printing the quote, including each Prime batch's `project_name` from the quote's `batches`, so the operator answers yes to the name Prime will create the project under as well as the counts. On the operator's yes, the orchestrator dispatches the submit action on the same record with `approved_quote_id` from this quote's printed line, following `phases/submit-indexing`. On a no, nothing is spent and the quoted batches stand superseded by the next quote.

## Validation Checklist
- [ ] Request JSON bundled `action`, `record_path`, `indexer` and the full URL list in `source`, with `source.project_name` for a Prime quote.
- [ ] Printed quote showed each Prime batch's `project_name`.
- [ ] URL lists were not passed through argv.
- [ ] Runner stdout parsed as exactly one JSON object.
- [ ] Log carries the `quote_id` for the submit dispatch.
- [ ] HALT propagated when the runner returned `status: "halted"`.
