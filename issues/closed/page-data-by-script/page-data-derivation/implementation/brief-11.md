# Brief 11 — check.fix U11: table-body grammar applies LINK_LED_BODY (review-B F12)

## Assignment
Repair finding F12 in `review-B.md` (re-check section). `tableRowItem` in `item-grammar.ts` bypasses the link-led-body grammar for the second cell, so a table body cell starting with a link and continuing with more text writes an item the reader's `normalizeItem` rewrites — and the newly wired `assertItemStable` misreports it as `ITEM_NOT_NORMALIZED` instead of the correct `LINK_LED_BODY` halt.

## Lane HEAD
`428b9c0be0` (includes Bs F14 test commit) — contains all prior repairs including the wired stability gate.

## The defect
`item-grammar.ts` `tableRowItem` (~lines 223-259): cell two is classified manually (`loneLinkParts`/`linkLeadParts`) and a link-led cell writes `{content: cell, href: firstLink}` — a key-order/shape the reader's `normalizeItem` rewrites, so the real defect (a body led by a link with more text) halts as `ITEM_NOT_NORMALIZED` rather than `LINK_LED_BODY`. Real input: `location-pages/youngstown.md:32` — second cell `[Ants](/ants/niagara-falls-ny), [cockroaches](/cockroaches/youngstown-ny)`.

Fix: the second cell goes through the same `linkBody` path other item bodies use — lone link → `content`=label + `href`; link-LED (link then more text) → `LINK_LED_BODY` report at the unit's line and no item content write; plain text → `content`. The FIRST cell's existing lone/led title+href behavior stays as-is (title grammar is separate). Use `linkBody`/`links` helpers already in the file; do not hand-roll a second grammar.

## Files you own
- `.claude/skills/dev-build-astro/scripts/lib/page-data/item-grammar.ts`
- `.claude/skills/dev-build-astro/test/buffalo-snapshot/expected-outcomes.yaml`

Do not touch any other file.

## expected-outcomes.yaml update
youngstown's locked entry becomes `LINK_LED_BODY` at `location-pages/youngstown.md:32` (the real defect at the real line) — replacing the `ITEM_NOT_NORMALIZED` entry; youngstown stays out of `derived` (the misfit still blocks the write). If the corrected grammar also surfaces the generic `ITEM_NOT_NORMALIZED` co-report for the same item, include it only if the product actually emits it — record what the product prints, never invent lines.

## Checks
- `bun test ./.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts --isolate` — 20/20 or current count.
- `bun run test:extract-template-family` — fixture suite green; if an existing fixture's expected output depended on the old cell-two shape (link-led cell writing content+href), report it as a mismatch — do not weaken the fixture.
- `bun run hooks:typecheck`

## Constraints
- Minimum diff. `Test-Change:` trailer for `expected-outcomes.yaml` citing `review-B.md F12`.
- Verify on the real CLI that youngstown now reports `LINK_LED_BODY` at line 32 before updating the yaml.

## Report
Commit SHA(s), per-finding changes, check lines with exits, mismatches. Write to `implementation/w11-report.md`.
