# Map D: completion-records (#763, #765, #773)

Slot D, 2026-11-20, framework main at 4e5832fe2c. Nothing was run or edited. Every code claim below is an inspected read on that commit unless it is marked otherwise.

Evidence tiers used:
- operator: decision-792 lock (Ivan Juras, 2026-11-20).
- practitioner: the three seed reports in INTAKE.md (consumer-repo agent reports, 2026-11-20, unverified intake).
- better-than-training: my reads of source and docs on main, 2026-11-20. Items that came from a Haiku lookup and that I did not open myself are marked "lookup".
- model-knowledge: none of the picks rest on it.

Correction to my own signposts line (D S3, "reuse #792's rule"): #763 and #765 are reader disagreements like #792, but the #792 rule itself fits neither. `recordSuperseded` in `advance-phase.ts` returns false for a record with no `completed_at`, and the lock's ordering ("opened after the failed record closed") is deliberate. What these fixes reuse is `residueDisposition` and `phaseIsHistory` in `residue-triage.ts`.

## 1. The system

Writers of a `skill_dispatches` record:
- W1 open: admission stamps `opened_at` (lookup: `openDeclaredOutputWindow`).
- W2 claim: `claimDispatch`. `completeDispatchResult` in `posttool/skill-completion.ts` re-enters only a claimed record on recheck.
- W3 suspend: `recordSuspendedStop`, called from `subagentstop-skill.ts` when `recordAgentStop` returns `suspended`. It writes `suspended_stop` only. No claim, no close.
- W4 close: `finalizeDispatch` in `hook-state-tracking.ts` (stamps `completed_at`, `completion_outcome`), and `closeSessionEndedAttempt` (blocked, `failure_evidence`, hard-break fact and problem).
- W5 failure evidence: `recordDispatchFailure`. A VERIFICATION_FAILED verdict records none.
- W6 delete: `deleteBlueprintPhaseRecords` (every record of a departed phase, finished or not, at each non-final advance), `enterBlueprintChecked` (every blueprint record after the receipt), `pruneSkillDispatches` (1 hour TTL).

Writers of a deliverable problem: `recordDeliverableOutcome` in `deliverable-verification.ts` (called from `evaluateVerificationDisposition` and from `deliverableRefusal` in `userprompt-controls.ts`). It keeps operator answers and deletes this dispatch's problems that stopped failing. Acceptance comes from `record-residue-acceptance.ts`.

Readers and what each asks:

| Reader | Function | Honors an accepted deliverable problem | Reads |
|---|---|---|---|
| Completion (posttool and every recheck replay) | `evaluateVerificationDisposition`, `posttool-core.ts` | no | live verification only |
| Checkpoint approve | `deliverableRefusal` → `openDeliverableProblems` | yes | problems |
| Phase close script | `triageRefusals` and `decide`, `advance-phase.ts` | yes | `completed_at`, `failure_evidence`, problems. Never `completion_outcome` |
| Skill admission | `verification-gate-failure.ts` | yes | problems |
| Attempt verdict | `attemptEvidenceClear`, `residue-triage.ts` | n/a | blocked with no `failure_evidence` is not clear |
| Recheck eligibility | `eligibility`, `recheck-completion.ts` | n/a | `completion_outcome`, phase |
| Blueprint entry | `enterBlueprintChecked`, `hook-state-checkpoint.ts` | n/a | `completed_at` only, any blueprint, any phase |

Where two readers disagree:
- X1 completion against approve, close and admission on accepted deliverable problems. This is #763.
- X2 `decide` plain close against `attemptEvidenceClear` on a blocked record with no failure evidence. `decide` counts it as a clean completion.
- X3 blueprint entry against recheck on an unfinished record of a left phase. Entry says "finish it", recheck says "cannot". This is #765.
- X4 `currentSlotPhaseNames` (`hook-state-tracking.ts`) against `readResidueFreshness` (`residue-triage.ts`) on a completed walk. The first returns null ("cannot tell"), so `skillDispatchExpired` exempts every blueprint record from the TTL. The second calls the completed walk an empty slot with every phase history.
- X5 the progression writer (first-match regex) against the state reader (`parseWorkspaceStateSnapshot` in `phase-actor.ts`, a YAML parse of top-level keys). This is #773.

