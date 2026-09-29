# Review A — step-commits (check.review)

Base: `ead88a1771f93144035299920451266ebdd3d63d`
Reviewed head: `737ecaa7b` (branch `step-commits`, clean tree)

## Verification evidence

- `bun run hooks:parity` — 17 pass, 0 fail (rerun on lane)
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only, rerun on lane)
- `bun test --isolate ./.claude/hooks/tests/step-commit.test.ts` — 13 pass, 0 fail (rerun on lane)
- `checksums.json` recomputed by hand: 242 entries, 0 missing paths, 0 hash mismatches; `step-commit.ts` + test added, 6 deleted entries removed
- `.claude/workflow/AREA.md` (edited in diff): all 11 named paths exist; the dropped `hooks:git-drain` line matches the deleted package.json script
- Residual grep for `git-signals|git-executor|git-messages|drainQueue|git_queue|git_state|co_author|commit_on_|merge_on_|hooks:git-drain` across `.claude/`, `package.json`: live code clean; hits only in test source-shape pins and `issues/` history docs
- `.claude/settings.json` never registered `posttool-git-executor` (diff + base both clean)
- `batch-lane.ts` confirmed: `create`/`repair` already write repo-relative `path` + `output_path` into `work.items` (`:261-265`, `:342-344`), matching `resolveStepOutputs` priority order
- Call-site audit: `completeDispatch` reaches `processVerifiedSkillCompletion` only inside the verified branch (`skill-completion.ts:147-158`), after killed/residue/HALT/failed/gate/effort-guard skips — matches D6's gate list at entry
- Checkpoint `commitIndex = liveGate.phaseIndex + 1` is 1-based-correct (gate validated against `phaseResolution.phases[phaseIndex]` at `:219-228`); `advance-phase` keys and captures match D5/D6

## Findings

### F1 (Fix): commit fires on `blocked` verification disposition — unverified work lands as "done"

`processDirectSkillCompletion` (skill-completion.ts:368-377) commits **before** `evaluateVerificationDisposition` runs, and `processVerifiedSkillCompletion` (:410-414) commits without reading `verificationResult.disposition`. `processProgression` then refuses to act on `'blocked'` (posttool-core.ts:495-497) — so a step whose work was NOT verified still gets a `<step> done` commit.

Concrete repro: a blueprint dispatch whose handoff resolves a matched agent phase, where `runDeliverableVerification` fails on a log-write check or shared-output promotion fails (`deliverable-verification.ts`, posttool-core.ts:200-222). Disposition = `blocked`, progression skipped, but `commitStepOutputs` already committed every declared path under `… done (i/total)`. Direct-mode handoff skills hit the same hole (commit precedes evaluation entirely). A blueprint-mismatch block (posttool-core.ts:157-160) that coincidentally matches a phase name commits under the wrong blueprint's subject.

Violates D6 "No commit unless verified" and AC8 "Failed/killed worker gets no `done` commit" — a blocked completion is the post-admission failure class and previously emitted no signal (emitters sat behind the progression gate). Regression vs base, where `blocked` never reached `emitBlueprintGitSignals`/`emitDirectGitSignals`.

Repair: evaluate disposition first in the direct path; commit only when `verificationResult.disposition !== 'blocked'` in both paths.

### F2 (Fix): stale doc — `blueprint-call.md:44` names the deleted mechanism

`.claude/workflow/orchestrator/blueprint-call.md:44` instructs the orchestrator to wait for "A callee final-phase git signal" before restoring the caller. `git-signals.ts` and all emitters are deleted; the claim describes a mechanism that no longer exists. Plan checklist 14 declares no other doc is affected — this page was missed. The live replacement is the synchronous commit at callee completion/advance.

## Nits

- N1: `git add` before `git commit --only` (step-commit.ts) is redundant — `--only` commits working-tree content of the pathspec — and on a commit failure leaves files staged, contaminating the operator's index. Dropping the stage step also halves the lock-retry surface.
- N2: `tryMarkStepCommitted` runs before the declared-outputs empty check, so a zero-output call permanently consumes the commitKey. Harmless for current call sites (one key per completion event) but removes a legitimate commit if a later same-key call ever declares outputs; the plan intends key consumption to mean "committed".
- N3: `step_commits` grows unboundedly in `.hook-state.json` with an `includes` O(n) scan per mark. Fine at current cadence; note if a cap or rotation ever becomes needed.
- N4: blueprint-mode dispatch key is `dispatch:<window_key>:<opened_at>` per D6, but null-dispatch completions mint `inline:<argsPath>:<opened_at|none>` — undocumented third key form; a second legitimate completion of the same argsPath with `opened_at` null would be suppressed. Rare in practice (deferred completions carry `opened_at`; reconcile paths are one-shot).

## Verdict

`fix` — F1 commits unverified/blocked work under a "done" subject (D6, AC8); F2 leaves a stale mechanism instruction in a read-on-demand orchestrator doc (checklist 14).

## Re-check after check.fix (round 1)

Re-checked head: `2f58ed482` (repair diff `737ecaa7b..2f58ed482`).

- F1 resolved: both completion paths now commit only when `verificationResult.disposition !== 'blocked'`; direct mode evaluates before committing; `blueprintCommitPosition` stays inside the fail-open boundary (skill-completion.ts:368-388, :413-420).
- F2 resolved: `blueprint-call.md:44` now describes the synchronous step commit.
- New evidence: `step-commit-disposition.test.ts` (4 tests) drives real `completeDispatch` on a real temp repo — blocked direct, blocked blueprint mismatch, plus passing controls; `step-commit.test.ts` gains a literal-pathspec case. 18/18 pass; `dispatch-outcome`, `posttool-progression`, `subagent-stop-completion`, `hook-runtime-overhead`, `hook-state` 112/112 pass; `hooks:parity` 17 pass; `contracts:verify` ok; checksums re-verified (0 missing, 0 mismatches, new test indexed).
- Repair extras (`:(literal)` pathspecs, frozen `UNCOMMITTED`): correct, no new defects.
- Nits N1-N4 stand unaddressed; non-blocking.

Verdict: `ready`.

## Merge record (slot A)

- Rebase target: `origin/main` `174c0480b` (upstream landed `manual-gate-entry` and others since old base `ead88a177`)
- Prior reviewed head: `2f58ed482`
- Resolved head: `3b8e6de57`
- Conflicts: `advance-phase.ts` (manual-gate arming vs commit-output capture — both kept, capture first then `armManualCheckpointGate`); `checksums.json` x2 (regenerated via `generate-checksums.ts`, 244 entries verified)
- `git range-diff ead88a177..2f58ed482 174c0480b..3b8e6de57`: commits 2 and 6 modified (conflict resolutions), rest identical
- Checks on resolved head: `bun run hooks:parity` 17 pass; `bun run contracts:verify` ok (pre-existing warnings only); `bun run hooks:selftest` 1850 pass, 0 fail, 122 files
- Push: `174c0480b..3b8e6de57 HEAD -> main` fast-forward, first attempt
