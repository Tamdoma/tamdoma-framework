# Owner and scope of the live-replay client_link brief blocker

## Question
Who owns the `client_link` brief schema failure live-replay hit at content-prep, and does the fix cover only `client_link` or every plan-derived brief field?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- live-replay implementation/report.md, blocker #3: "Same defect family and owner as blocker #2 ... brief-dilutor-shape fixed dilutors but missed client_link."
- chart brief-dilutor-shape, fork owner: content-batch side owns brief shape fixes.

## Findings
- `arch-plan-satellite-network` writes link-plan `client_link` entries with an extra `body_link_planning` object (context_hint, suggested_anchor, suggested_anchor_type, target_slug).
- `write-satellite-content/scripts/prepare-briefs.ts` `clientLinkFor` (line 230) spreads `...entry.client_link` into briefs.
- `page-brief.schema.json#/properties/client_link` allows only `url`, `anchor_type`, `anchor_text`, `position`, `qa_client_cta` with `additionalProperties: false`.
- Run 9 halted at content-prep: `PREP_BRIEF_SCHEMA_INVALID: site-1/valve-maintenance: /client_link must NOT have additional properties`. The prep-time validation from brief-dilutor-shape caught it early as intended.
- Two sibling leaves passed their tests because fixtures lacked the plan-script extras. The recurring cause is prep tested only against hand-written plan output.

## Taken
Operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: content-batch side owns the fix, and the leaf projects every plan-derived brief field, not only `client_link`, with a test over real plan-script output. Reason: the same defect family already cost two live runs. Foreclosed: widening the schema, stripping planning fields in plan, one leaf per field.