## 2. #763: accepted deliverable problems still block the completion

Findings:
- F1 `evaluateVerificationDisposition` returns `{ disposition: 'blocked', verification }` on `!verificationResult.passed` with no acceptance read. `completeDispatchResult` then picks `verificationFailedResult` before anything else. The two excuse rules in `skill-completion.ts` (`residueExcused`, `gateExcused`) cover residue and gate findings only.
- F2 The documented close is the recheck. `residue-triage.md`, Recording answers: "Running that printed `recheck-completion.ts` command is the close: it runs the skipped required checks against the accepted revision, shared promotion and the step commit. A bare `advance-phase.ts --from` runs no route-bound verification gates and no shared promotion." So the seed's workaround is the documented wrong tool, and its `held: outputs never frozen` line follows: `commitVerifiedStepOutputs` in `skill-completion.ts` is the only caller of `freezeStepOutputs`.
- F3 Shared promotion sits after the failed-verification return inside `evaluateVerificationDisposition`. An excuse added anywhere later cannot reach it.
- F4 The brief's premise on `openDeliverableProblems` is not a defect. `residueDisposition` never returns `accepted` with `current: false`. A voided acceptance has status `void`.
- F5 A deliverable acceptance does not void on file bytes. `artifactCurrent` returns true for a location that is not a file with a revision that is not 64 hex chars. The problem's location is `checker:deliverable-verification:<id>` and its revision is the 16-hex id. It voids on phase re-entry (`phaseEnteredAt` mismatch) and is deleted when its path stops failing.
- F6 `deliverableFindingId` hashes gate id, dispatch key and path. The failure reason (`item.source`) is not in the id.

Pick D1: fix the false check in `evaluateVerificationDisposition`. `recordDeliverableOutcome` returns the problems it saved (today it returns void). The caller treats the failure as excused when that list is not empty and `residueDisposition` says accepted and current for every one. That is the same "at least one, and all" shape as `gateExcused`. When excused, fall through to the promotion branch and return the normal non-blocked result without `verification`.
- Reason: one function changes. The verdict chain, `verificationFailed`, `stampVerifiedUnits`, freeze plus step commit, progression, and `finalizeDispatchRecord` keeping `verified_units` all run through existing code. Posttool and every recheck replay kind share this function. It is the one reader that never asks, so 4a holds: no new acceptance path.
- Cost: one return type change, one branch, new tests. A checker problem stays recorded as operator-accepted while the record closes `passed`, which matches the gate excuse and the doc.
- A failure that is not acceptable still blocks. Unrun (`unknown`) checks and a new failing path are fresh problems with no acceptance.

Rejected:
- O1 a third excuse copy in `completeDispatchResult`. It cannot reach promotion (F3).
- O2 record `failure_evidence` for VERIFICATION_FAILED so `recordExcusedByAcceptance` applies. Wider change, and the completion would still block.
- O3 keep the `advance-phase.ts --from` workaround. It skips freeze, commit and promotion (F2).
- O4 one shared "is this excused" helper for all readers. The shared rule already exists: `residueDisposition`. Every other reader calls it. Adding a wrapper adds a part without removing one.

What a voided acceptance does: every completion re-runs verification live and re-records. A re-entered phase voids the acceptance, so the completion blocks again and the operator answers again. A changed file that now passes deletes the problem. A changed file that still fails on the same path stays accepted (F5, F6).

Fork on F6, finding id and failure reason:
- O5 (pick) keep the id. The window is one phase entry, the operator accepted that path, and hashing reason text would void acceptances on any wording change.
- O6 add `item.source` to the id. It closes the case "accepted as missing, later present with placeholder text". Cost: in-flight acceptances reopen once, and the id depends on message text. Worth it only if `source` is a fixed class and not free text. I did not check that.

