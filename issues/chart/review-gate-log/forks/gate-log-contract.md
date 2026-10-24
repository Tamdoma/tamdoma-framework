# Gate log contract

## Question

Q1 Who writes the gate run's contract log so a dispatched rendered-review-verify run that exits 0 is a clean completion?
Q2 What does the log body hold?
Q3 What `result` does a run that found repairs record?

### Carries

- Intake: [INTAKE.md](../INTAKE.md) (#341).
- Locks: none. Related: [resumed-agent-completion](../../resumed-agent-completion/CHART.md) (#314, same symptom code, slot-name mechanism; handed off).

## Findings

Full notes: [map-A](../slots/map-A.md), [map-B](../slots/map-B.md), [map-C](../slots/map-C.md), [merged](../slots/map-merged.md), rebuttals [B](../slots/map-rebuttal-B.md) (none), [C](../slots/map-rebuttal-C.md).

- better-than-training, inspected 2026-10-21 (A,B,C): `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` verifyRenderedReview writes a JSON-only stamp to `outputs.log_path` after runPerNetwork. `.claude/hooks/infrastructure/log-facts.ts` convertJsonLog returns `skill: ''` by documented design, and checkContext rejects it under dispatch context. `.claude/hooks/posttool/skill-completion.ts` records that as LOG_FACTS_UNRESOLVED failure_evidence. `.claude/hooks/tests/log-facts.test.ts` tests the contextual rejection. Changed: the fix belongs at the producer, not the parser.
- better-than-training (A,B,C): `.claude/skills/write-satellite-content/scripts/verify-network.ts` writes facts frontmatter (`skill` from a SKILL_NAME constant, `result`, `coverage: complete`) for its gate log, with findings still DONE. In-repo precedent.
- operator/reporter (C): the r4 workaround (frontmatter plus the JSON stamp kept verbatim) passed the hook, and advance-phase then closed the phase. This proves the shape end to end and proves recordSuperseded clears earlier failed records once one clean run exists.
- better-than-training (B,C): `.claude/skills/_shared/scripts/batch-lane.ts` repair reads the gate log with null context after HALT/failed regexes. DONE+complete frontmatter passes it. A FAILED/PARTIAL result would block repair dispatch.
- better-than-training (C): `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` rendered-review case JSON-parses the whole gate log. That assertion encodes the bug and changes with the fix.
- better-than-training (A, corrected by C): `.claude/workspaces/seo/blueprints/satellite-network-v2.md` dispatches this skill at `review-prep` (route rendered-review-prep, whose script takes no handoff and writes no dispatched log) and `network-review-verify`. per-site and network-comparison are not blueprint-dispatched. A direct-mode path selecting them from `inputs.mode` still exists (SKILL.md), and audit-core.ts writes JSON logs there. Recorded under Off route.
- Gate phases are not parallelizable, so the gate handoff carries no `work.items`. Omitting `units` is valid.

## Taken

A's pick under autopilot, 2026-10-21. Consultants B and C agree on every pick. No standing dissent.

- Q1: 1a. `verify-rendered-review.ts` writes facts frontmatter itself: `skill: test-audit-satellite-network` from a constant, `result: DONE`, `coverage: complete`, and no other frontmatter keys. The write stays last, after runPerNetwork. Reason: one deterministic writer that already owns the file, with in-repo precedent. Rejected: worker rewrites the log (model-dependent, second writer), convertJsonLog fills skill from context (reverses a tested guard for every JSON log), separate stamp and contract files (batch-lane binds outputs.log_path, larger change), a JSON `skill` key (the converter discards it).
- Q2: 2a. The JSON stamp line stays as the body under the frontmatter. Reason: proven r4 shape, keeps the data, and its `"status":"completed"` text matches neither batch-lane regex. Rejected: prose-only body (drops data for no need).
- Q3: 3a. DONE + complete whatever the repair count. Reason: advance-phase still refuses close while the envelope lists repairs, and batch-lane repair needs non-failed facts. Rejected: FAILED/PARTIAL with repairs (blocks the repair lane, contradicts the residue rule).
- Binding avoidance mechanisms: body carries no `HALT:` or `status: failed` text. No `status:` frontmatter key. The proof parses the produced log under the real dispatch context (red before, green after). No change to advance-phase, recordSuperseded or the parser. Subroutine step 6 and the `gate_handoff_path` input text name the facts log so no worker writes a second log. HALT path unchanged.
