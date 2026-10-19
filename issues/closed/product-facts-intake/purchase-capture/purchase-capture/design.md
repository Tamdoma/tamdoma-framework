# Design: purchase-capture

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
Excluded: owned by the sibling leaf purchase-facts.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Launch: the shared capture launcher (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:157`, parent pin at `.claude/workflow/scripts/lib/phase-capture.ts:31`) starts each parent as `claude -p --output-format json --model claude-sonnet-5-5 --effort high <prompt> --dangerously-skip-permissions` (`.claude/workflow/scripts/lib/session-trace.ts:161`). Child pins: prep and writer Sonnet 5.5 high, copy review Opus 5.5 medium (B rebuttal). The Opus 5.5 medium and Sonnet 5.5 high launches are recorded in `proofs`.
- No outside account, secret or browser. The fixture consumer is disposable.
- Real good case: the new case at this leaf's head. Synthetic, labelled: the missing-inventory fixture. The expected purchase-fact refusal belongs to purchase-facts, not to this case.

## Leaf architecture
Owned surfaces: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/` (capture-local, capture-website, capture-review, capture-shared as the plan picks), a new ecommerce fixture project under `.claude/hooks/tests/fixtures/client-voice-spine/`, their tests.

Literal interfaces: the existing case selection, `launchSkillSession` (`capture-shared.ts:157`), the child tier check (`:167`), cost capture (`:176`), session evidence (`recordSession`, `:195`), the prep-only selection (`capture-website.ts:444`, `:727`).

States and their consumers: the recorded case artifacts. Consumer: purchase-facts.

Exclusions: product behavior changes, a new runner, product recordings and their replay assertions (owned by purchase-facts).

Dependencies: none.

Open for the plan: which capture script hosts the case (extend before adding a file), and the fixture's product count.