Pitfalls:
- R1 shared-ownership output with an accepted missing file. Promotion may fail and return `shared-promotion-failed`, a blocked record with no failure evidence (X2). Removed by a done-criterion case with a shared-ownership fixture and a stated expected result.
- R2 an existing test must stay red-proof. `promotion-recheck.test.ts` "recheck keeps blocking when a required artifact is missing" accepts only `leftover` problems, so the deliverable problem stays open and the recheck must still exit 1. Keep it as the negative control.
- R3 the seed's failure is partly false. The path `/website//src/pages/thank-you.astro` points at the unconditional `outputs_written` block that #762 and #775 fix in chart assembly-finalize. That removes the false failure at its producer. D1 is still needed for true accepted failures. Neither leaf consumes the other's output.
- R4 decision-792 item 2 (restamp `completed_at` only on outcome change). An excused recheck flips blocked to passed, which is an outcome change, so the stamp moves. No conflict.

## 3. #765: unfinished record of a left phase blocks blueprint entry

Findings:
- F7 Producer chain. `recordAgentStop` suspends on `shell-running` from the stop's own `background_tasks`. `subagentstop-skill.ts` then writes `suspended_stop` and returns. A later SubagentHandback only calls `recordHandback` (`lifecycle-posttool.ts`), a ledger write. A notice with the replay command is queued only when every condition is `child-not-terminal`. Recheck re-judges the frozen stop snapshot, so a `shell-running` suspension stays unresolved on every recheck (lookup: `phase-advance-replays.test.ts` asserts this). Only a second SubagentStop judged terminal reaches the completion.
- F8 The hook auto-advance (`checkedProgression` in `posttool-core.ts`) does not look at sibling unfinished records. Run 3 passed and the walk moved on with run 2 open.
- F9 Mid-walk this never sticks: `deleteBlueprintPhaseRecords` deletes run 2 at the next advance. The final advance skips the sweep (`if (advancement.to !== 'completed')`) to keep records for the walk receipt. X4 then exempts the record from the TTL forever. So the stuck state exists only at a completed walk, which matches the seed (two weeks old, `phase: completed`).
- F10 `enterBlueprintChecked` refuses on any blueprint record with no `completed_at`. `eligibility` in recheck returns `completion already passed` when `phaseNow !== phase`, which is false text for this record. No closer can reach the record: advance-phase has no phase to close.
- F11 #792's rule does not cover it (see the correction at the top). `stop-excluded-worker.ts --session-ended` covers it only while the session task dir still exists (`STOP_EXCLUDED_TASK_DIR_MISSING` after cleanup), needs `--force` for a dispatch that writes no retired design, and leaves a hard-break problem on a walk that is over.

Pick D2: fix the false check in `enterBlueprintChecked`. An unfinished record blocks entry only when its phase is not history of the leaving walk, judged by `phaseIsHistory` with the leaving snapshot. At a completed walk every walk phase is history, so the record no longer blocks, lands in the walk receipt and is deleted with the rest. A mid-walk entry with an unfinished current-phase record still refuses, and there the closers work.
- Reason: it reuses the rule `residue-triage.md` already states ("a completed walk leaves every walk phase's residue quiet"). The final advance already judged that phase done with the record open.
- Cost: one filter. `buildWalkReceipt` in `walk-receipt.ts` casts `completed_at as number`, so the receipt type must allow a missing stamp. The `eligibility` message splits in two so the left-phase case says the phase was left.

Rejected:
- O7 let recheck replay a left-phase record. It would file problems and gate runs into a closed phase.
- O8 make the auto-advance refuse on unfinished siblings. Run 3 opened before run 2 closed, so under the #792 ordering nothing supersedes run 2 and a fresh rerun is forced on every such phase.
- O9 delete unfinished records at the final advance, or make `currentSlotPhaseNames` return an empty set for a completed walk. The first loses the evidence the receipt should hold. The second expires completed records after an hour and the receipt loses them. A third return state for "completed" fixes X4 cleanly but touches every caller, and nothing is stuck once D2 lands.
- O10 add an age clause (block while `opened_at` is under one TTL). `opened_at` says nothing about a worker that runs longer, so it is a guess, and the mid-walk sweep has no such clause.
- O11 producer fix now (handback re-judges a suspended record). The host's behavior after a late handback is unknown from code and the record's real `suspended_stop.conditions` are unknown. See Q3.

