# Brief-2: completion path and failure notice (U2)

## 1. Goal

Thread the U1 verification verdict through completion (plan D5): blocked-by-verification-failure at a checkpoint phase arms the gate without advancing, and the background notice says verification failed in blueprint and direct mode. Starts from the lane HEAD with U1 landed.

## 2. Numbered acceptance criteria

1. A forked blueprint completion whose verification fails arms the checkpoint gate, does not advance the phase, and queues a notice that says verification failed, names phase/skill/failed paths, and gives the log path; the notice never contains "complete".
2. A forked direct-mode completion whose verification fails queues the same failure notice shape.
3. A forked completion whose verification passes keeps the current "complete" notice and current progression behavior.
4. Non-verification blocks (blueprint mismatch, shared-promotion failure) behave exactly as before: no gate arming from this leaf.

## 3. Read-first list

- `.claude/hooks/posttool/posttool-core.ts` (`evaluateVerificationDisposition`, `processProgression`, `checkedProgression`)
- `.claude/hooks/posttool/skill-completion.ts` (`completeDispatch`, `processVerifiedSkillCompletion`, `processDirectSkillCompletion`, `finalizeDispatchRecord`, `formatBackgroundNoticeLine`)
- `.claude/hooks/infrastructure/deliverable-verification.ts` as landed by U1 (`runDeliverableVerification`, `recordDeliverableOutcome`)
- `.claude/hooks/tests/subagent-stop-completion.test.ts` (completeDispatch plus sandbox-file patterns to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `posttool-core.ts`, `skill-completion.ts`, `tests/deliverable-notice.test.ts` (new). Lands after U1; consumes U1's `runDeliverableVerification(logPath, handoff, skillName)` returning `{ passed, checks, failed, unknown }` and `recordDeliverableOutcome({ phase, dispatchKey, skill, logPath, failed, unknown })` with dispatchKey equal to `normalizeRepoRelative(handoffPath)`. Shared test resources: none.

- `evaluateVerificationDisposition` returns `verification?: { failed: Array<{path, source}>, unknown: Array<{reason}> }` (present when verification ran) and calls `recordDeliverableOutcome` with phase from `handoff.phase` (or `direct-mode`) on every run verification, pass or fail.
- `processProgression`: when disposition is blocked but the result carries a failed verification and mode is blueprint, proceed into blueprint progression with a `verificationFailed` flag instead of returning early. In `checkedProgression`, after the stale check: checkpoint phases fall through to the existing arm branch; non-checkpoint phases return noop without advancing and without cohort writes.
- `processVerifiedSkillCompletion` and `processDirectSkillCompletion` return the verification detail (or null); `completeDispatch` passes a failure descriptor into `finalizeDispatchRecord`, whose notice line on verification failure reads e.g. `Batch <label> verification failed — phase <phase> skill <skill>: <paths>. Evidence: <logPath>`. No `failure_evidence` write, no pending-gate use.
- Tests drive `completeDispatch` with claimed forked dispatches and real sandbox handoff/log/file trees; blueprint cases set up the minimal sandbox blueprint state (copy the smallest setup that makes `readEffectivePhaseSnapshot` resolve; keep one direct case light).

## 5. Do-not, reasons and exceptions

- Do not change verification verdicts or triage-record shape: U1 owns them; a wrong verdict is a mismatch, not a local patch. Exception: none.
- Do not arm gates for mismatch or promotion blocks: only verification failure arms (criterion 4). Exception: none.
- Do not touch userprompt-controls or drain order: U3 owns them. Exception: none.
- Do not alter passing-path behavior (notice text, advance, cohort): criterion 3 pins it. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: verdicts, non-verification blocks, U3 surfaces, and the passing path stay as specified unless A revises this brief.

## 6. Ordered steps

1. Write `tests/deliverable-notice.test.ts` for criteria 1-4; run red (failure notice absent, gate unarmed on failure).
2. Thread the verification detail through posttool-core and skill-completion (criteria 1-3).
3. Add the arm-on-verification-failure branch (criterion 1) with the stale check first.
4. Prove criterion 4 with the existing block paths untouched; run section 7; show one deliberate break turning a test red, then green.

Advisory size: about 3 files and under 12 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/deliverable-notice.test.ts
bun run hooks:typecheck
AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b bun run hooks:parity && bun run contracts:verify
```

Install deps first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

All criteria green with pasted results. Report links each criterion to its test. Commit only this chunk (the new test file needs no trailer).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
