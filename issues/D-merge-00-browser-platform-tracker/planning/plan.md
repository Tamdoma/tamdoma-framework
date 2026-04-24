# Planning Plan - 00 Browser Platform Tracker

## User Intent Snapshot

- Requested change: Formalize `issues/00-browser-platform-tracker.md` as a managed consult issue so the mixed browser-platform backlog is sequenced through one judged decision instead of ad hoc next-step picking.
- Outcome sought: A single program-level sequence that closes merge-ready work, finishes review-ready work, advances planning drafts without avoidable rework, gates follow-ons on parent closure, and repairs tracker drift.
- Why this matters now: Issues 03, 05, 09, and 10 are all in review or merge-ready states while issues 04, 06, 07, and multiple follow-ons are open or implied. The tracker contains stale dependency language, a missing issue 08 slot, `set_geolocation` amendment debt, ambiguous checkbox semantics, and a concrete lifecycle contradiction around issue 10.
- Constraints and exclusions:
  - Do not rewrite issue 03, 05, 09, or 10 internals; only sequence and record program state.
  - Do not reopen the relay/service removal decision resolved in issues 01 and 02.
  - Do not collapse named follow-ons back into their parents.
  - Do not treat `issues/00-browser-platform-tracker.md` as the issue root; it remains the program index and this folder remains the consult issue.
  - Do not allow Band 0 tracker cleanup to become a broad tracker rewrite.
- Decision trigger: User approves this synthesized planning plan. Then implementation planning should capture the Band 0 tracker edit contract and the ordered workflow sequence.

## Scope

- Program-level sequencing for the browser platform issues named in `issues/00-browser-platform-tracker.md`.
- Narrow tracker reconciliation for truth hazards that can mislead the next workflow action.
- Explicit dependency and gating rules for issues 04, 06, 07, 09, 10, and their follow-ons.
- A durable planning decision for what happens before merge/review/planning/follow-on work proceeds.

## Non-Goals

- No implementation changes inside issue 03, 05, 09, or 10.
- No new canonical-op nominations in this issue; issue 07 owns the op-surface audit.
- No renumbering of existing issues.
- No activation implementation for request interception, auth, secret lookup, or `eval` request-mutation controls.
- No new browser-runtime architecture decision; issue 06 owns render-engine revision.

## Deliverables

- This synthesized `planning/plan.md` as the canonical planning decision.
- Existing `planning/codex.md` and `planning/claude.md` retained as consultant evidence.
- An implementation-phase brief that turns this planning decision into concrete tracker edits and ordered workflow actions.
- A later Band 0 commit, owned by this tracker issue, that updates `issues/00-browser-platform-tracker.md` before Band 1 starts.

## Inputs Reviewed

- `issues/00-browser-platform-tracker.md`.
- `planning/codex.md`, including Codex's independent position, rebuttal addendum, and user-requested rebuttal-of-rebuttal.
- `planning/claude.md`, including Claude's independent position, rebuttal addendum, and user-requested rebuttal-of-rebuttal.
- The live issue root state in this worktree, currently `issues/P-synth-00-browser-platform-tracker/`.
- Consult-issue workflow rules supplied by the user.

## Findings

- **The tracker is the handoff surface.** Operators will use `issues/00-browser-platform-tracker.md` to decide what to run next. It must be truthful before more state transitions are executed.
- **Issue 10 has a concrete lifecycle contradiction.** The tracker says issue 10 is "implemented and merged (`D-merge`)"; `D-merge` means merge-ready, not merged. This can incorrectly unlock request-interception follow-ons.
- **Checkbox semantics are ambiguous.** The tracker marks some `C-ready` and `D-merge` entries as checked, apparently meaning a phase or implementation is complete, not that the program workflow is closed.
- **Merge-ready work should drain before review-ready work.** Issues 05 and 10 are already `D-merge`; closing them is lower-risk and unlocks follow-on gates.
- **Review-ready work remains serial.** Issues 03 and 09 need `check-issue`; either can become `D-merge` or `C-fix`.
- **Issue 07 has both historical debt and forward influence.** Issue 05 shipped `set_geolocation` before the broader issue 07 canonical-op audit. Issue 07 also affects any issue 04 overlay decisions that bind to canonical operation names or parameter shapes.
- **Issue 04 is not uniformly blocked by issue 07.** Recipes and overrides can be op-surface-sensitive, but runtime logs and promotion mechanics are mostly op-surface-neutral.
- **Issue 06 is independent.** The render-engine revision branches from issue 01 and preserves existing canonical signatures, so it can move independently of 04/07 sequencing.
- **Issue 08 should be treated as reserved.** This is clearer and less disruptive than renumbering.
- **Secret-store activation should default into auth activation.** The approved posture is no framework-owned backend and env-var lookup at op dispatch; keep latitude to split only if implementation planning identifies a concrete separate deliverable.

