# Merged notes: completion-records (from map-A, map-B, map-D)

Framework main 4e5832fe2c, 2026-11-20. Tags name the slots whose map holds the line.

## Fork deliverable-excuse (#763)

Q1 Where does the fix sit?
- O1 `evaluateVerificationDisposition` (`posttool-core.ts`) judges the problems `recordDeliverableOutcome` just wrote (returned instead of void) with `residueDisposition` accepted-current, "at least one, and all", the `gateExcused` shape; when excused it falls through to shared promotion and returns the normal non-blocked result, so verdict, `stampVerifiedUnits`, freeze, step commit, progression and `finalizeDispatchRecord` run unchanged. (A,B,D) Reason: the one reader that never asks; recheck and posttool share it; no new acceptance path (4a). Cost: one return type, one branch, tests.
- Rejected: a third excuse in `completeDispatchResult` cannot reach promotion, which sits before it (D); the bare `advance-phase.ts --from` workaround skips freeze, commit and promotion (A,B,D); recording `failure_evidence` for VERIFICATION_FAILED so `recordExcusedByAcceptance` applies, wider and still blocks (D); a shared "excused" wrapper, the rule already exists as `residueDisposition` (D).
- `openDeliverableProblems` testing `status !== 'accepted'` without `current` is not a defect: `residueDisposition` never returns accepted with current false (A,B,D).

Q2 What identity does an accepted deliverable problem carry?
- O2 keep `deliverableFindingId` (gate, window, path) as is. (D, A leaning) Reason: the window is one phase entry, re-entry voids the acceptance, a path that passes deletes the problem; hashing reason text voids acceptances on wording.
- O3 bind acceptance to the observed failure/revision and attempt (existing triage bindings for real bytes), so a changed-but-still-failing file or a re-admission at the same handoff path needs a fresh answer. (B) Cost: capture the revision at the writer; old answers treated conservatively.
- Facts: `artifactCurrent` returns true for the synthetic `checker:deliverable-verification:<id>` location, so bytes never void it (B,D); two reasons at one path share an id (B,D).

Pitfalls (all slots): zero-problem failed verification (failed checks with empty `failed`/`unknown`) must stay blocked (A); mixed accepted/open, new failing path, unknown rows and re-entered phase stay blocked (A,B,D); shared-ownership output with an accepted missing file: promotion may fail with `shared-promotion-failed`, needs a stated expected result (B,D); `promotion-recheck.test.ts` "recheck keeps blocking when a required artifact is missing" stays the negative control (D); #762/#775 (assembly-finalize chart) remove the seed's false failure at its producer, no consumed output either way (D).

Proof: `promotion-recheck.test.ts` (printed command, promotion, step commit), `deliverable-notice.test.ts`, `userprompt-deliverable-gate.test.ts`, `residue-verdicts.test.ts`; gap: no test accepts a deliverable problem then runs the recheck (B,D).

## Fork left-walk-entry (#765)

Facts (B,D): a forked worker suspended on `shell-running` gets `suspended_stop` only; a later SubagentHandback only writes the ledger (`recordHandback`); recheck re-judges the frozen stop snapshot, so a `shell-running` suspension never resolves on recheck (D, lookup); only a second terminal SubagentStop completes it. `checkedProgression` advances a passing sibling without looking at unfinished ones. Every non-final advance runs `deleteBlueprintPhaseRecords`, which deletes departed-phase records finished or not; the final advance to `completed` skips it to keep records for the walk receipt (A verified posttool-core `if (advancement.to !== 'completed')`). So the stuck state exists only after a completed walk. `eligibility`'s "completion already passed" is false text for an unfinished left-phase record (A,B,D). #792's supersession needs the old record's `completed_at` and does not apply (B,D).

