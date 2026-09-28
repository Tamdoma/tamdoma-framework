# Owner of the live-replay dilutor brief blocker

## Question
Which side owns the brief schema failure live-replay hit at content-writing: the producer (plan-script, which stamps `source` and `verified_at` on dilutors) or the consumer (content-batch, whose `prepare-briefs.ts` copies them into briefs that `page-brief.schema.json` rejects)?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- live-replay implementation/report.md, blocker #2: "the minimal fix is inside content-batch (strip to `{url, title}` when writing briefs, and/or validate briefs at prep)".

## Findings
- `arch-plan-satellite-network` writes `04-content/dilutors.json` entries as `{url, title, source, verified_at}`.
- `write-satellite-content/scripts/prepare-briefs.ts:646` copies them verbatim into page briefs. Its own type at line 154 already declares `{ url: string; title: string }[]`.
- `write-satellite-content/data/page-brief.schema.json` allows only `{url, title}` per dilutor with `additionalProperties: false`.
- Only `assemble-page.ts` loads the schema, so content-prep exits 0 on invalid briefs and every content-writing worker fails with `ASSEMBLY_BRIEF_SCHEMA_INVALID`. Run 8 then stopped at `advance-phase` with all units missing.
- content-batch tests pass because their fixtures lack the provenance fields.

## Taken
Operator 2026-09-28: "reopen it yourself according to the plan and keep it moving", "If something's not working, you should be doing those things", "You are my complete replacement." Watcher decision under that authority: content-batch side owns the fix, following the report's recommendation. Reason: the schema is the writer contract and prepare-briefs already types dilutors as `{url, title}`. Foreclosed: widening the schema, stripping provenance in plan.
