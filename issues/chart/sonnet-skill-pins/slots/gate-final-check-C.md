# Final-shape check C: destination-and-gate

Slot C, 2026-09-28. Repo lines from main at ccf636557.

## V1. D3 adds an operator duty the operator did not state
Operator words: "3a - Opus 5.5 high should be the judge". The record adds "The operator reads only cases the judge marks undecided." That is a new obligation and a new verdict value ("undecided") with no source in the answer. Correction: either drop the sentence, or mark it as the record author's proposal and get it confirmed. If kept, the paired-record schema needs the third verdict value and D4's "reads the record's verdict" must treat undecided as not passing.

## V2. D2 and D4 do not work for pool-coupled workers without the batch-pool decision
The 12 `batch:` workers run inside `meta-batch-slot-N`, whose pin is what runs (`inject-context.ts:269-291` never reads the worker's `model:`). Every worker must equal every slot: `contracts-verify.ts:432-435` (`slot-worker-pin-mismatch`) and `effort-guard.ts:99-102`, blocked at dispatch. So a leaf cannot "change the pin only when the record passes" for a batch worker, and a paired trial of a batch worker on Sonnet cannot run at all unless a slot runs Sonnet. The record never references forks/batch-pool.md. Correction: add to D4: "A pool-coupled worker's trial runs in a scratch consumer with a Sonnet-pinned scratch slot (the harness in `run-effort-guard-live.ts:118-128` already builds one), and its production pin flips only together with the batch-pool decision." Without that clause D2's "every route it runs" is unsatisfiable for 12 of the candidate rows.

## V3. D1 "the slot generator reads the same list" points at the wrong list
`make-batch-slots.sh:19-20` hardcodes `model: claude-opus-5-5` and `effort: medium` for all slots and reads only `batch-slot-pool.json` (line 8). Slot pins are one pool-level value, not five per-skill oracle entries, and the pool's model is the batch-pool fork's question. Correction: D1 should say the generator reads the pool constant, and the pool constant gains `model` and `effort` fields once batch-pool is decided. Per-skill oracle entries for `meta-batch-slot-N` would duplicate the pool decision five times.

## V4. The consequence line counts four inert pins
"The 10 skills pinned Opus low today are compared as Sonnet medium against Opus low under D5." Four of those ten carry `lane: script` and never fork: admin-project-status, admin-factory-update, admin-apply-framework-update, admin-schema-sync (`lane: script` in each SKILL.md; merged map M11). Their pin selects no model, so a paired record measures nothing and D5 can never show lower cost. Correction: exclude script-lane skills from the comparison. They keep their Opus low pin as a no-op. Six skills remain: admin-satellite-help, arch-define-entity, test-content-quality, write-satellite-content, arch-differentiate-satellite-anatomy, write-satellite-publish-cadence.

## V5. "The oracle type makes a Sonnet low entry unrepresentable" is half the mechanism
A discriminated union on `ExpectedAssignment` (`contracts-verify.ts:332-338`) constrains the oracle, not the SKILL.md frontmatter. A file pinned `claude-sonnet-5-5` / `low` with no oracle entry is caught today only because `model !== EXPECTED_MODEL` (`:415`). After D1 replaces the constant with a default, the rule "unlisted skill must be Opus at default effort" must stay as an explicit finding, and a listed Sonnet skill's file pin must be compared to its oracle entry. Correction: state both checks in D1 or D2. The type alone does not block a Sonnet low file pin.

## V6. The judge pin has no representable basis
D3's judge is Opus 5.5 at `high`. If it runs as a forked skill, `high` is a non-default effort and `contracts-verify.ts:425-427` demands an oracle entry with a basis. `AssignmentBasis` (`:334-336`) allows only `operator-2026-09-23` decisions and `paired_check` records. Neither covers this answer. Correction: add a basis kind for the operator's 2026-09-28 decision, which D2 and D3 will both need. If the judge runs as an Agent call with a model override instead, say so, because no agent definition exists under `.claude/agents/` other than the template.