What a looser check lets through: a last-phase worker still writing when the next blueprint is entered. Its late stop finds no record and its files stay uncommitted. The same exposure exists today at every mid-walk auto-advance (F8, F9). O8 would remove both and is rejected for its cost.

Pitfalls:
- R5 receipt consumers. Readers of the receipt file outside the framework may do arithmetic on `completed_at`. In the repo only `hook-state-checkpoint.ts` and `userprompt-controls.ts` import `walk-receipt.ts`, and the second uses `latestCompletedPhaseDispatch`, which already skips unfinished records. Removed by typing the field optional so the compiler finds the rest.
- R6 the existing refusal test. `phase-advance-decisions.test.ts` "enter: refuses while unfinished blueprint-mode records stay open" seeds an active walk at `units`. It must stay green as the current-phase case.
- R7 message assertions. `lost-receipt-replay.test.ts` asserts `completion already passed` at six sites (lookup). They are passed-record cases and should stay. Any that reach the left-phase branch move to the new text.

## 4. #773: unanchored progression writes

Findings:
- F12 Two writers use first-match regexes: `advanceFromChecked` and `rewindChecked` in `hook-state-checkpoint.ts`, each with `/current_phase_index:\s*\d+/` and `/phase:\s*\S+/`. The second hits the first of a nested `phase:`, `entry_phase:`, `caller_phase:` or `current_phase:`. The first can hit `caller_phase_index:` or a nested copy. `reconcileChecked` and `enterBlueprintChecked` already use `upsertProgressionField`, and so do the `active_skill` and `phase_entered_at` writes two lines below each regex.
- F13 Callers that reach the bad write (lookup, callers not opened by me): checkpoint approve and skip (`resolveGateTransition`), `advancePhaseFromSnapshot`, the posttool advance, `advance-phase.ts`, `rewind-phase.ts`.
- F14 Every hook reader of the tuple parses YAML (lookup: `validate-phase-sequence.ts`, `validate-state-transition.ts`, `validate-progression-tuple.ts`, `validate-orchestrator-work.ts`, `userprompt-controls.ts`, `handoff-resolver.ts`, `paths.ts`, `path-security.ts`). Script readers use `^phase:` with the `m` flag. No other hook writer is unanchored. `reconcile-phase.ts` has no regex of its own.
- F15 Nothing in the repo writes `url_indexing_status`. An agent hand-wrote it. The schema check does not reject unknown top-level keys (lookup, low confidence). So any hand-written mapping with a `phase:` child above the top-level line triggers this.
- F16 Other unanchored or loose sites, all outside the hooks: `test-satellite-network-blueprint.ts` (`state.includes('phase: ' + entry)`, a read in a test script), `record-composition-spine.ts`, `record-mockup-video.ts`, `record-mockup-bundle.ts` (`line.startsWith('phase:')` over the whole file, body included, in recording scripts). `select-mockup.ts` holds a copy of the upsert helper.

Pick D3: in both writers replace the two regex lines with `upsertProgressionField(fm, 'current_phase_index', String(idx))` and `upsertProgressionField(fm, 'phase', name)`.
- Reason: the helper exists, is top-level only by construction, and four of six progression writes in this file already use it. No new code.
- Cost: two two-line edits. One behavior difference: the helper appends a missing key, the regex did nothing. Both writers return earlier when the parsed snapshot lacks phase or index, so the append is unreachable.

Rejected:
- O12 anchor the regexes (`/^phase: .*$/m` as in `run-variant-count-proofs.ts`). It fixes the seed but keeps a second way to write the same fields.
- O13 reject unknown top-level keys in state.md. A new gate, and D3 removes the failure without it (4a).
- O14 fix the F16 sites in this leaf. They are script-side reads and recording writers with line-start matches. Not the seed, not reachable from a walk's hooks.

