# Worker report W2-U4: record-less verified clear in pretool-skill

## Result

All acceptance criteria hold. One commit on the detached HEAD carrying only the owned path.

Commit: be6852d57b932bd0350d7ddb94507a12016de602
Message: pretool-skill: clear matching effort failures on verified record-less inline rerun

## Changed files and reasons

- `.claude/hooks/pretool/pretool-skill.ts` — only owned path. Two edits:
  1. Added `clearMatchingEffortFailures` to the static import block from `../infrastructure/hook-state` (alphabetical, after `claimSlotDispatch`).
  2. In `reconcileOneInline`'s record-less branch (`dispatch === null || dispatch.claimed_at !== undefined`), inside the combined `verified || no-model-request` arm, a `record.status === 'verified'` guard calls `clearMatchingEffortFailures(dispatchId, taken.skill, phase, path)` before `completeDispatch(null, …)`:
     - `phase` = `typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode'` (same expression the mismatch arm uses; the existing `handoff` parse at that site was reused unchanged, no move needed).
     - `path` = `taken.ctx.argsPath !== '' ? taken.ctx.argsPath : null` (matches `meta.handoff_path` computed above it).
  - `no-model-request` reaches `completeDispatch` with no clear, as locked.
  - Dispatch-bound branch, mismatch arm, `openPendingInlineCompletion` writers, and `posttool-skill.ts` untouched. No test files edited.

## Tests run

All from worktree root, output kept via `akrogon run-check`:

1. `akrogon run-check --name u4-install -- bun install --frozen-lockfile --backend=copyfile`
   → `check u4-install: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/effort-failure-reruns/effort-rerun-identity/implementation/check-u4-install-1792574471447-3504990.log`
2. `akrogon run-check --name u4-typecheck -- bun run hooks:typecheck`
   → `check u4-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/effort-failure-reruns/effort-rerun-identity/implementation/check-u4-typecheck-1792574475708-3505422.log`
3. `akrogon run-check --name u4-targeted -- bun test ./.claude/hooks/tests/pretool-skill.test.ts -t 'record-less inline rerun'`
   → 1 pass, 45 filtered out, 0 fail.
   `check u4-targeted: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/effort-failure-reruns/effort-rerun-identity/implementation/check-u4-targeted-1792574478327-3505856.log`
4. `akrogon run-check --name u4-fullfile -- bun test ./.claude/hooks/tests/pretool-skill.test.ts`
   → 46 pass, 0 fail, 258 expect() calls.
   `check u4-fullfile: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/effort-failure-reruns/effort-rerun-identity/implementation/check-u4-fullfile-1792574483680-3506163.log`

The previously red locked test "a verified record-less inline rerun of a positional skill clears its open effort failure" now passes.

## Preconditions verified

- Shared pair landed at HEAD: `infrastructure/hook-state-tracking.ts` exports `clearMatchingEffortFailures(dispatchId, skill, phase, handoffPath: string | null): void` and `effortFailureRerunMatch`; `infrastructure/hook-state.ts` re-exports it. Signature matches the brief exactly.
- `parseHandoffFile` already imported; `handoff` already declared above the status split.

## Known limitations

None known.

## Unverified criteria

None. Criteria 1–3 all verified: the clear runs verified-only inside the record-less arm with the named identity; the import is static from `../infrastructure/hook-state`; typecheck, targeted test, and full file all exit 0.
