# Index From Sitemap (quote)

## Purpose
Quote the website's live sitemap pages for indexing. The script fetches the sitemap itself, applies the canonical-host guard, writes the quote batches to the record and prints their counts; this phase spends nothing.

## Inputs
- `canonical_domain`: required host such as `example.com`.
- `sitemap_url`: optional absolute sitemap URL. Defaults to `https://<canonical_domain>/sitemap.xml`.
- `indexer`: `prime | monkey | none`, chosen by the operator before quote dispatch. No default.
- `record_path`: blueprint phase input, the site's indexing record.
- `handoff.outputs.log_path`: required execution log path.

## Procedure
1. Read the handoff JSON before doing any work.
2. Write a quote request JSON file. Add `source.sitemap_url` only for an override.

```json
{
  "action": "quote",
  "record_path": "<record_path>",
  "indexer": "<indexer>",
  "source": { "kind": "sitemap", "canonical_domain": "<canonical_domain>" }
}
```

3. Run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

4. Parse the runner's single stdout line as JSON. HALT when `status` is `halted` (the script already halts on a missing, empty, relative or wrong-host sitemap, and quotes page URLs only, never the leaf sitemap URLs of an index).
5. Write the log summary with `quote_id`, indexer, new pages, already-confirmed pages, duplicates dropped, cost, balance and `secret_refs` fields. The execution log must carry a `quote_id: <id>` line, alone on its own line; the checkpoint captures this ID on approval. For a Prime quote, each batch's `project_name` (`Website - <canonical host>`, with ` - part <n>` on the second and later batches) goes in the handoff notes the post-phase checkpoint presents before approval, so the operator approves the name Prime will create the project under.
6. Return `DONE`. The walk stops at this phase's checkpoint for the operator's approval; SKIP is refused.

## Validation Checklist
- [ ] Request JSON used `action: "quote"` with the record path and indexer.
- [ ] The script, not this phase, fetched and guarded the sitemap.
- [ ] Runner stdout parsed as exactly one JSON object.
- [ ] Log carries the `quote_id:` line alone on its own line, and for Prime the handoff notes carry each batch's `project_name`.
- [ ] HALT propagated when the runner returned `status: "halted"`.
