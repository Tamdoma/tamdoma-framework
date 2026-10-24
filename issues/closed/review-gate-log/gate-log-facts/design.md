# Design: gate-log-facts

## Binding decisions, verbatim

### Gate log contract (issues/chart/review-gate-log/forks/gate-log-contract.md), A's pick under autopilot 2026-10-21, consultants B and C agree

- Q1: 1a. `verify-rendered-review.ts` writes facts frontmatter itself: `skill: test-audit-satellite-network` from a constant, `result: DONE`, `coverage: complete`, and no other frontmatter keys. The write stays last, after runPerNetwork. Reason: one deterministic writer that already owns the file, with in-repo precedent. Rejected: worker rewrites the log (model-dependent, second writer), convertJsonLog fills skill from context (reverses a tested guard for every JSON log), separate stamp and contract files (batch-lane binds outputs.log_path, larger change), a JSON `skill` key (the converter discards it).
- Q2: 2a. The JSON stamp line stays as the body under the frontmatter. Reason: proven r4 shape, keeps the data, and its `"status":"completed"` text matches neither batch-lane regex. Rejected: prose-only body (drops data for no need).
- Q3: 3a. DONE + complete whatever the repair count. Reason: advance-phase still refuses close while the envelope lists repairs, and batch-lane repair needs non-failed facts. Rejected: FAILED/PARTIAL with repairs (blocks the repair lane, contradicts the residue rule).
- Binding avoidance mechanisms: body carries no `HALT:` or `status: failed` text. No `status:` frontmatter key. The proof parses the produced log under the real dispatch context (red before, green after). No change to advance-phase, recordSuperseded or the parser. Subroutine step 6 and the `gate_handoff_path` input text name the facts log so no worker writes a second log. HALT path unchanged.

Excluded here: audit-core.ts JSON logs for per-site and network-comparison (not blueprint-dispatched; chart Off route), the envelope-before-STATUS write order, a shared facts-log writer.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a bug fix, so the proof of criterion 1 fails before the change and passes after. Proof runs at the real boundary already used by the skill's fixtures: the real `verifyRenderedReview` over the existing rendered-review fixture network, then the real `parseLogFacts`/`contextFromHandoff` from `.claude/hooks/infrastructure/log-facts.ts`, never a hand-written log string. Criterion 3 uses the real `batch-lane.ts repair` entry against the fixture gate handoff. No model, browser or outside call, no live run, no new machinery: the existing `run-fixtures.ts` cases and `bun test` files under `.claude/skills/test-audit-satellite-network/test/` carry the proof. The existing fixture assertion that JSON-parses the whole gate log encodes the bug; it is replaced, with its reason, by assertions on the parsed facts and the stamp body. The skill name is not copied into the test as an expected list; the test builds the context from the gate handoff and the dispatched skill name the blueprint binds.

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: the final gate-log write in `verifyRenderedReview`. Output: `---\nskill: test-audit-satellite-network\nresult: DONE\ncoverage: complete\n---\n` followed by the existing JSON stamp line. Write stays after `runPerNetwork`; a HALT before that write produces no fresh DONE gate log. Existing envelope and STATUS output behavior is unchanged. (A,B)
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`: frontmatter `gate_handoff_path` description and Process step 6 wording. If the skill version or subroutine version must bump under the repo's schema-version rules, the leaf does that.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` rendered-review case and/or a `bun test` file in the same folder for the criteria proofs.

State the change alters and its consumers:
- The gate log file format. Consumers: `.claude/hooks/posttool/skill-completion.ts` (reads facts with dispatch context; relies on `skill` matching, decided: constant), `.claude/skills/_shared/scripts/batch-lane.ts` `repair` (HALT/failed regexes then `parseLogFacts(..., null)`; decided: body has no such text, result DONE), `.claude/hooks/validation/validate-phase-sequence.ts` and `.claude/hooks/infrastructure/deliverable-verification.ts` (context readers; the valid facts log passes them), the fixture assertion in `run-fixtures.ts` (replaced). Open for the plan: any other in-repo reader that `JSON.parse`s the whole gate log file; search before changing and adapt it in this leaf if found.
- `units` omitted: valid because the gate phase is not parallelizable and the gate handoff carries no `work.items`. Open for the plan: confirm the gate handoff schema used at network-review-verify has no `work.items`.

Not changed (owners): `.claude/hooks/infrastructure/log-facts.ts` and its contract doc (hooks), `.claude/workflow/scripts/advance-phase.ts` recordSuperseded and gate acceptance (workflow), `audit-core.ts` logs.
