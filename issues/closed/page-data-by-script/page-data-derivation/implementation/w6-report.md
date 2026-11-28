# w6 report — check.fix U6: derivation-core repair

Worker sa-6 (Boromir). Worktree HEAD at commit: `4d63ccd7ea` (on lane head `2fddcca184`).

## Commit
`4d63ccd7ea` — fix(page-data): wire item-stability gate, kind-match claims, scope ordinal strip, locate shown errors
Trailer: `Test-Change: .claude/skills/dev-build-astro/test/page-data/item-stability.test.ts plan.md D5/criterion 11 + review-B F2 — production-path cases prove the output-boundary gate runs`

## Findings repaired

### R1 (B/F2 + A/F1) — stability gate wired; H3 items through linkBody
- `derive.ts`: `assertItemStable` now runs at `deriveBoundEntry`'s output boundary — after the leaf-parity folds, before literal passthrough — over every item-array value, recursing into `groups[].items`. An unstable item reports `ITEM_NOT_NORMALIZED` as a real `Misfit` (per D5/D6 "misfit naming file, line, section"), not a thrown exception — a raw throw would suppress the whole misfit list and every other member's diagnostics.
- `derive.ts`: produced items record their writer unit in `ctx.itemUnits` (new optional `DeriveContext` field, registered via `pushItem`/`noteItem` at every production site in `produceItems`/`produceGroups`), so the misfit carries the producing unit's file:line. Phase-2 cta items are produced as already-stable `{text, href}`.
- `item-grammar.ts`: `headingItem`'s `ordered-steps` and default branches now pass item content through `linkBody` — a lone-link H3 body writes `{heading, content: label, href}`; a link-led body reports `LINK_LED_BODY`.
- `item-stability.test.ts`: new `deriveBoundEntry item gate` describe drives `parseWriterSections` + `deriveBoundEntry` on constructed units (positive: link-only H3 body → `content+href`, zero misfits; negative: link-led body → `LINK_LED_BODY` + `ITEM_NOT_NORMALIZED`). Existing helper cases kept.
- `DeriveContext` exported (extractor constructs it structurally; needed for the test's typed ctx).

### R2 (B/F4) — claims match by unit kind
- `derive.ts`: the fold into a `heading` prop's claim now requires `unit.kind === 'heading'` (was `!== 'heading'` — it consumed paragraphs). Verified end-to-end on the real snapshot: `home/north-buffalo` `service-area-map` derives `heading: "Pest control in Buffalo"` + `content` = the full linked paragraph (previously the paragraph moved into `heading`). Same-kind dedupe preserved: paragraph/list-line/quote dup handling and the `### 2. Repair` heading→item path are untouched (fixture `pass-grammar-forms` green).

### R3 (A/F3) — attribution regex
- `derive.ts:626`: `/^[-—–]s*/` → `/^[-—–]\s*/`. `—sarah` attributions keep the `s`.

### R4 (A/F4) — ordinal strip scoped to process-steps
- `writer-units.ts`: heading and list-line units keep their text verbatim (`## 2. …`, `- 1. …`); `stripOrdinal` still feeds heading `id`/`slug` derivation.
- The contract-scoped strip still fires inside `item-grammar.ts` `headingItem` (`stripOrdinalText`) only for `spec.kind === 'ordered-steps' || role === 'process-steps'` — buffalo `### 1. Call us…` step titles still normalize (snapshot oracle masks verbatim-vs-stripped either way; `pass-grammar-forms` golden confirms).

### R5 (B/F3 half) — shownErrors returns Misfit
- `derive.ts` `shownErrors` now returns `Misfit[]`: `{code: 'SECTION_FIELD_EMPTY', file: ctx.file, line, section: ctx.cid, detail: 'shown:<field>'}`. `line` = min line of the field's resolved ref units; falls back to the bound writer section's marker line (then first inventory unit, then 1) when the field has no resolvable unit.

## Checks
- `bun test .claude/skills/dev-build-astro/test/page-data/item-stability.test.ts` — exit 0 (8/8).
- `bun run hooks:typecheck` — exit 0.
- `bun run test:extract-template-family` — exit 1. Fixture runner: 50 pass / 7 fail; buffalo-snapshot + item-stability: 22 pass / 4 fail (all in buffalo-snapshot). Item-stability suite green inside the alias.
- Supplemental: `bun run skills:typecheck` — exit 1 with exactly one error: `extract-template-family.ts(526,33) TS2739 Misfit missing role/field` — U7's callsite, expected.
- Lint (biome on touched files): no new diagnostics vs pre-change baseline.

## Mismatches (planned-behavior vs product — reported, not worked around)

### M1 — extractor consumes the old shownErrors shape (U7 owns)
`extract-template-family.ts:525-527` pushes the new `Misfit` objects into `fieldErrors` and prints `error.role:error.field` → emission shows `SECTION_FIELD_EMPTY: plumbing/features:undefined:undefined`. Briefs confirm U7 merges these into the `PAGE_DATA_MISFIT` path; the interim mismatch is structural, not a bug in my seam. Consequences right now:
- `skills:typecheck` red at that callsite (TS2739).
- 7 fixture fails, all asserting the old `SECTION_FIELD_EMPTY … shown:<field>` string: `fail-shown-empty`, `fail-template-shown-heading-only`, `fail-template-shown-intro-repeat`, `fail-template-shown-wrong-source` (need `shown:<field>` in output), `fail-hero-no-subheadline`, `fail-hero-display-props-skipped`, `fail-template-shown-metadata-as-body` (assert exact `SECTION_FIELD_EMPTY: <slug>/<cid>:shown:<field>` strings — those expectations also need updating under U7's `PAGE_DATA_MISFIT SECTION_FIELD_EMPTY …` format; the data my side emits is `file+line+section+detail=shown:<field>`).

### M2 — snapshot locked outcomes predate the wired gate (buffalo-snapshot owned by another unit)
With the gate live and `linkBody` on H3 bodies, the buffalo corpus produces contract-correct misfits the locked `expected-outcomes.yaml` never named:
- `home` check: `lancaster|LINK_LED_BODY` + `lancaster|ITEM_NOT_NORMALIZED` alongside the locked `GROUP_WITHOUT_PROP`. Lancaster's bold group labels become heading items when `groups` is unbound; their link-led child bodies are genuinely unstable — D5 says this must be reported.
- `location-sanborn` check: `gasport|ITEM_NOT_NORMALIZED` added to the locked `LINK_LED_BODY` (a LINK_LED_BODY item is by definition unstable — the locked single-code expectation is arguably wrong, not the product).
- `location` check exits 1 and `location` write skips `youngstown.json`: `youngstown|ITEM_NOT_NORMALIZED` at services-grid — a table cell `[Ants](/a), [cockroaches](/c)` writes verbatim `content` that `normalizeItem` rewrites (`linkLead` matches a link followed by `, …`). The writer text and grammar output are correct per D4; the gate flags it because the reader's normalize would change it. Whether cell-2 comma-link content should get a dedicated form is a plan-vs-reader question beyond this unit's files.
All four snapshot test failures reduce to these locked-expectation gaps; no product defect observed.

### M3 — ITEM_NOT_NORMALIZED now double-reports with the grammar misfit
Same item produces e.g. `LINK_LED_BODY` at production and `ITEM_NOT_NORMALIZED` at the gate. D5/D6 read consistently (the gate runs on every item the derivation writes), but consumers see two misfits per defect. Flagging in case the intended shape was to skip gate-reporting items that already carry a shape misfit.

## Untouched per ownership
No edits to `extract-template-family.ts`, `check-review-edit.ts`, `buffalo-snapshot.test.ts`, composition readers, or fixture dirs.
