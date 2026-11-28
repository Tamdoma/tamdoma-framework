# Unit dispatch verdict and directory outputs

## Question

1. When unit evaluation throws, or a unit the log marks `done` is not `complete` in the outcome store, what does the completion say? (a) blocked, entering the hook's failure evidence so no step commit or progression runs; (b) blocked only when the evaluator throws; (c) leave the verdict and teach recheck to read `failure_evidence`.
2. What does a directory listed in `units[].outputs` become? (a) the evaluator records that unit `unresolved`, its `missing` naming the path as a directory; (b) the log parser rejects the whole log; (c) skip or expand the directory.
3. Does the blocked evaluator path record a hard break? (a) no, for both unit defects and evaluator throws; (b) a hard break for machine errors only.

### Carries

- Signposts (forks/signposts.md): 1a one home per fact, status from content a unit owns; 3a one executable contract; 4a fix at the producer, a check only where the producer cannot prevent the miss; 5a a test exists only as a done-criterion's proof; 8a new walks only, no migration code.
- #413 K16 (`issues/chart/satellite-generated-design/forks/package-contract.md`): package files declared as outputs, no catch-all in `fileBytes`.
- `issues/chart/attempt-outcome-record/forks/outcome-verdict.md`: `completion_outcome` decides.
- Open leaves with landing contact: `issues/open/lost-stop-hook/close-lost-stop` (recheck-completion.ts), `issues/open/walk-stop-truth/step-halts/halt-record` (log-facts.ts, skill-completion.ts, recheck-completion.ts).

## Findings

Map exchange: slots/map-A.md, map-B.md, map-C.md, merged in slots/map-merged.md, rebuttals slots/map-rebuttal-B.md and map-rebuttal-C.md.

- Root cause (A,B,C), code at 5351fc6f3f: `fileBytes` (`.claude/skills/_shared/scripts/unit-outcomes.ts`) rethrows every error except ENOENT; a directory output passes `existsSync` in `evaluateUnits` and raises EISDIR from `artifactRevisionFor` inside `withOutcomeLock`, before `recordOutcomes`, so no unit of the dispatch is recorded. Bun 1.4.5's message names no path (A, observed). `skill-completion.ts` catches it into `recordDispatchSkillFailure(..., true)` (failure_evidence, execution hard break, triage problem) and the verdict chain never reads it, so `finalizeDispatchRecord` stamps `completion_outcome: passed`. Recheck `eligibility` and pretool log-collision read `completion_outcome`; `advance-phase.ts` `checkManifestRule` reads `failure_evidence`. Every exit closes. The `supersedeReviewedPages` path in the same file already blocks on its own errors.
- Wider class (A,B): a log-`done` unit the store does not hold `complete` still passes. `domainCheck`'s only not-ok paths are missing or empty artifacts, failed page evidence and unparsable review or variety artifacts (A read), all worker defects. A unit the log marks failed is outside the class.
- Where the class must enter (B M2): `completion` is computed only when `failureEvidence === null || gateExcused`, and the code after the verdict runs `stampVerifiedUnits`, `commitVerifiedStepOutputs` and `processProgression` whenever `completion !== null`. Added only to the verdict ternary, the notice would read blocked while commit and progression still run.
- Both evaluator reads (C rebuttal 1): `artifactRevisionFor` runs inside `domainCheck` for done units and again unconditionally for every unit, so a failed unit listing a directory also throws unless the directory case is handled in `artifactRevisionFor` itself.
- Parser location rejected (B rebuttal 1, C conceded): `parseLogFacts` has no manifest, so it cannot rebase outputs under `manifest.output_dir` as `evaluateUnits` does, and a parse reject drops every unit of the log.
- Hard break (B withdrew, A,B,C agree on non-break): `attemptEvidenceClear` (`residue-triage.ts`) never clears an attempt carrying a hard break recorded after its open, so a same-attempt recheck after a fix could never close. `coverageMissingUnits` already refuses the close while units are unproven, so the break protects nothing.
- Acceptance (B M1): a non-break failure files an acceptable problem through `recordUnattributedFailureProblem`; accepting it does not cover the units, so `checkManifestRule` still refuses with coverage incomplete. A: that refusal is correct (an unproven unit must not close), so the leaf adds nothing for acceptance.
- Leftover match (C rebuttal 3): `clearLogLeftovers` matches `problem.location === logPath` as raw strings. Unproven whether the two forms differ on this path; it is an `Open for the plan:` question covered by the end-to-end done-criterion.
- Free check (A, 2026-11-24): of the skill log templates with a `units:` block, only design-satellite-homepage lists `units[].outputs`, and both of its templates list files only. Limit: logs written by scripts were not read.

## Charting proofs

