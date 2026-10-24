# Territory map: accepted-residue-phase (slot C, blind)

Date: 2026-10-21. Destination: accepted checker residue from a closed phase does not block Skill dispatch in the next phase.

## Verdict on the suspected cause

Confirmed, with one sharpening.

- F1: `readResidueFreshness()` returns only the current phase's entry time, no phase name (`.claude/hooks/infrastructure/residue-triage.ts:82-85`, inspected 2026-10-21). `residueDisposition` returns `void` whenever that time differs from `acceptance.entered_at` (`residue-triage.ts:451-453`). It never asks whether the current phase is the phase the acceptance belongs to.
- F2: The dispatch gate runs both its loops over problems of every phase using that one freshness value: pending findings (`.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:41,57-60`) and unretired checker `triage_problems` (`verification-gate-failure.ts:83-91`). After an advance the entry time changes, so every accepted problem from the closed phase reads `void` and blocks. This is deterministic, not a race.
- F3: The reported block came from the second loop, not the findings loop. Recording the acceptance already deletes the pending gate finding (`.claude/workflow/scripts/record-residue-acceptance.ts:154`), which matches the `problems=9c89a8c457e20d9d` block shape in #339. The findings loop carries the same latent bug for any pending finding whose acceptance was recorded by a path that does not delete it, or that is recreated later.
- F4: `advance-phase.ts` judges the closing phase with that phase's own entry time (`advance-phase.ts:658,699`), so the same acceptance is current at close and void one step later. Close and admission disagree about one acceptance. That disagreement is the defect, not either reader alone.
- F5: Retirement on a gate rerun cannot rescue this. `recordGateRun` only retires problems whose `phase` equals the rerun's phase (`.claude/hooks/infrastructure/hook-state-tracking.ts:1481-1483`), so the block message's advice "Re-run its skill" is a dead end after the advance, and in the reported case rerunning reproduces the #338 complaint (intake; `issues/seeds/338-write-content-prep-rewrite-rewrite-unit.md`).
- F6: No path retires or restamps accepted problems at advance. All three advance paths delete only dispatch records: `advance-phase.ts:892`, auto-advance on completion `.claude/hooks/posttool/posttool-core.ts:474`, checkpoint approve `.claude/hooks/infrastructure/hook-state-checkpoint.ts:403`. None touches `triage_problems`.
- F7: A standing operator decision constrains the fix shape. `issues/chart/phase-outcomes/forks/accepted-residue.md` (Taken, operator 2026-10-06) records: "a changed artifact or re-entry voids it" and "acceptance is never recorded as retirement". The entry-time check exists to void an acceptance when its own phase is re-entered and the work is redone. Moving forward to a different phase is not re-entry of the accepted phase. The bug is that the code cannot tell those two apart, because freshness carries a time but no phase.

## Forks

### D1: Where the fix lives

- O1 (reader semantics): Make freshness phase-aware at the one shared reader. `DispositionFreshness` gains the current phase name (from the same snapshot `readResidueFreshness` already reads, `.claude/hooks/infrastructure/phase-actor.ts:91-93`); the entry-time void at `residue-triage.ts:451-453` applies only when the current phase is the problem's phase. Artifact and bindings checks (`residue-triage.ts:455-465`) still apply in every phase.
  - Breaks/invites: every disposition reader changes meaning at once (gate both loops, `deliverable-verification.ts:562`, `skill-completion.ts:356`, `--print-report` via `problemBlocking`, advance-phase close). That is the point, but each reader's intent must be checked, not assumed. Literal freshness objects built without a phase (advance-phase passes `{ phaseEnteredAt: enteredAt }` in several places) need a defined meaning: absent phase keeps today's time-only rule, which is correct for close because close only ever judges the closing phase's own problems.
  - Under O1, same-phase re-entry still voids (F7 upheld), and an already-stuck walk like korvat heals on the next dispatch with no state repair, because nothing was ever written wrong.
- O2 (writer): Retire accepted problems when their phase advances.
  - Breaks/invites: directly contradicts F7 ("acceptance is never recorded as retirement") and needs an operator reversal, not a silent pick. Must be wired into all three advance paths (F6) or it leaks. Retirement in this codebase also deletes the acceptance record (`hook-state-tracking.ts:1495`), destroying the operator's answer as evidence. A genuine later re-entry to that phase would never see the problem again. Already-stuck walks stay stuck until a one-off state repair runs, because their advance already happened.
- O3 (restamp): Rewrite `acceptance.entered_at` to the new phase's entry time at advance.
  - Breaks/invites: mutates the operator's record so it claims an answer given in a phase where it was never given; must repeat at every advance forever; a return to the original phase then misreads. Rejected outright.