## Judge Synthesis

Both consultants agree on the main shape: do not choose the next action opportunistically. Use bands, keep merge and review operations serial, repair tracker drift, and gate follow-ons on parent closure.

Codex correctly identified a pre-merge tracker-truth problem: issue 10's wording and the checkbox convention can mislead the next operator before any merge action runs. Claude accepted this and added a useful operational boundary: Band 0 must be committed separately before merge workflows start. That wins because it prevents this tracker issue's cleanup from being accidentally bundled into issue 05 or 10 merge noise.

Claude correctly identified that Band 3 is not fully parallel. Issue 07's canonical-op audit can change the surface that issue 04 overlays may expose or override. Codex's rebuttal narrowed that into the best final rule: block only op-surface-sensitive parts of issue 04 on issue 07 stability, and allow op-surface-neutral 04 planning to proceed. Claude accepted that refinement with an enforcement requirement: issue 04 planning should tag checklist items as `op-surface-sensitive` or `op-surface-neutral`.

The final plan therefore combines both positions:

- Add a narrow Band 0 tracker-truth preflight with a clean commit boundary.
- Keep Bands 1 and 2 serial.
- Treat Band 3 as partially ordered: start 07 first, allow 06 independently, and split 04 by op sensitivity.
- Gate Band 4 follow-ons on parent closure and issue 07 nomination where relevant.
- Default secret-store activation into auth activation, with implementation-phase latitude to split only on concrete evidence.

No remaining planning fork requires a user choice.

## Decision

Approve the banded program sequence below as the planning decision, pending user approval to advance into implementation planning:

1. **Band 0 - tracker-truth preflight.** Make only the six allowed tracker edits listed below and commit them as this tracker issue's own change before any merge workflow runs.
2. **Band 1 - merge-ready closure.** Run `merge-issue` for issue 05, then issue 10.
3. **Band 2 - review-ready closure.** Run `check-issue` for issue 03, then issue 09, merging each only if it becomes `D-merge`.
4. **Band 3 - planning wave with partial ordering.** Start issue 07 first, allow issue 06 independently, and split issue 04 planning into op-surface-sensitive and op-surface-neutral items.
5. **Band 4 - gated follow-ons.** Open or advance follow-ons only after their stated parent gates are satisfied.

## Dependencies And Gates

- Issue 05: next action is `merge-issue`.
- Issue 10: next action is `merge-issue`; its activation follow-ons stay gated until the merge completes.
- Issue 03: next action is `check-issue`; merge only after a `D-merge` review result.
- Issue 09: next action is `check-issue`; merge only after a `D-merge` review result.
- Issue 07: begins before op-surface-sensitive issue 04 planning decisions; records `set_geolocation` as pre-shipped audit debt.
- Issue 04: must tag planning items as `op-surface-sensitive` or `op-surface-neutral`; sensitive items gate on relevant issue 07 ratification.
- Issue 06: may proceed independently of 03, 04, 05, and 07 unless its own planning finds a concrete dependency.
- Request-interception activation: opens or advances only after issue 10 merges.
- `eval` request-mutation gap: opens or advances only after issue 10 merges.
- Auth activation: opens after issue 09 merges and issue 07 nominates the first live credentialed canonical op.
- Secret-store activation: defaults to being folded into auth activation unless implementation planning proves a concrete separate deliverable.

## Detailed Checklist

### Band 0 - Tracker-Truth Preflight

- [ ] Edit only `issues/00-browser-platform-tracker.md`.
- [ ] Fix issue 10 wording so it says the issue is merge-ready, not already merged.
- [ ] Add a tracker legend clarifying checkbox semantics, using the implementation-vs-program-step distinction:
      "A checked box means the issue's current phase is complete; the workflow action (`check-issue`, `merge-issue`) may still be pending. See the `Status:` header for workflow state."
- [ ] Annotate the `04 -> 05` dependency edge as historical, preserving the record that 05 advanced first through a scope amendment.
- [ ] Add explicit "open after issue 10 merges" gates for:
  - [ ] `P-draft-design-request-interception-activation`.
  - [ ] `P-draft-eval-request-mutation-gap`.
- [ ] Add a `set_geolocation` audit-debt pointer under issue 07.
- [ ] Add a one-line note that issue 08 is a reserved slot.
- [ ] Do not promote follow-ons to numbered issue roots during Band 0.
- [ ] Do not rewrite unrelated tracker prose during Band 0.
- [ ] Commit Band 0 as this tracker issue's own self-contained change before Band 1.