1. Directory raise today. Command: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts -t 'directory raises'`. Identity: local, no outside call. Version: framework 5351fc6f3f, Bun 1.4.5. Date 2026-11-24. Result: 1 pass (a declared directory raises instead of reading as missing). Cleanup: none needed. Limits: proves the raise in `fileBytes`; does not run the completion hook.
2. Log-collision opens for a blocked owner. Command: `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts -t 'DONE log'`. Identity: local. Version: as above. Date 2026-11-24. Result: 2 pass ("blocks Skill dispatch when log_path already holds a DONE log", "allows Skill dispatch when the DONE log owner completed blocked"). Cleanup: none. Limits: does not prove recheck eligibility or the phase close after replay.
3. Recheck eligibility (read, 2026-11-24): `recheck-completion.ts` `eligibility` refuses only `completion_outcome === 'passed'` before its phase and completion checks. Limits: a read, not a run; the leaf's end-to-end criterion proves the replay closes.

## Taken

A's pick under full autopilot, 2026-11-24: 1a, 2a, 3a.

- 1a, because signpost 1a: the verdict and the unit store must say the same thing, and the store is the one home for unit status. The evaluator throw and every log-`done` unit not `complete` join the hook's failure evidence ahead of the gates (B M2), so `completion` is not computed, nothing is committed or progressed, and `gateExcused` cannot reopen it. The evidence names each unit and its `missing` entries. Recheck and pretool are not changed: a blocked record is already replayable and re-dispatchable. Rejected: 1b leaves the same dead state for a missing or empty output; 1c keeps two homes.
- 2a, because the evaluator already owns "declared artifact not delivered" and can rebase paths; the result is one unit marked, siblings recorded. Handled inside `artifactRevisionFor` so every read of a declared output treats a directory as not delivered, named in `missing` as a directory with "list its files". `fileBytes` keeps raising every other error (K16's result, no swallowed miss, stands; the raise for directories was its means). Rejected: 2b drops every unit and cannot rebase; 2c reverses K16 and hashes sidecars.
- 3a, because a hard break makes a same-attempt recheck unable to close after the fix, and the coverage refusal already holds the phase. Rejected: 3b (B withdrew it).

Binding avoidance: a directory finding names its path; the throw path and the unit-defect path both block before commit and progression; no hard break on either; recheck-completion.ts and pretool-skill.ts unchanged; old proofs that pin the directory raise (`unit-outcomes-declared.test.ts` "a declared path that is a directory raises", `design-satellite-homepage/test/package-log.test.ts` where it pins it) are replaced by the leaf's own proofs.

Standing consultant dissent: none.

Correction 2026-11-24 (A, after leaf review slots/leaf-review-B.md F1-F6 and slots/leaf-review-C.md 1-3):
- 2a's means: the directory case is handled in the read every evaluator path shares, so every read of a declared output in `evaluateUnits` treats a directory as not delivered — the revision read, `domainCheck`'s empty-file read and the pinned page-unit reads of the unit path and evidence path (B F2, C 3). "Handled inside `artifactRevisionFor`" alone was wrong: `domainCheck`'s empty check reads first.
- Binding avoidance: `design-satellite-homepage/test/package-log.test.ts` pins no directory raise (B F3, C 2); the old proof pinning it is `.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts` "a declared path that is a directory raises".
- Added (B F1): a redelivered output under an unchanged log must record. `recordOutcomes` skips an attempt whose `attempt_id` and `log_fingerprint` are already stored, so a recheck after the missing file is delivered, log untouched, keeps the store `unresolved` while the returned outcome reads `complete`: the verdict would pass over an unproven store, #875's end state. The leaf owns that skip; the result is that a same-attempt recheck after delivery completes and the store reads `complete`.
- Added (B F6): a passing same-attempt recheck or same-handoff re-dispatch re-evaluates every unit of the handoff, so its step commit holds every dispatched unit's outputs, the proven siblings included.
- `clearLogLeftovers` (`residue-triage.ts`) joins the leaf's owned surfaces for the case the plan finds the path forms differ (C 1).

Correction 2026-11-24 (A, after final-shape check slots/final-check-B.md F1-F3 and slots/final-check-C.md 1-2): the store rule is stated by its result, adopting both peers' proposals. Re-evaluating the same `attempt_id` and `log_fingerprint` records a new attempt only when no stored attempt of that key is `complete` and the new disposition differs from the latest stored one; a unit an attempt of that key already completed is never re-recorded, so post-completion drift still voids it through `revisionsMatch`. A disposition can change with log and artifact bytes unchanged (rendered-variety peer hashes sit in `input_revision`, B F1), and re-recording a completed unit would bless drifted bytes (C 1). Consumers named for the plan: the unit-record mirror read by `unitsProvenComplete` (`advance-phase.ts`) (B F2), and `resolveRetryTransfers` (`step-commit.ts`) for a lane that re-dispatches only the unproven unit under a new handoff id (B F3). No further check: the rule is the peers' own combined proposal.