Q1 How does an unfinished record of a left phase stop blocking entry?
- O1 `enterBlueprintChecked` blocks only on unfinished records whose phase is not history of the leaving walk (`phaseIsHistory` with the leaving snapshot); at a completed walk the record lands in the walk receipt and is deleted with the rest; mid-walk current-slot unfinished records still refuse; `eligibility` names the left-phase reason truthfully. (D) Reason: makes the final advance match every mid-walk advance; `residue-triage.md` already says a completed walk leaves every walk phase quiet. Cost: one filter; `buildWalkReceipt` casts `completed_at as number`, so the receipt type allows a missing stamp.
- O2 keep both guards; make the refusal name the supported recovery, `stop-excluded-worker.ts <task-id> --force --session-ended`, and prove its limits. (B) Reason: a later success cannot prove the old worker stopped. Cost: needs a live task dir and stillness evidence that may have expired (`STOP_EXCLUDED_TASK_DIR_MISSING`), `--force`, and writes a hard-break problem on a finished walk (D).
- O3 recheck closes a left-phase record record-only (true outcome, no progression). (A, withdrawn) Rejected: recheck cannot resolve a `shell-running` suspension (D F7), and would file problems and gate runs into a closed phase (D O7).
- Rejected (D): auto-advance refusing on unfinished siblings (forces a rerun per such phase), deleting unfinished records at the final advance (loses receipt evidence), an age clause (a guess).

Q2 Is the producer (late handback never completing a `shell-running` suspension) in this chart? (D Q3, B Q2) Both say the walk unsticks without it; the producer needs the consumer's `.hook-state.json` backup to read `suspended_stop.conditions`. B: replay `fork-terminal-stop.test.ts` p10 with a FAILED log to see whether main still loses the claim.

Pitfalls: a worker still writing when the next blueprint is entered (B); the same exposure exists at every mid-walk advance today (D). Receipt consumers doing arithmetic on `completed_at` (D, typed optional). `phase-advance-decisions.test.ts` "enter: refuses while unfinished blueprint-mode records stay open" stays green as the current-phase case (D). `lost-receipt-replay.test.ts` asserts "completion already passed" at passed-record sites, which keep the text (D). Triage problems may outlive a walk (D Q5, low confidence).

## Fork phase-writer (#773)

Q1 How do the two writers change?
- O1 `advanceFromChecked` and `rewindChecked` write `phase` and `current_phase_index` through the existing `upsertProgressionField`, used already by `enterBlueprintChecked`, `reconcileChecked` and the `active_skill`/`phase_entered_at` writes. (A,B,D)
- Rejected: anchoring the regexes keeps a second writer (D); rejecting unknown top-level keys is a new gate (D); fixing script-side `startsWith('phase:')` sites, not reachable from a walk (D).
- B reproduced the bug in memory on main: nested keys above root got publish/1, root stayed review/0.

Q2 Does `upsertProgressionField` keep sibling content? (B) Its continuation skipper drops every line after the replaced field until the next line matching `^[A-Za-z_][A-Za-z0-9_]*:` (A verified): a comment, blank line, hyphenated or quoted root key right after `phase:` is deleted. Adopting it for `phase` makes that reachable on every advance. B: test unchanged siblings first, else a column-zero scalar replacement in the isolated frontmatter.

Pitfalls: an already corrupted nested value cannot be restored by the framework; reconcile realigns by name, then approve; operator restores the nested value from history (6a, no migration) (A,B,D). `upsert` appends a missing key; both writers return earlier when the snapshot lacks phase or index (D). Also hits suffixed keys like `last_phase:` today (B).

Proof: `manual-phase-close.test.ts` RW fixtures and approve cases, `hook-state.test.ts`, `manual-gate-entry.test.ts`, `phase-advance-decisions.test.ts` reconcile cases; gap: no fixture with nested keys above root (B,D).

## Split (A,B,D)

Three leaves, one per seed, no blocked-by. Open leaves in render-coverage-truth and repair-loop-closure supply no consumed output; shared files are merge order only.

## Recorded only

- D Q1: `decide` plain close passes a blocked record with no failure evidence (X2); D answers no change (a refusal is a new gate).
- D Q6: docs telling agents to hand-edit state.md (`interaction-checkpoints.md`).
- D X4: TTL exemption for a completed walk's records.

## Where slots differ

1. #763 Q2 identity: B O3 against D O2 (A leans O2).
2. #765 Q1: D O1 against B O2; A withdrew O3.
3. #773 Q2: whether the helper's continuation skip needs a fix in this leaf.