- Pick: O1. Reason: it removes the whole problem class (close and admission can no longer disagree about an acceptance) at the single shared reader the design already mandates ("one scope-aware disposition check is consulted by close, Skill admission and reconciliation", accepted-residue.md Taken), covers all three advance paths and both gate loops without touching any of them, keeps F7 intact, writes no state, and heals existing stuck walks. Cost: one type field, one condition, an audit of the five disposition readers, and test updates anywhere the time-only void was pinned for a cross-phase case (none found; the pinned case at `.claude/hooks/tests/residue-disposition-branches.test.ts:159` judges the problem's own phase at a different entry and must stay `void` under O1).

### D2: Scope of old-phase problems in the dispatch gate

- O1: Only accepted-current old problems stop blocking; unaccepted (open, fix, hard-break-shaped) old checker problems still block every dispatch until resolved.
- O2: The dispatch gate ignores all problems whose phase is not the current phase. A closed phase's close check was its one judgment.
  - For O2: leftover and hard-break problems from old phases already do not block Skill dispatch today (the gate loop filters `kind === 'checker'`, `verification-gate-failure.ts:84`), so the gate is not a uniform global backstop now.
  - Against O2: an unaccepted checker problem can reach a later phase if any close path fails to refuse it (for example a problem recorded for a phase that was never the closing phase, or a direct-mode problem). O2 would silently drop that signal. O1 keeps it blocking, which is loud and safe, at the cost of a possible future stuck walk of a different cause.
- Pick: O1, because #339 is about accepted residue only and widening to all old problems is a second decision with its own evidence needs. Note for the leaf: if an unaccepted old-phase problem ever does leak past close, O1 leaves the walk blocked with the same unhelpful message (see D4). Cost of O1: none beyond D1. O2 stays available later with its own chart evidence.

### D3: Can a later change revive an accepted problem from a closed phase?

- O1 (live acceptance): Artifact and bindings currency keep applying after the advance (this is what D1-O1 does by default). If a later phase edits the bound artifact, the acceptance voids and the problem blocks again in the later phase.
- O2 (terminal acceptance): Once the phase closes on an acceptance, nothing revives it.
- F7 already decided this: "a changed artifact or re-entry voids it" (operator, 2026-10-06). O2 needs an operator reversal.
- Pick: O1, per F7. Practical exposure is small for checker problems: `artifactCurrent` keys on `problem.location`, which for checker problems is `checker:<gate>:<finding>`, not a file, so it passes; revival in practice comes only through recorded bindings (`residue-triage.ts:455-465`). Cost: a rare late revival is possible, which makes D4 matter.

### D4: Recovery message when an old-phase problem does block

- Today the message says "Re-run its skill to resolve it" (`verification-gate-failure.ts:90`), which after an advance is wrong advice (F5). Under D2-O1 and D3-O1, old-phase blocks remain possible (unaccepted leak, or voided-by-bindings revival), and the operator's real options are: return to that phase and rerun, or record a fresh acceptance.
- Pick: in scope only as a message change: when the blocking problem's phase is not the current phase, say so and name recording a fresh acceptance or returning to the phase, instead of "re-run its skill". Reason: without it, the next occurrence of this class costs another operator stall and another report. Cost: small; one branch in the block message. Reject: building any new recovery machinery (auto-rerun, phase rollback) for a case that has not been observed.

### D5: Identity the freshness check compares

- O1: Phase name only (`problem.phase` vs current phase name). Matches everything the stored data actually carries: problems and acceptances store a phase name and an entry time, no blueprint (`.claude/hooks/infrastructure/residue-triage.ts:192-230` `applyAnswerToState`; acceptance keeps `phase` and `entered_at`).
- O2: Blueprint plus phase name. Two walks or blueprints can share a phase name; a same-name phase in a different walk with a different entry time would under O1 be treated as re-entry and void. This codebase already shipped one cross-blueprint leak of this family (commit 5570e498a "keep break replacements within their blueprint", git log 2026-10-21).
- Pick: O1 for this leaf. Reason: problems carry no blueprint field, so O2 means a state-shape change plus backfill semantics for existing state, out of proportion to #339. The O1 failure mode (void on same-name phase in another walk) is today's behavior for every cross-phase case, so O1 makes nothing worse. Flag O2 as known fog, not silent scope. Cost: a named residual risk (R3).

## Pitfalls over the work's lifetime

- R1: Fix placed in `advance-phase.ts` only. Auto-advance on completion and checkpoint approve (F6) close phases without the script, and a completion excused by acceptance (`skill-completion.ts:356` `gateExcused`) can advance a phase carrying accepted residue. Removed by D1-O1 (reader-side, path-independent).
- R2: Cohort slots. Sibling phases in one slot share one entry time but have different names; a problem accepted in sibling A is judged while the snapshot phase is sibling B. Any fix that requires the acceptance's phase to equal the current phase to be honored breaks cohorts. D1-O1 honors accepted problems from other phases, so cohorts keep working, and this case belongs in the leaf's tests.
- R3: Same phase name in a different walk or blueprint (D5). Not removed by this leaf; named so a future occurrence is recognized as this risk, not a new mystery.
- R4: Null entry stamps. A null `entered_at` under a known entry is void by design (residue-verdicts D6, `issues/closed/walk-resume/residue-verdicts/plan.md:15`). The phase-aware condition must preserve that for the problem's own phase, and must define what a null-stamped direct-mode acceptance (phase `direct-mode`, snapshot phase null) does when judged from a blueprint phase. Removed by stating the rule in the leaf design and testing both.
- R5: Test expectations pinned to the time-only void. `.claude/hooks/tests/residue-disposition-branches.test.ts:159` (own phase, later entry, expects `void`) must stay green; it is the re-entry guarantee. Any test that crosses phases and expects `void` would be pinning the bug and should be deleted with its reason stated, per standing design.
- R6: `--print-report` disagreement. The active report filters through `problemBlocking` with live freshness (`record-residue-acceptance.ts:98-105`), so today an accepted old problem reappears in the report after advance, inviting a second acceptance that stamps the new phase's entry time and masks the bug until the next advance. D1-O1 removes this too; worth one assertion in the leaf's proof.
- R7: Acceptance recorded from the wrong phase. The record script stamps `enteredAt` from the live snapshot and `phase` from the problem (`record-residue-acceptance.ts:150`), so an acceptance recorded while sitting in a different phase than the problem's carries a mismatched pair. Under D1-O1 that pair is harmless cross-phase and voids only on re-entry to the problem's phase at a different entry, which is the intended reading. The leaf should not "fix" the stamping.

## Questions

- Q1 (forks the route): Does any reader intentionally want an acceptance to die at phase advance, as opposed to at re-entry of its own phase? I found no evidence for that intent; F7 names re-entry and artifact change as the voiding events. If slot A holds contrary evidence, D1 flips to O2 and needs the operator reversal named there.
- Q2: Are there live consumer states already stuck this way beyond korvat (the intake's one sighting)? Under D1-O1 the answer does not change the work, since the fix heals them with no state edit. Under any writer-side pick it becomes a repair-list question.
- Q3 (not obvious from the intake): The dispatch gate's third leg, effort failures (`verification-gate-failure.ts:98-125`), is also global across phases and entry-based. Does the same class (closed-phase signal blocking the next phase with advice that cannot be followed) exist there? Out of scope here, but worth a seed if a quick read confirms it, rather than rediscovering it as a stall.
- Q4 (not obvious from the intake): When a phase is re-entered and its accepted problem voids, the gate re-blocks with no record that an acceptance ever existed in the message. Should the block name the voided acceptance and its operator words, so the operator re-answers with context instead of from scratch? This decides whether re-entry costs minutes or a re-investigation each time.
- Q5: Should close refuse to advance while a problem of the closing phase carries bindings that a later phase is expected to edit (the D3 revival case)? I say no evidence exists that this has bitten; recording it here so it is a decision, not an oversight.

## Suggested leaf shape

One leaf, no machinery. Surfaces: `residue-triage.ts` (`DispositionFreshness`, `readResidueFreshness`, the void condition), `verification-gate-failure.ts` (block message only, if D4 is taken), tests beside the existing residue suites.

Done-criteria sketch, cheapest sufficient proof first (red before, green after, per standing design):

1. Red-first reproduction at the real boundary: seed hook state with a checker problem in phase A accepted at A's entry time, set the live snapshot to phase B with a later entry time, run the verification-gate rule for an unrelated skill: blocked today, admitted after. The harness pattern already exists (`seedCheckerComplaint` in `.claude/hooks/tests/effort-failures.test.ts:418`).
2. Re-entry still voids: same setup with the snapshot back in phase A at a new entry time: still blocked (guards F7 and keeps `residue-disposition-branches.test.ts:159` meaningful).
3. Unaccepted old-phase checker problem still blocks from phase B (D2-O1).
4. Cohort sibling: acceptance in sibling A honored while the snapshot names sibling B at the shared entry time (R2).
5. `--print-report` no longer lists the accepted old-phase problem (R6), if cheap inside the existing script test.
6. One deliberate break: revert the phase condition and criteria 1 goes red.

Evidence for this map: operator tier, `issues/chart/phase-outcomes/forks/accepted-residue.md` Taken (2026-10-06); better-than-training tier (inspected code), every `path:line` above, read 2026-10-21; intake tier (unverified reporter, since confirmed above), `issues/chart/accepted-residue-phase/INTAKE.md` and #339/#338 seeds; practitioner tier, the heal-existing-state and cover-every-close-path constraints behind D1 and R1.

Summary of picks: D1-O1 phase-aware freshness at the shared reader; D2-O1 only accepted old problems stop blocking; D3-O1 live acceptance per the 2026-10-06 operator decision; D4 message fix only; D5-O1 phase-name identity, blueprint identity named as fog.
