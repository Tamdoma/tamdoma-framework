# Independent map: accepted-residue-phase, Slot B

Date: 2026-10-21. Inspected checkout HEAD: `5ccdda904`. Worked blind and did not read other consultants' files. Only this return file was edited.

## Findings and cause verdict

- **F1: Confirmed in live code.** `readResidueFreshness` supplies only the currently active phase's entry time (`.claude/hooks/infrastructure/residue-triage.ts:78-85`). `residueDisposition` compares that time with an acceptance's `entered_at`, without checking which phase either time belongs to (`:439-454`). Skill admission applies that single context to every unretired checker problem, across phases (`.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:41`, `:82-91`). The closing phase instead uses its own entry time and filters problems to that phase (`.claude/workflow/scripts/advance-phase.ts:698-725`). A sanctioned close can therefore immediately invalidate its own acceptance for admission.
- **F2: Acceptance removes a pending signal, not the checker problem.** The acceptance script records the answer and deletes the finding's pending-map entry (`.claude/workflow/scripts/record-residue-acceptance.ts:146-155`). The problem and acceptance remain (`.claude/hooks/infrastructure/residue-triage.ts:210-229`), so the orphan-problem branch blocks the next Skill. Keeping only the pending-map fix cannot solve this.
- **F3: No acceptance retirement occurs on the inspected close path.** After all close checks pass, `advance-phase.ts` handles cohort completion, deletes departing dispatch records, and prepares the next phase rewrite, without retiring accepted checker problems (`:855-929`). The shared advancement transform writes a new phase and timestamp (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:701-735`). Gate reruns do retire checker problems, but only under gate/skill/phase/work coverage (`.claude/hooks/infrastructure/hook-state-tracking.ts:1480-1502`). The reporter's retirement explanation is correct for this checker-problem path. Other `retired_at` writes exist for other signal types, so “only recordGateRun retires anything” would be too broad.
- **F4: #240 was related work, not a delivered fix for this transition.** The closed leaf requires current acceptance to admit, complete, recheck and close, and preserves entry isolation (`issues/closed/walk-resume/residue-verdicts/brief.md:10-17`). Commit `32c0c992f`, dated 2026-10-17, added same-work gate retirement and taught admission to skip retired problems. Its admission diff adds only the `retired_at` exclusion. Commit `82bdfcc5d`, also 2026-10-17, shares the attempt-evidence verdict at close. Neither establishes accepted phase-close retirement. The existing acceptance test checks admission without advancing into a different blueprint entry (`.claude/hooks/tests/residue-verdicts.test.ts:228-247`). Do not classify #339 as already solved by #240.
- **F5: #338 supplies the complaint, not the cause of its later resurrection.** Its mirrored report describes an unconditional candidate-file obligation during rewrite mode (`issues/seeds/338-write-content-prep-rewrite-rewrite-unit.md:12-38`). Fixing that producer would avoid this particular complaint but leave any other accepted checker complaint exposed. The #338 cause was not independently verified here and is outside this destination.

Evidence tier for F1-F4: **better-than-training, inspected code/docs/history**, 2026-10-21. F5's observation and suspected producer defect are **operator/report evidence**, inspected mirror, 2026-10-21.

Read-only runtime check: invoked the real `residueDisposition` export through `bun -e` with one in-memory checker problem and acceptance stamped `100`. It returned `{"status":"accepted","current":true}` for closing entry `100`, then `{"status":"void","current":false}` for next entry `200`. No files or workspace state were written. This proves the freshness mismatch, not an end-to-end replay of Korvat's original walk.

## Material forks

### D1: When does accepted checker residue become history?

**O1: Retire accepted-current checker problems when their phase successfully closes. My pick.** Evaluate them against the departing entry while its evidence is still available, then mark those exact problems historical through the existing progression mutation. Preserve the operator acceptance and complaint as readable evidence. Later artifact changes cannot revive a complaint belonging to completed work. Cost: a close-lifecycle mutation and proof that only the validated departing work is affected. This extends the meaning of retirement from gate replacement to accepted close, so explicitly settle that semantic extension in the chart.

**O2: Make freshness phase-aware and skip the entry-time comparison for foreign phases.** This removes the immediate timestamp mismatch, but still rechecks the old acceptance against mutable artifacts, attempts and manifests (`residue-triage.ts:455-463`). Later legitimate writing can revive the old complaint. It also does not establish that the foreign phase actually closed. Reject unless the intended policy is that old accepted work remains globally live and can block later phases after evidence changes. That policy is wider than the stated destination's ordinary reading.

**O3: Filter admission to the active phase.** Smallest local patch, but silently exempts unresolved foreign-phase findings as well as accepted closed ones, including cohort or inconsistent-state findings. It also leaves the active report using a different verdict (`residue-triage.ts:688-704`). Reject.

**O4: Retire immediately when “good enough” is recorded.** Removes freshness checks before a phase actually closes. Changed evidence or re-entry could then bypass the required new acceptance. Reject.

Reason and evidence: the existing model already distinguishes active problems from history through `retired_at`, and the report and admission both honor that distinction (`residue-triage.ts:693`, `verification-gate-failure.ts:84`). **Better-than-training**, 2026-10-21. The choice to make accepted close terminal is **practitioner judgment**, not an existing operator lock.

### D2: Which transition owns retirement?

**O5: The successful close boundary, using its validated departing context. My pick.** Cover the reported `advance-phase.ts` path and identify equivalent successful closure callers before locating shared code. Do not place mutations in `advanceFromChecked` merely because it calculates the next phase: it has no hook-state argument and is used before the caller's final checks. It also has manual-gate and legacy wrapper callers (`hook-state-checkpoint.ts:362`, `:701-735`, `:1038-1048`). Cost: trace the necessary callers and keep retirement attached to actual successful closure, not attempted advancement.

For cohorts, decide whether a validated member close at `cohort-waiting` is already final. Prefer retiring only that member's accepted-current problems when that member closes, so a completed member cannot block its peers. Never retire unclosed siblings. The explicit waiting return is at `advance-phase.ts:874-885`.

**O6: Patch only the next Skill admission.** Reject because closure history would remain active in reports and other readers. **O7: Retire on any requested advance, refusal or no-op.** Reject because failed validation would discard live evidence.

Reason and evidence: `withProgression` already combines hook-state mutation with the requested phase rewrite under one mutation callback (`hook-state-checkpoint.ts:569-595`). Reuse that boundary rather than introduce another state store. It writes two files sequentially, so do not claim crash-atomic storage. **Better-than-training plus practitioner placement judgment**, 2026-10-21.

### D3: What happens to walks already stranded after close?

**O8: Explicitly include existing stranded-state recovery, but require trustworthy closure evidence. My pick.** The reported walk has already advanced, so a future-close-only patch does not recover it. First establish what persisted evidence proves that exact phase entry closed. Current phase name or a differing timestamp alone proves neither successful closure nor the owning walk. Cost: an evidence audit before choosing a bounded repair or migration. If no trustworthy proof survives, report that limit to the chart door and settle a one-time operator-directed repair rather than infer closure silently.

**O9: Retire every accepted problem from another phase on read.** Reject because foreign phase is not synonymous with closed phase. **O10: Promise only future closes.** Technically smaller but leaves the observed stall unresolved. Choose it only with an explicit destination limitation.

Evidence: successful advancement deletes departing dispatch records (`advance-phase.ts:890-893`), while acceptance stores phase and entry but no close receipt (`hook-state-core.ts:209-218`). This makes recovery a real evidence question. **Better-than-training**, inspected 2026-10-21. No claim is made that all possible persisted receipts have been exhausted.

## Lifetime pitfalls and what removes them

- **R1: Acceptance becomes a permanent exemption for new work.** Keep current entry, artifact and binding validation until successful close. A newly emitted identical problem must become active again and require current-entry acceptance. `applyTriageProblems` currently replaces the problem body, drops the old retirement stamp, and preserves the old answer (`hook-state-core.ts:234-240`). Keep the old acceptance from authorizing the new entry.
- **R2: Closing one phase discards another phase's problems.** Scope retirement to validated departing phase and entry, not gate ID, skill, a timestamp ordering, or every accepted record in state. Preserve unit isolation and the earlier #240 work-identity rules (`issues/closed/walk-resume/residue-verdicts/design.md:8-12`).
- **R3: History loses the reason it was accepted.** Preserve complaint, acceptance, operator words and evidence. Do not copy gate-rerun retirement's acceptance deletion without deciding whether that destroys the close audit (`hook-state-tracking.ts:1494-1495`).
- **R4: Fix passes a helper test but the real dispatch still blocks.** Prove the sequence through existing acceptance CLI, checked advancement and Skill rule. Assert behavior, not exact error wording. No browser, model call or new proof runner is needed.
- **R5: A refused or partial close retires evidence prematurely.** Put retirement after successful validation and scope cohort-member success explicitly. Assert unchanged live problems on refusal.

R1-R3 and R5: **better-than-training evidence plus practitioner consequence analysis**, 2026-10-21. R4: **practitioner proof design**, aligned with the consulted standing-design rules at `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, 2026-10-21.

## Questions for the chart door

- **Q1: Should a successfully closed phase's accepted complaint ever block later phases because its old artifact changed?** My pick is no. New work should produce its own evidence and finding. This answer decides D1 rather than disguising policy as a timestamp patch.
- **Q2: What durable evidence remains in Korvat for the successful close of entry content-writing-prep?** This is the non-obvious recovery question. It decides whether D3 can safely repair the already-stalled walk without guessing.
- **Q3: Does cohort member success count as a closed phase before the slot advances?** My pick is yes for that member only. Confirm against the intended cohort contract before writing criteria.
- **Q4: Which automatic or manual close paths can consume accepted checker residue?** Trace those callers before deciding shared placement. The shared advancement calculator alone does not validate every caller's evidence.

## Suggested proof obligations

- **A1:** Real acceptance recording, successful close, then a different Skill in the next phase admits. Cover the orphan checker problem left by acceptance and the pending-finding shape supported by direct answer recording.
- **A2:** Changing a departed phase's bound artifact after successful close cannot reactivate its historical complaint. Complaint and acceptance remain inspectable.
- **A3:** In the active entry, changed evidence, null entry stamps and acceptance from an earlier entry still block. Newly emitted identical findings after re-entry do not inherit a permanent exemption.
- **A4:** Refused close and an unclosed cohort sibling retain their blockers. Accepted member closure affects only that member if Q3 is adopted.
- **A5:** A representative already-advanced stranded state recovers only through the closure proof chosen under D3. If recovery is excluded, the chart must state that unresolved limit.

These are proposed chart criteria, not tests added during implementation. Use existing residue verdict and phase-advance fixtures at the smallest real boundaries. Run each regression red before the fix and green after. No implementation was performed in this consultant pass.