### Band 1 - Close Merge-Ready Work

- [ ] Run `merge-issue` on `D-merge-05-pack-promotion`.
- [ ] Verify issue 05 merge updates or preserves tracker state accurately.
- [ ] Run `merge-issue` on `D-merge-10-design-request-interception`.
- [ ] Verify issue 10 is recorded as actually merged only after the merge completes.
- [ ] Confirm issue 10 follow-ons remain gated until the merge is complete.

### Band 2 - Finalize Review-Ready Work

- [ ] Run `check-issue` on `C-ready-03-default-browser-capability`.
- [ ] If issue 03 becomes `D-merge`, run `merge-issue` on issue 03.
- [ ] If issue 03 becomes `C-fix`, keep repair work in the review phase and do not treat it as merged.
- [ ] Run `check-issue` on `C-ready-09-design-auth-surface`.
- [ ] If issue 09 becomes `D-merge`, run `merge-issue` on issue 09.
- [ ] If issue 09 becomes `C-fix`, keep repair work in the review phase and do not open auth activation.
- [ ] Update tracker state after each review/merge outcome.

### Band 3 - Advance Planning With Partial Ordering

- [ ] Start issue 07 planning first.
- [ ] In issue 07, record `set_geolocation` as pre-shipped behavior from issue 05 that must be audited for consistency.
- [ ] In issue 07, decide candidate canonical ops and conventions before issue 04 binds overlays to those ops.
- [ ] Allow issue 06 planning to proceed independently.
- [ ] In issue 04 planning, tag each checklist item as one of:
  - [ ] `op-surface-sensitive` for recipes, overrides, or any schema that names canonical ops or op parameters.
  - [ ] `op-surface-neutral` for runtime logs, promotion mechanics, or other surfaces that do not depend on op names or op parameter shapes.
- [ ] Block only `op-surface-sensitive` issue 04 decisions on relevant issue 07 ratification.
- [ ] Allow `op-surface-neutral` issue 04 planning to proceed without waiting for all of issue 07.
- [ ] If issue 04 planning discovers a new op need, route the nomination through issue 07 rather than repeating issue 05's scope-amendment pattern.

### Band 4 - Open Or Advance Follow-Ons

- [ ] After issue 10 merges, advance or create request-interception activation planning.
- [ ] After issue 10 merges, advance or create `eval` request-mutation gap planning.
- [ ] After issue 09 merges and issue 07 nominates a live credentialed canonical op, open a numbered auth-activation issue.
- [ ] Default secret-store activation into the auth-activation issue.
- [ ] Split secret-store activation only if implementation planning identifies a concrete separate deliverable.
- [ ] Keep follow-on scopes separate from their contract-only parent issues.

### Workflow And State Hygiene

- [ ] Keep `issues/00-browser-platform-tracker.md` as the program index.
- [ ] Keep this issue folder as the consult issue root.
- [ ] Keep issue-root prefix changes synced between main checkout and active worktree when advancing states.
- [ ] Before any future prefix rename, check for duplicate same-slug issue roots across prefixes.
- [ ] Leave this issue as `P-synth-00-browser-platform-tracker` until the synthesized planning plan is approved.
- [ ] After approval, advance to implementation planning rather than directly running merge/check commands from this planning file.

## Acceptance Criteria

- The next concrete action after planning approval is implementation planning for the Band 0 tracker edit contract.
- Band 0 has exactly six allowed tracker edits plus a separate commit boundary.
- Issue 10 can no longer be read as both merged and `D-merge`.
- Tracker checkboxes have an explicit meaning.
- The `04 -> 05` dependency is preserved as historical context, not treated as an active blocker.
- Issue 08 is explicitly reserved.
- `set_geolocation` is recorded as issue 07 audit debt.
- Issue 04 planning has an explicit op-sensitivity tagging rule.
- Follow-ons have parent closure gates.
- No `User choice required` fork remains.

## Done Means

- User approves this synthesized planning plan.
- Issue advances from `P-synth` to implementation planning per consult-issue workflow.
- The implementation phase writes a concrete Band 0 tracker-edit plan, verification checklist, and ordered workflow handoff.

## Addendum Log

- 2026-04-24: Initial planning brief seeded from `issues/00-browser-platform-tracker.md` plus consult-issue workflow contract. Author: Claude.
- 2026-04-24: Synthesis rewritten by Codex after reading both independent positions, both rebuttal addendums, and both user-requested rebuttal-of-rebuttal addendums. Decision combines Codex's Band 0 preflight and Claude's op-surface dependency concern into a narrow preflight plus dependency-specific issue 04 gating.