An already-corrupted workspace: the top-level `phase` holds the old name, the index was advanced, and the nested value was overwritten. On unfixed code each new Approve hits the nested key again, so the workspace stays stuck. With D3, `reconcile-phase.ts` realigns the index to the saved name (the seed shows 1 back to 0), the operator approves again, and the write lands on the top-level line. The framework cannot restore the nested value. The operator restores it from git history. No migration (6a).

Pitfalls:
- R8 no fixture has a nested mapping above `phase:` (lookup S9). RW2 in `manual-phase-close.test.ts` has one below. Removed by a new fixture with a nested `phase:`, a nested `current_phase_index:` and an `entry_phase:` key above the top-level lines.
- R9 root state. With no active workspace the spec path falls back to the root `.spec`, whose `blueprint_call` holds `caller_phase` (lookup, low confidence that advance can run there). D3 removes it either way.

## 5. Split and dependencies

Three leaves, one per independently checkable outcome, no blocked-by among them:
- L1 accepted deliverable problems close through the recheck (D1). Edits `evaluateVerificationDisposition` and `recordDeliverableOutcome`.
- L2 an unfinished record of a finished walk does not block entry, and recheck names the real reason (D2). Edits `enterBlueprintChecked`, `buildWalkReceipt`, `eligibility`.
- L3 advance and rewind write only top-level fields (D3). Edits `advanceFromChecked`, `rewindChecked`.

L2 and L3 touch the same file in different functions. That is file overlap, not consumed output.

Open leaves under `issues/open/`:
- render-coverage-truth/render-coverage-shapes: no shared reader. Its brief names only `page-map-data-pairing.test.ts` and `approved-render-coverage.test.ts`.
- repair-loop-closure: gate-rerun-supersede, upstream-findings-to-operator and repair-gate-exits edit `advance-phase.ts`, and gate-rerun-supersede edits `finalizeDispatch`. None of L1 to L3 edits `advance-phase.ts` or `finalizeDispatch`, and none needs their output. If the chart takes Q1 as work, that work sits in `decide` beside gate-rerun-supersede and should be ordered after it to avoid a rebase, not because of a dependency.

## 6. Proof

Commands: `bun run hooks:typecheck`, `bun run hooks:verify`. Single file: `bun test --isolate ./<path>`. `hooks:selftest` covers only `.claude/hooks/tests`, so new cases go there, not under `workflow/scripts`. No paid or live run is needed for any leaf. Fixtures are synthetic.

Existing files that already build the states (line numbers from the lookup, not all opened by me):

L1:
- `promotion-recheck.test.ts`: `buildFixture`, `acceptProblems`, `runPrintedCommand`, `bumpEnteredAt`. The cases "the printed recheck command closes an accepted residue" and "the accepted-residue close commits the step" already assert promotion, step commit and the advance after an accept-then-recheck. I read both.
- `deliverable-notice.test.ts`: a real `completeDispatch` over a missing `deliverable_path` ending in VERIFICATION_FAILED, in direct and blueprint mode, plus checkpoint and non-checkpoint progression.
- `userprompt-deliverable-gate.test.ts`: accepts a deliverable problem with `recordAnswer` (`seedFailure`, `seedDispatch`).
- `residue-verdicts.test.ts`: `completeDispatch(..., recheck: true)` after an acceptance.
- Gap: no test accepts a deliverable problem and then runs the recheck. New cases: all accepted closes, promotes, commits, keeps `verified_units` and advances. One of two accepted still blocks. A new failing path after acceptance blocks. A re-entered phase blocks. The R1 shared-ownership case.

