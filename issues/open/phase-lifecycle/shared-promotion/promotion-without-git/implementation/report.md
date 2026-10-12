# Implementation report — promotion-without-git

## Files changed

- `.claude/hooks/infrastructure/shared-promotion.ts` — promotion is a pure filesystem operation (`promotion.yaml` written into the local root, one `renameSync`, marker recreated at the local root); `git add`/`git mv`/`isGitTracked`/`runGit` deleted. Shared root with a valid record + origin match + all required artifacts = `alreadyPromoted` with marker repair; foreign record or missing artifact refuses with paths; bare folder is never proof. New `validatedPromotionRoots(deliverablePath)` export.
- `.claude/hooks/infrastructure/deliverable-verification.ts` — `collectObligations` exported as the single required-artifacts rule; `runDeliverableVerification` takes an optional `promotion` roots pair that remaps local-root obligations to the shared root.
- `.claude/hooks/posttool/posttool-core.ts` — shared outputs probe `validatedPromotionRoots` before verification and pass the roots in; the `shared-promotion-failed` notice names `bun .claude/hooks/scripts/recheck-completion.ts --step <name>`; a dedicated `shared-promotion-recheck` emit carries the command past the 260-char line cap.
- `.claude/hooks/posttool/skill-completion.ts` — `ctx.recheck` completes an already-claimed record under `withLeaseLock` with no new effort evidence and `leaseScoped: false`; the strict claim gate still applies to every other caller; verified/direct completion return disposition so `finalizeDispatch` stamps `completion_outcome: 'passed' | 'blocked'` (only `passed` on non-blocked disposition).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch.completion_outcome` field.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `finalizeDispatch` outcome parameter.
- `.claude/hooks/scripts/recheck-completion.ts` (new) — `--step <name>` recheck; eligibility refusals for unknown step, already-passed, still-running fresh claim, and completed old-writer records whose phase moved; replay through `completeDispatch(recheck: true)`; exit 0 on phase advance (direct-mode: outcome stamp), 1 refusal/still-blocked, 2 usage.
- `.claude/hooks/tests/promotion-recheck.test.ts` (new, 13 cases), `.claude/hooks/tests/shared-promotion.test.ts` (consumers-preserved repair case).
- `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/orchestrator/invoke-contract.md` — one line each on filesystem promotion and the recheck command.

## Decisions upheld

D1–D12 all applied: no `git add`, no `git mv`; record-before-rename; verify-before-promotion kept with the validated-record remap; single obligations rule; `gitignore`, consumers, and manual advance untouched.

## Test-Change commits

- `e4614a239` — recheck fixture seeds hook state at the workspace-scoped path and a session lease; no expectation changed.
- `32c4cb0d1` — two posttool-path tests drop a wrongly-seeded `claimed_at` (a claimed record is refused by the claim gate, so the completer must run the first completion on an unclaimed record).
- `90c3216ad` — the advance-and-prune test asserts no newly admitted record instead of a preserved claim on the pruned departed-phase record.

## Verification evidence

- `bun test ./.claude/hooks/tests/promotion-recheck.test.ts` — 13 pass, 0 fail.
- `bun test ./.claude/hooks/tests/shared-promotion.test.ts` — 14 pass.
- `akrogon run-check --name parity` — 0; `--name contracts` — 0; `--name test_changed` — 0; `--name selftest` — 0 (all 3,700+ hooks tests green, zero fails); `--name cheap` — 0.
- `bun run hooks:typecheck` — clean.

## Acceptance proof (check.fix, review-B F4)

All proof runs are on head `db34a05bb` unless named; base is `c4d58d025`.

- **Criterion 1 fail-before/pass-after.** `proof-A-c1-base-red.log`: the criterion-1 test runs against a detached base worktree (product code absent) and fails — the hook output carries the issue #217 signature `[WARN][shared-promotion-failed] ... paths are ignored by one of your .gitignore files`, phase stays `promote`. `proof-A-c1-green.log`: same test on head, 1 pass / 0 fail.
- **Criterion 2 deliberate break.** `proof-A-c2-break.log`: the `blocked`-stamp eligibility flipped to refuse turns the real completion-blocked-to-recheck sequence red (1 fail); reverted.
- **Criterion 3 deliberate break.** `proof-A-c3-break.log`: removing the `shared-promotion-conflict` diagnostic turns the moved-destination-without-record case red (1 fail); reverted.
- **Criterion 4 deliberate break.** `proof-A-c4-break.log`: rewriting `promotion.yaml` on the `alreadyPromoted` repair path turns `recheck over a completed promotion keeps consumers entries unchanged` red — the shared record's consumers are overwritten (1 fail); reverted. (An earlier break of the pre-rename write-guard proved only the F1 path; the recheck's `alreadyPromoted` path never calls `writePromotionMetadata`, so the record byte-preservation break must target the repair path itself.)
- **Criterion 5 deliberate break.** `proof-A-c5-break.log`: making completed records without a `completion_outcome` stamp ineligible turns `step blocked by the old staging failure completes on recheck` red — the legacy #217 record shape is refused (exit 1), phase stays `promote` (1 fail); reverted.
- **Criterion 6 deliberate break.** `proof-A-c6-break.log`: dropping the passed-stamp refusal turns `recheck refuses a step whose completion already passed` red (1 fail); reverted. `proof-A-c6-notice-break.log`: blanking the recheck command text turns `promotion failure notice names the recheck command for the step` red (1 fail); reverted — this covers criterion 6's notice rule.
- **Criterion 2 real sequence.** New case `a completion blocked at promotion finishes through recheck once the shared root clears` runs the real posttool completion into a `shared-promotion-failed` block (occupied shared root), then the real `recheck-completion.ts` completes the same record and advances the phase — commit `db34a05bb`.
- **Final green.** `proof-A-all-green.log`: 26 pass / 0 fail across both leaf test files on head. `proof-A-selftest.log`: `bun run hooks:selftest` 3714 pass / 0 fail on head. Typecheck clean.

## Remaining risks

- Direct-mode rechecks have no phase to compare; success is judged by the stamped outcome, and the old-writer "phase never left" clause is a no-op for them.
- When several claimed records match a step, the most recently claimed one is used.
- Concurrent `bun test` (no `--isolate`) across some suites shows a pre-existing workspace-cache flake; `--isolate` (selftest mode) is green.
