# Plan: deliverable-acceptance-close

Leaf under issue `accepted-deliverable-close` (#763). Slot A synthesis, 2026-11-20.
Branch `deliverable-acceptance-close` on `AKROGON_BASE` 63828a52f3; clean checkout.
Serial-solo: one unit holds every owned path, so A implements the plan itself (implement-issue serial rule).

## Decisions

- D1: The excuse lives in `evaluateVerificationDisposition` (`posttool-core.ts`): after `recordDeliverableOutcome` returns the problems it saved, when `verificationResult.passed === false` and `problems.length > 0 && problems.every(p => residueDisposition(state, p.problem_id, fresh)` is accepted-current `)`, the `blocked` return is skipped and the shared-output flow runs unchanged. `state = readHookState(true)` and `fresh = readResidueFreshness()` — the same state and freshness `residueExcused`/`gateExcused` use in `skill-completion.ts`. No new wrapper, matching the locked shape.
- D2: The excused result carries no `verification` field: `evaluateSkillCompletion` sees `verification === null`, `progression.verificationFailed === false`, so the verdict chain in `completeDispatchResult` (`completion.verification !== null && !passed` → VERIFICATION_FAILED) is bypassed and `skill-completion.ts` needs no change (design). On a shared-output handoff the flow reaches `promoteSharedDeliverableForHandoff` and returns `finalize-ready`; on non-shared it returns `skip`, same as a passing run. The checkpoint arm, `stampVerifiedUnits`, freeze, step commit, progression and `finalizeDispatchRecord` run unchanged.
- D3: The `shared-promotion-conflict` emit stays inside the unexcused `!passed` branch only: an excused run reaches the real promotion call, which emits its own diagnostic (criterion 5). The excuse never overrides promotion's own result — `promotionResult.promoted === false && !alreadyPromoted` still returns `blocked` with `shared-promotion-failed`.
- D4: `recordDeliverableOutcome` gains required nullable fields `handoff: Record<string, unknown> | null` and `handoffPath: string | null`, and returns the `TriageProblem[]` it saved (was void; compatible signature widening). Required fields force every caller to name the binding inputs loudly; null is an explicit "no handoff" state.
- D5: `recordDeliverableOutcome` builds `bindings` per saved problem in one place: `attempt = { path: handoffPath === null ? null : normalizeRepoRelative(handoffPath), id: typeof handoff?.id === 'string' ? handoff.id : '', inputs_sha: sha256(canonicalJson(handoff?.inputs ?? null)) }` and `artifacts = item.read !== undefined ? { [item.read.path]: item.read.sha } : {}` (maps the failed item by index to its gate-finding problem). No `manifest`, `evaluator`, `dispatch` or unit artifacts (design D A3). `unknown:` problems and the attempt binding get `{ artifacts: {}, attempt }` too — every deliverable problem carries `bindings`.
- D6: `ObligationFailure` gains `read?: { path: string; sha: string }` — the repo-relative path (`repoRelativePath`, which preserves absolute forms so `resolveDeclaredArtifact` re-resolves it) and sha256 of the regular file the scan actually read. Set only when a regular file existed, so the existing `toContainEqual({path, source})` assertions keep matching. Scan sites: check 1 binds the empty log file; check 2 binds a `deliverable_dir` resolving to a file; check 3 pushes stay read-less (failures there only fire when no file exists); check 4 binds the first existing candidate (which failed the obligation, e.g. a regular file under a directory obligation); check 5 binds the resolved file it scanned. `obligationSatisfied`'s candidate walk is shared through one `obligationCandidates` helper so the satisfied probe and the read probe never diverge.
- D7: `deliverableRefusal` (`userprompt-controls.ts`) passes `handoff: latest.handoff` and `handoffPath: latest.windowKey` — the same values `evaluateVerificationDisposition` normalizes, so checkpoint Approve and completion store identical bindings (design K3). It still calls `runDeliverableVerification` without promotion roots: an accepted file promotion moved is missing locally, the re-recorded `{}` binding voids the old acceptance (criterion 4, narrowed). No change to `openDeliverableProblems` and none to `residue-triage.ts`.
- D8: Consequence accepted in the design: every deliverable acceptance recorded before this leaf voids once — old acceptances carry a `bindings_sha` computed over `problem.bindings === undefined` (`canonicalJson(null)`), and problems now store bindings. Fail-loud under signpost 6a.
- D9: Test changes are confined to the three owned test files. `recordDeliverableOutcome`'s new required fields are filled at the three existing call sites in `deliverable-verification.test.ts` (with `handoff: null, handoffPath: null`) and in `userprompt-deliverable-gate.test.ts`'s `seedFailure` (real handoff + window key). `buildFixture` in `promotion-recheck.test.ts` gains two options: `checkpointPromote` (blueprint `checkpoint: true`) and `finalStep` (single-phase blueprint). No fixture file under a shared root; no new helpers beyond a `doneLog(units)` writer.
- D10: Proof commands use the repo's own runner form from the readiness baseline: `bun test --timeout=30000 --isolate <file>` per touched test file, through `akrogon run-check`. No `merge_checks`, no whole-suite requirement — the brief names none.
- D11: The plan's serial-solo run is one unit; A implements it under implement-issue's serial rule (configured `implement: subagents` is overridden by "every wave holds one unit").

## Read-first paths

- `.claude/hooks/posttool/posttool-core.ts` — `evaluateVerificationDisposition` (verification run, outcome record, blocked/shared-promotion flow)
- `.claude/hooks/infrastructure/deliverable-verification.ts` — `runDeliverableVerification` (5 checks, `failed`/`unknown` rows), `recordDeliverableOutcome`, `openDeliverableProblems`, `deliverableFindingId`
- `.claude/hooks/infrastructure/residue-triage.ts` — `residueDisposition`, `readResidueFreshness`, `bindingsCurrent`/`attemptCurrent`/`artifactsCurrent`, `canonicalJson`, `applyTriageProblems` (keep-answer merge)
- `.claude/hooks/infrastructure/hook-state-core.ts` — `TriageBindings`/`TriageProblem`/`ResidueAcceptance` shapes
- `.claude/hooks/posttool/skill-completion.ts` — `residueExcused`/`gateExcused` predicate shape, `evaluateSkillCompletion`, `verificationFailedResult`, `stampVerifiedUnits`, `commitVerifiedStepOutputs`, `finalizeDispatchRecord`
- `.claude/hooks/userprompt/userprompt-controls.ts` — `deliverableRefusal`, `handleCheckpoint`
- `.claude/hooks/infrastructure/shared-promotion.ts` — `validatedPromotionRoots`, `promoteSharedDeliverableForHandoff`, `sharedRecordMatches`
- `.claude/hooks/infrastructure/verification-gates.ts` — `problemRecordContext`/`bindingsFor` (the binding recipe this leaf mirrors without manifest/evaluator)
- `.claude/workflow/scripts/record-residue-acceptance.ts` — acceptance pin compare (`canonicalJson(live.bindings)`), `recheck_command` assembly
- `.claude/hooks/scripts/recheck-completion.ts` — the printed command's boundary
- `.claude/hooks/tests/promotion-recheck.test.ts` — `buildFixture`, `acceptProblems`, `runPrintedCommand`, `stateProblems`, `bumpEnteredAt`, residue-close section
- `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` — `seedDispatch`, `seedFailure`, `seedGate`, `runPrompt`
- `.claude/hooks/tests/deliverable-verification.test.ts` — `recordDeliverableOutcome` call sites
- `issues/chart/completion-records/forks/deliverable-excuse.md` — locked fork decision
- `learnings/LESSONS.md` — reviewed; no lesson matches this leaf's mechanism

## Interfaces

- `recordDeliverableOutcome(input): TriageProblem[]` — input gains `handoff: Record<string, unknown> | null`, `handoffPath: string | null`; returns the saved problems.
- `ObligationFailure` gains `read?: { path: string; sha: string }`.
- `evaluateVerificationDisposition` — unchanged signature; its `!passed` branch consults stored dispositions before blocking.

## Checklist (waves)

Wave 1 — U1 (serial-solo; A implements):
- Owns: `.claude/hooks/infrastructure/deliverable-verification.ts`, `.claude/hooks/posttool/posttool-core.ts`, `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/tests/promotion-recheck.test.ts`, `.claude/hooks/tests/userprompt-deliverable-gate.test.ts`, `.claude/hooks/tests/deliverable-verification.test.ts`
- Shared test resource: none (each test builds a private temp git repo or the file's own sandboxed TEMP_ROOT)
- Lands first: none (single unit)
- Items: scan-read capture on `ObligationFailure`; bindings construction + return in `recordDeliverableOutcome`; excuse branch in `evaluateVerificationDisposition`; `handoff`/`handoffPath` args in `deliverableRefusal`; planned criterion tests (committed before product code, `Test-Change` trailers on the two existing-file edits); compile-out call-site updates in the same test commit.

## Criteria → proofs

All proof commands run in the worktree through `akrogon run-check --name <label> -- <cmd>`. Size: seconds each. Rerun trigger for every criterion: any change to `deliverable-verification.ts`, `posttool-core.ts`, `userprompt-controls.ts`, `residue-triage.ts` disposition/binding code, `shared-promotion.ts`, `record-residue-acceptance.ts`, `recheck-completion.ts`, or the three test files — the proofs replay deterministically against temp fixtures (no model, no recording, no outside stage).

### Criterion 1 (accepted deliverable problems close through the printed command)

Tests in `promotion-recheck.test.ts` (extend the deliverable-acceptance section):
- `the printed recheck closes a step whose deliverable-verification problems are all accepted` — boundary: `posttool-skill.ts` for the blocked completion, `record-residue-acceptance.ts` for the answers, the printed `recheck-completion.ts --step promote --session ... --window ... --opened_at 2000` for the close. Before: `outputs.tokens_file` deleted → first completion prints `VERIFICATION_FAILED`, record `completion_outcome === 'blocked'`, phase `promote`, exactly one `checker:deliverable-verification:` problem with `bindings.attempt.path === HANDOFF`, `bindings.attempt.id === 'promotion-recheck'`, `bindings.artifacts === {}`. After: exit 0 `step 'promote' completed`, phase `finish`, `promotion.yaml` + `promoted-to.txt` present, exactly one new commit (`git rev-list --count before..HEAD` is 1) committing `site/output/pack.json` bytes (work.items commit-eligible output + baseline, as the existing commit test). Catches: excuse not consulted, `verification` leaked into the result, promotion skipped, commit skipped or duplicated.
- `a final-step excused completion stores the record passed with its verified units` — `finalStep` blueprint (single `promote` phase), log carries `unit-a done`. After: phase `completed`, surviving record `completion_outcome === 'passed'`, `verified_units === ['unit-a']`.
- `a checkpoint excused completion arms the gate and stores the record passed` — `checkpointPromote` blueprint. After: `checkpoint_gate.status === 'awaiting_user'`, record `passed`, `verified_units === ['unit-a']`, phase still `promote`.

Proof command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'deliverable-verification problems are all accepted|final-step excused|checkpoint excused'` — red now (the excuse does not exist).

### Criterion 2 (every unaccepted/drifted state still blocks VERIFICATION_FAILED)

Seven tests in `promotion-recheck.test.ts`; each builds the same blocked completion, accepts, perturbs, runs `runRecheck` (or `runPrintedCommand`), asserts exit 1 + phase `promote` (+ no promotion markers). Each is red under the recorded temp edits below:
- `recheck blocks while any deliverable-verification problem stays unaccepted` — two checker problems (`outputs.tokens_file` deleted + `inventory` entry `missing-other.md` missing), accept only the first. Condition: `every`, violated by TE2.
- `recheck blocks on a failing path first recorded after the acceptance` — accept the missing-tokens problem, then add `outputs.extra_file` to the handoff (outputs are not `inputs`, so `attempt.inputs_sha` survives) pointing at a missing path → new problem unaccepted. Condition: `every`, violated by TE2.
- `recheck blocks an unrun deliverable check` — handoff `route: 'x'`; fixture SKILL.md declares `routes: {x: [broken]}`; `subroutines/broken.md` declares `outputs_written: [{path: 'deliverables/[unresolved-input]/x.md'}]` with no matching input → `unknown:` problem (`acceptable: false`) beside the checker problem; accept the checker. Condition: `every` (unknown is unanswerable), violated by TE2.
- `recheck blocks a deliverable acceptance stamped for an earlier phase entry` — accept, `bumpEnteredAt(f, 1500)` (dispatch `opened_at` 2000 stays strictly after), recheck. Condition: `fresh.phaseEnteredAt` binding, violated by TE2 (fresh dropped).
- `recheck blocks an accepted existing file whose bytes changed and still fail` — `inventory` declares the tokens path, file holds `[TODO]`; accept; rewrite bytes to `[PLACEHOLDER]`; recheck. Condition: `bindings.artifacts` sha, violated by TE1.
- `recheck blocks an accepted existing file that was deleted` — same, `rm` after accept. Condition: `bindings.artifacts`, violated by TE1.
- `recheck blocks an accepted missing file that now exists and still fails` — accept the missing-file problem (both `outputs.tokens_file` and the `inventory` obligation name the same path → one finding id), then write `[TODO]` bytes; recheck. Condition: `bindings.artifacts` (`{}` → `{sha}` change voids), violated by TE1.

Proof command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'deliverable-verification problem stays unaccepted|failing path first recorded|unrun deliverable check|earlier phase entry|bytes changed and still fail|accepted existing file that was deleted|missing file that now exists'`.

### Criterion 3 (same handoff, unchanged bytes keeps the answer; output-root placeholder binds a resolvable path)

- `a recheck of the same handoff over unchanged bytes closes without a second acceptance` — after the accepted close, `residue_acceptances` still holds exactly one entry (no second answer recorded) and phase `finish`.
- `a placeholder failure under an output root binds the resolved path so its acceptance closes` — `inputs.output_dir = 'deliverables/batch'`, log `inventory: ['rel-todo.md']`, file at `deliverables/batch/rel-todo.md` holding `[TODO]`. Assert the recorded problem's `bindings.artifacts` key is `deliverables/batch/rel-todo.md` (the resolved repo-relative path, not the declared `rel-todo.md`) with the file's sha, `bindings.attempt` present; accept; recheck exit 0, phase `finish`, shared root promoted.

Proof command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'unchanged bytes closes without a second acceptance|placeholder failure under an output root'` — red now.

### Criterion 4 (checkpoint Approve after an excused completion)

In `userprompt-deliverable-gate.test.ts` (`runPrompt` boundary, `checkpoint_gate` + `latestCompletedPhaseDispatch` seeded):
- `Approve after an excused completion accepts a still-missing accepted file with no second answer` — missing `deliverables/u3-excused-*.md`; `seedFailure` records the problem with the new `handoff`/`handoffPath` args; `recordAnswer` against the live entry; `runPrompt('A')` → `Checkpoint approved`; assert stored `bindings.attempt.id === 'u3-excused-missing'` and `bindings.artifacts === {}`.
- `Approve refuses after promotion moved an accepted existing file, then one fresh acceptance clears it` — existing file accepted, then `rm`ed locally and written under `.spec/shared/deliverables/design/tokens/` (promotion moved it); `runPrompt('A')` → refusal naming the phase and path, gate stays `awaiting_user`; `recordAnswer` on the re-recorded (`{}`-bound) problem; `runPrompt('A')` → `Checkpoint approved`. Red now (bindings-less recording keeps the stale acceptance live today, so the first Approve wrongly passes).

Proof command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts --test-name-pattern 'excused completion|promotion moved an accepted existing file'`.

### Criterion 5 (promotion failure stays in charge)

- `an excused completion still blocks when shared promotion fails for the tree` — missing `tokens.yaml` + foreign `promotion.yaml` at the shared root; accept; recheck → exit 1 naming `shared-promotion-failed`, phase `promote`, local files untouched. Red now (blocked before promotion runs).

Proof command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'blocks when shared promotion fails'`.

### Criterion 6 (missing required artifact + only leftover problems accepted)

Proof: the existing `recheck keeps blocking when a required artifact is missing` test in `promotion-recheck.test.ts` — asserts exit 1, output names `tokens.yaml`, phase `promote`.
Proof command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'required artifact is missing'` — expected green at planning (guard case; a red here would mean the leaf's diff broke it, judged under the red-check rule).

### Full touched-file run

`bun test --timeout=30000 --isolate ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts ./.claude/hooks/tests/deliverable-verification.test.ts` — every existing case must stay green; a red existing case is judged under the known-red rule.

## Condition checks (done-criterion conditions vs decisions)

- Condition `every` (D1): TE2 (excuse on `problems.some(accepted)` ignoring `fresh`) → red cases: unaccepted-second-problem, new-path, unrun-check, re-entered-entry. Shown red before the test commit; discarded.
- Condition `fresh` binding (D1): same TE2 run — the re-entered case fails only because `readResidueFreshness()` was dropped (all problems are accepted there, so `some`/`every` are indistinguishable for it).
- Condition `bindings` (D5/D6): TE1 (excuse on `every` accepted-current with `fresh`, but `recordDeliverableOutcome` writes no bindings) → red cases: bytes-changed, deleted-file, missing-now-existing. Shown red; discarded.
- Condition "at least one" (D1, predicate `length > 0`): zero-recorded-problems is part of the predicate per the design's standing-design interpretation (`runDeliverableVerification` pairs every failed check with a `failed` or `unknown` row, D A2) — no case; the predicate form itself is reviewed.
- Condition "acceptance no longer covers changed/deleted/new bytes at the same path" (brief observable outcome): covered by the three binding cases under TE1.
- Condition "binding computed in one place for completion and Approve" (D5/D7): covered by criterion 4 tests — `seedFailure` and the live `deliverableRefusal` call record the same object, asserted via `bindings.attempt`/`artifacts` fields.
- Condition "excuse never overrides promotion" (D3): criterion 5 test, red now.
- Condition "no promoted-path remap" (D7): criterion 4 second test — Approve refuses exactly when the local file is gone.

## Docs checklist

- `.claude/hooks/AREA.md` — no line affected: the file documents non-obvious invariants, and the acceptance mechanism changed no structure it names.
- `.claude/workflow/orchestrator/residue-triage.md` — already states the printed recheck runs the close (skipped checks, shared promotion, step commit); the leaf extends which residue that path closes, the sentence stays true.
- `.claude/docs/phase-lifecycle.md` / `.claude/docs/validation.md` — "progression is blocked if those checks fail" predates the acceptance mechanism and describes the unaccepted path; no claim this leaf changes.
- No agent docs affected.

## Notes

- Design wins over brief on any divergence: none found; the fork correction (bindings always; artifacts only when a regular file was read) is the locked shape.
- Held disagreement preserved (design): `openDeclaredOutputWindow` can re-admit an identical handoff with a new `opened_at`; `bindings.attempt` cannot tell the two admissions apart, so an answer on the first admission excuses the second over unchanged bytes. Recorded limitation, unanswered; criterion 3 locks the kept-answer behavior as designed.
- Every deliverable acceptance recorded before this leaf voids once (D8) — intentional, fail-loud.
- Env: `env_names: []`, `akrogon status` shows no `Missing:` lines; no credentials, grants, produces, paid or live operations. Grant-count lines: none needed.
- Not a slow-run leaf; no restart boundaries needed.

## Implementation notes

2026-11-20, A at check.fix (B's F1 handoff):

- N3 (plan correction, D7): B proved `deliverableRefusal` treating a promoted sibling as missing: the excused checkpoint completion promotes the whole local root, and Approve's scan then resolves the local paths it recorded against and reports the healthy file as failed. Corrected rule: `deliverableRefusal` derives `promotion` the same way `evaluateVerificationDisposition` does — `isSharedOutput` from `resolveEffectiveOwnership(handoff)`, `deliverable_dir` from `handoff.outputs`, roots from `validatedPromotionRoots` — and passes it to `runDeliverableVerification`, so obligations under a promoted local root resolve at the shared root. The locked design's intent holds: `residue-triage.ts` stays untouched (no promoted-path remap there), a not-yet-promoted root gets `promotion === undefined` and the scan stays local, and criterion 4's outcomes are preserved — a still-missing accepted file binds `{}` at the shared root too and approves with no second answer, while a promoted *failing* file binds `{shared path: sha}`, which differs from the accepted `{local path: sha}` and voids the answer, so Approve still refuses until one fresh acceptance. Executable check for the corrected rule: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'checkpoint Approve'` — the new case runs the real UserPromptSubmit hook on a checkpoint fixture whose completion promoted a valid sibling and a failing file, asserting the refusal names only the failing path and one fresh acceptance clears it.
- N1 (proof-command correction, criterion 3): the planned command `--test-name-pattern 'unchanged bytes closes without a second acceptance|placeholder failure under an output root'` matches no committed test — the same-handoff recheck was folded into `the printed recheck closes a step whose deliverable-verification problems are all accepted` (one test proves several criteria), which asserts exactly one recorded acceptance before the same-handoff close and the close's exit-0 advance, and was shown red under the c1-c3-c5-red run and TE1. Corrected command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'deliverable-verification problems are all accepted|placeholder failure under an output root'`. Guard evidence: the same tests and cases run (the folded case plus the placeholder test — none dropped); a deliberate break still fails (both were red pre-implementation, c1-c3-c5-red log; the folded case also red under TE1's missing bindings, te1 log). Old command recorded here; recorded in implementation/report.md beside criterion 3.
- N2: no implementation-only constraint missing from plan.md; no model-choice criterion to read.

2026-11-20, B at check.repair: F2 adds a printed-recheck case under the existing criterion 2 filter for a previously missing regular file whose scan is unreadable, as required by brief criterion 2 and the design's requirement to bind the bytes the scan actually read.

2026-11-20, B at check.repair: F1 adds the output-directory-relative form to the existing `checkpoint Approve` proof, covering both criterion 4 outcomes and the design's requirement to bind the regular file read under an output or promoted root.

## Verification record

Setup: `bun install --frozen-lockfile --backend=copyfile` run (worktree lacked `node_modules`; `js-yaml` resolution failed before it). No credentials: `env_names: []`.

Red runs (each planned new test shown failing for the missing behavior):

- `check c1-c3-c5-red: 1` — log `implementation/check-c1-c3-c5-red-1795207459442-209311.log`. Five new cases, all red on the missing feature: 'the printed recheck closes a step whose deliverable-verification problems are all accepted' red on `bindings.attempt` undefined (excuse absent); 'a final-step excused completion' and 'a checkpoint excused completion' red — printed recheck still exits 1 `VERIFICATION_FAILED`; 'a placeholder failure under an output root' red on `bindings.artifacts` `{}`; 'an excused completion still blocks when shared promotion fails' red — block still names `VERIFICATION_FAILED`, never reaches `shared-promotion-failed`.
- `check c2-red: 0` — log `implementation/check-c2-red-1795207465186-211446.log`. All seven criterion-2 cases green on today's product (no excuse exists to violate the conditions) — expected baseline; their condition violations are shown red under the temp edits below.
- `check te1-excuse-no-bindings: 1` — log `implementation/check-te1-excuse-no-bindings-1795207520106-260832.log`. Temp edit: `evaluateVerificationDisposition` excuses via `every`-accepted-current but `recordDeliverableOutcome` writes no bindings. Red: 'bytes changed and still fail', 'accepted existing file that was deleted', 'missing file that now exists' — each wrongly exited 0 and promoted. Discarded by `git checkout`.
- `check te2-excuse-some-nofresh: 1` — log `implementation/check-te2-excuse-some-nofresh-1795207524903-262227.log`. Temp edit: `some`-accepted without `readResidueFreshness()`. Red: 'stays unaccepted', 'failing path first recorded', 'unrun deliverable check', 'earlier phase entry' — each wrongly exited 0 and advanced. Discarded by `git checkout`.
- `check c4-red: 1` — log `implementation/check-c4-red-1795207527944-263916.log`. 'still-missing accepted file with no second answer' red on `bindings.attempt` undefined; 'refuses after promotion moved an accepted existing file' red — Approve printed 'Checkpoint approved' where refusal was required (bindings-less recording keeps the stale acceptance live).
- `check c6-baseline: 0` — log `implementation/check-c6-baseline-1795207542835-269801.log`. Guard case 'recheck keeps blocking when a required artifact is missing' green on today's product (baseline recorded; a red after the leaf's diff means the leaf broke it).
- `check existing-green: 0` — log `implementation/check-existing-green-1795207540418-265487.log`. All 76 existing tests in the three touched files pass with the test-only diffs applied (new tests filtered out): the `seedFailure`/`recordDeliverableOutcome` signature threading and `buildFixture` options changed no existing expectation.

Compile-out note: `bun run hooks:typecheck` is red on the branch until A lands `DeliverableOutcomeInput.handoff`/`handoffPath` — exactly the seven `TS2353 'handoff' does not exist in type 'DeliverableOutcomeInput'` errors at the updated test call sites. No other type errors. This is the planned interface anchoring, not a plan defect.

Test commit: planned tests + the two threading edits committed on the leaf branch before product code (`Test-Change:` trailers on the two touched existing files).
