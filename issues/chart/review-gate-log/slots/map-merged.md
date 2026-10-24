# Merged opening map: review-gate-log

Sources: slots/map-A.md, slots/map-B.md, slots/map-C.md. Door checks after the maps (A, 2026-10-21): blueprint `.claude/workspaces/seo/blueprints/satellite-network-v2.md` dispatches test-audit-satellite-network only at `network-review-verify` and its notes say "there is no separate audit phase", so per-site and network-comparison are not skill-dispatched today (answers B Q4, C Q4). Gate phases are not parallelizable, so the gate handoff carries no `work.items` (answers B Q1, C Q1 in part; the fixture gate handoff in run-fixtures.ts reviewGateHandoff has none).

## Cause (A,B,C)
verify-rendered-review.ts writes a JSON-only stamp to outputs.log_path; log-facts.ts convertJsonLog returns skill '' by documented design; checkContext rejects it under dispatch context; skill-completion.ts records LOG_FACTS_UNRESOLVED as failure_evidence. batch-lane repair reads with null context, so the repair lane passed while close failed (B,C). Other context readers (validate-phase-sequence, deliverable-verification) hit the same wall (C).

## Fork gate-log-contract

Q1 Who writes the contract log?
- 1a script writes facts frontmatter (`skill` constant, `result: DONE`, `coverage: complete`), like verify-network.ts (A,B,C). Cost: one write block plus subroutine wording.
- 1b worker rewrites the log (r4 workaround) — rejected (A,B,C): model-dependent, second writer.
- 1c convertJsonLog fills skill from context — rejected (A,B,C): reverses tested design (log-facts.test.ts contextual-rejection test), weakens identity for every JSON log.
- 1d separate stamp and contract files — rejected (C): batch-lane binds outputs.log_path, larger blast radius.
- JSON with a skill key only — rejected (B): converter discards it.

Q2 Log body?
- 2a keep the JSON stamp line as body under the frontmatter (B,C; A no position). The r4 shape that passed hook, repair lane and advance (C F8). The fixture assertion run-fixtures.ts that JSON-parses the whole file changes with its reason (C).
- 2b prose summary only — rejected (C): drops data for no stated need.

Q3 result when repairs > 0?
- 3a DONE + complete regardless of repair count (A implicit, B,C): advance-phase still refuses close on non-empty repairs; batch-lane needs non-failed facts to dispatch repairs.
- 3b FAILED/PARTIAL — rejected (B,C): blocks the repair lane, contradicts contract.

Settled without a question (A,B,C): no change to recordSuperseded or acceptance; existing failed records clear on the next clean run opened after they closed; scope is this gate route only; HALT path unchanged (no log on HALT); log write stays last.

## Pitfalls and what removes each
- Body text with `HALT:` or `status: failed` flips a good run (A,C): body is only the stamp, whose `"status":"completed"` does not match; done-criterion covers batch-lane repair reading the new log.
- Adding a `status:` key to frontmatter triggers the status/result agreement check (C): write only skill/result/coverage.
- Null-context-only test is how this shipped (C): proof parses the produced log with the real dispatch context; red before, green after.
- Skill name drift (A,C): proof uses context for the real skill name.
- Consumer repos with stale failed records (B,C): one fresh gate run clears them; no hook-state editing ships.
- Moving the log write earlier (C R6): forbidden; last write is the completion stamp.

## Recorded only (not this chart)
- Shared facts-log writer for gate scripts (C R1): follow-on idea, not needed here.
- audit-core JSON logs (B D4, C D2): not dispatched today.
- Envelope written before STATUS so "no file on any HALT" is stronger than the code (B, C R6): pre-existing, out of scope.

## Where slots differ
- A took no position on the body shape; B and C pick 2a.
- C wants the subroutine step 6 to name the facts contract (Q6); B agrees (D1 pick); A agrees (F3).