L2:
- `phase-advance-decisions.test.ts`: "enter: refuses while unfinished blueprint-mode records stay open", "offer-walk: a walk to completed leaves a receipt with every dispatch path", "leave: transition to completed keeps the last phase for the walk receipt" (`runEnter`, `seedRecord`, `runDecide`).
- `walk-receipt.test.ts`: pure `buildWalkReceipt` cases.
- `phase-aware-residue.test.ts`: a real final advance to `completed`.
- `stop-excluded-worker.test.ts` and `phase-advance-replays.test.ts`: `suspended_stop` record builders (`seedCloseFixture`, `seedSuspendedRecord`, `seedSuspendedShells`).
- `lost-receipt-replay.test.ts`: the `completion already passed` assertions.
- Gap: no fixture holds a completed walk with an unfinished record. New cases: entry succeeds, the receipt lists the record with no stamp, the record is deleted. Mid-walk current-phase unfinished record still refuses. Recheck on the left-phase record prints the new reason.

L3:
- `manual-phase-close.test.ts`: RW1 to RW9 for `rewindChecked` (`rewindTo`, `writeWorkspaceState`), C5 and C6 for approve and skip with a nested `blueprint_call:` in the root sentinel.
- `hook-state.test.ts`: "advancePhase with empty active_skill leaves the following frontmatter lines intact", approve cases.
- `manual-gate-entry.test.ts`: a direct `advanceFromChecked` call.
- `phase-advance-decisions.test.ts`: reconcile cases and "checkpoint approval on a stale tuple names the reconcile operation".
- Gap: R8. New cases: the R8 fixture through approve, posttool advance, `advance-phase.ts` and rewind, asserting the nested values are byte-identical after the write. The corrupted stale tuple (old name, advanced index) through reconcile then approve.

## 7. Questions the brief misses

- Q1 (X2) Should `decide` plain close and checkpoint approve refuse a blocked record that has no failure evidence, and name the recheck command? Today they pass it with outputs unfrozen and promotion skipped, and print `held`. My answer: no change in this chart. After D1 the operator has no reason to take that route, the doc already says it is the wrong tool, and a refusal is a new gate under 4a.
- Q2 (F6) Should the finding id carry the failure class? My answer: keep (O5), unless `item.source` is a fixed class.
- Q3 (F7) Is "a late handback on a suspended record does nothing, and recheck can never resolve a `shell-running` suspension" in scope? It is the producer of #765's record. It needs the consumer's backup of `.hook-state.json` (the seed says the operator kept one) to read `suspended_stop.conditions` and the ledger events, read only. My answer: record it as a need and a separate seed. D2 unsticks the walk without it.
- Q4 (X4) Leave the TTL exemption at a completed walk? My answer: yes. After D2 the stale record blocks nothing and the next entry deletes it.
- Q5 Problems that outlive a walk. The final advance skips the sweep and entry deletes records but, as far as I read, not triage problems. A re-entered walk of the same blueprint could meet an old open problem at the same phase name, where it is no longer history, and Skill admission would block. This is also why the `--session-ended` route is a poor exit for #765: it writes a hard-break problem. Low confidence. I did not trace entry's handling of `triage_problems` end to end, and `phase-advance-decisions.test.ts` has sweep cases at the final close that I did not read.
- Q6 Docs tell agents to hand-edit state.md (lookup: `interaction-checkpoints.md` "set next phase" on Approve, against `invoke-contract.md` and `parallel.md` saying never). That is one way a nested key appears. Out of this chart's seeds.

## 8. Bottom line

Three independent leaves, each a fix to the one reader or writer that is wrong, no new gate or acceptance path, all provable with synthetic fixtures under `.claude/hooks/tests/` and `bun run hooks:verify`:
1. D1: `evaluateVerificationDisposition` asks `residueDisposition` about the problems it just recorded, and an all-accepted failure falls through to promotion, commit and progression.
2. D2: `enterBlueprintChecked` ignores unfinished records whose phase is history of the leaving walk, the receipt lists them, and recheck prints the true reason.
3. D3: `advanceFromChecked` and `rewindChecked` write `phase` and `current_phase_index` through `upsertProgressionField`.

The one thing that should change in the session's plan: this chart does not reuse #792's supersession rule. It reuses `residueDisposition` and `phaseIsHistory`.
