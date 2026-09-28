# Slot execution, merged (A + B)

## Findings
- F8 All 10 `batch:` workers pin opus-4-8/medium today (`<worker>/SKILL.md:7-8`) and move to opus-5-5/medium under effort-table. High parents do not make high workers. (both)
- F9 Slots are generated with no model or effort (`_shared/scripts/make-batch-slots.sh:8-23`). Editing only the committed slot files would be undone by regeneration. (B)
- F10 The renderer strips the worker frontmatter and prints the body (`inject-context.ts:218-238`). The invoked skill is the slot, so only slot frontmatter configures the fork. (both)
- F11 Hooks record slot-to-worker identity but set no model or effort (`hooks/pretool/pretool-skill.ts:110-144`). (B)
- F12 `slot-render.test.ts:58-76` proves prompt equivalence, not model/effort equivalence. (B)

## X1 · How slots run the worker's model and effort
- A (recommended, both): the generator writes `model: claude-opus-5-5` and `effort: medium` into all 5 slots. A check blocks dispatch when a `batch:` worker's pin differs from the slot pin (carried to effort-enforcement). A future worker on another tier needs an explicit pool decision then. Verified by regeneration keeping the pins, a mismatched worker rejected, and one scratch run started from a different session model/effort showing the slot runs opus-5-5/medium.
- B: tiered slot pools now, routed by the worker's pin. No worker needs it, and it adds naming, routing and occupancy work.
- Never: rewriting a slot file per call, changing session settings around concurrent calls, or dispatching workers directly (same-name limit, `issues/closed/batch-slot-pool/slot-pool-dispatch/brief.md:7`).

## Rebuttal resolution (slots/slot-execution-rebuttal-B.md)
No disagreements.
