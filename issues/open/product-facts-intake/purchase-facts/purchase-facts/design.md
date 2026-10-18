# Design: purchase-facts

## Binding decisions, verbatim
### Intake shape
Verbatim from [intake-shape](../../../../chart/product-facts-intake/forks/intake-shape.md) `## Taken`:

2026-10-18, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/product-facts-intake/slots/forks-merged.md). B's rebuttal: no disagreement, B withdrew the stored `unknown` state ([rebuttal](../../../../chart/product-facts-intake/slots/forks-rebuttal-B.md)).

1. Shape: each existing per-product record gains a `purchase_facts` frontmatter block with `sale_quantity`, `storage_handling` and `bundle_fulfilment`. Each is known (value plus source) or `not_applicable` (with reason). Intake asks guided questions to fill them. No second catalog (A,B).
2. Unknown: an absent fact is unknown, never not applicable. A single item is a known quantity of one. Shelf-stable does not prove "no handling" (A,B).
3. Census: every product page the run authors or revises, from the inventory prep already iterates, not the 2-3 samples (A,B).
4. Sensors:
   1. Prep is the admission point. A product in scope with an absent fact or no record stops that product's writing, naming product, fact and question (A,B).
   2. Prep carries the block and its record reference into the unit spec. One shared validator checks that the spec matches the record (B).
   3. The existing website copy-review lane checks that each known fact reaches visible copy before METADATA, judged by meaning, not wording (B).
5. Existing stores: no backfill. The procedure documents a source-first update through the existing selected-page rewrite. Face Med repair is separate work (A,B).
6. Proof machinery: no runner on main carries a product record through prep, writer and copy review (B rebuttal P1-P3). A prerequisite leaf adds an ecommerce case to the existing client-voice-spine capture scripts.
7. Rejected: three always-required values (forces filler), conditional fields only (a wrong flag skips collection), guided questions with no record (nothing downstream can check), a checkpoint refusal at info-gathering (prep sees the real census), a stored `unknown` state (B withdrew it).

### Other product-facts-intake decisions
Excluded: owned by the sibling leaf purchase-capture.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Launch: the shared capture launcher (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:157`, parent pin at `.claude/workflow/scripts/lib/phase-capture.ts:31`) starts each parent as `claude -p --output-format json --model claude-sonnet-5-5 --effort high <prompt> --dangerously-skip-permissions` (`.claude/workflow/scripts/lib/session-trace.ts:161`). Child pins: prep and writer Sonnet 5.5 high, copy review Opus 5.5 medium (B rebuttal). The Opus 5.5 medium and Sonnet 5.5 high launches are recorded in `proofs`.
- No outside account, secret or browser. The fixture consumer is disposable.
- Real good case: the ecommerce capture case from purchase-capture, at this leaf's head.
- Synthetic, labelled: absent-fact and missing-record records (criterion 2), a spec with a dropped or changed fact (criterion 3), planted pages for omission, contradiction and equivalent wording run through the real review stage (criterion 5).
- Criterion 5 is model-judged, so its known-acceptable and known-unacceptable pages are fixed before the run (standing design line 17).
- Replay: product recordings and their assertions join the existing client-voice-spine replay (`.claude/hooks/tests/client-voice-spine.test.ts:20`, `:30`, `:38`), run by `hooks:selftest` inside full verify (`package.json:8`, `:178`). They are re-recorded after this leaf's prompt changes (B F2).

## Leaf architecture
Owned surfaces: `.claude/workspaces/website/blueprints/ecommerce-website.md` (info-gathering, product record layout, finished-store update), `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (product block and admission), `subroutines/units/product-page.md` and `kit/contracts.md` (required input), `.claude/skills/write-review-copy/subroutines/lanes/website.md` (fact coverage), one shared validator and its tests, the product recordings and their replay assertions in `.claude/hooks/tests/client-voice-spine.test.ts`.

Literal interfaces: `purchase_facts` with `sale_quantity`, `storage_handling`, `bundle_fulfilment`, the states known and `not_applicable`, the unit spec field the plan names, the existing `null` depth convention (`extract-unit-specs.md:601`) left unchanged.

States and their consumers: product record frontmatter (consumer: prep), unit spec block (consumers: writer, validator, copy review).

Exclusions: Face Med Store or any consumer backfill, a typed catalog, other page types, optional depth-field warnings (`extract-unit-specs.md:733-753`), `check-writing-pages.ts` literal phrase checks.

Dependencies: purchase-capture.

Open for the plan: the validator's location and the unit spec field name.
