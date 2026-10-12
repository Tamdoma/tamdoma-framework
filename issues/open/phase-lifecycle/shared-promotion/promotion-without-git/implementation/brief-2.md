# Unit 2: completer ordering, outcome stamp, recheck notice

Worktree: /home/ivan/.akrogon/worktrees/framework/promotion-without-git-u2
AKROGON_BASE: 1b8d3a4373f3a6b898d1634b330a83ac5465a056

## 1. Goal

Wire the completer to the new promotion contract (plan D7 second half, D10,
D11): `evaluateVerificationDisposition` probes the validated promotion
record and passes it to the verifier; the `shared-promotion-failed` notice
names the recheck command; `completeDispatch` gains `ctx.recheck` with claim
bypass, effort-evidence skip and lease-scoped bypass; the dispatch record
gains a `completion_outcome` stamp so a later recheck can tell passed from
blocked.

Unit 1's interfaces already landed on your base (use them):
`validatedPromotionRoots(deliverablePath)` in
`.claude/hooks/infrastructure/shared-promotion.ts`, `collectObligations`
and the optional `promotion` param in
`.claude/hooks/infrastructure/deliverable-verification.ts`.

## 2. Numbered acceptance criteria

1. In `evaluateVerificationDisposition`, for shared-ownership outputs the
   shared-roots probe `validatedPromotionRoots(deliverablePath)` runs before
   `runDeliverableVerification`, and its non-null result is passed as the
   `promotion` argument. (The primary deliverable path is the handoff's
   `outputs.deliverable_dir` — reuse `getPrimaryDeliverablePath` semantics
   already in shared-promotion, or inline the same lookup.)
2. The `shared-promotion-failed` emit in `posttool-core.ts` (the one taking
   `promotionResult.error`) appends the recovery line to its message:
   `Recheck: bun .claude/hooks/scripts/recheck-completion.ts --step <phase>`
   where `<phase>` is `handoff.phase` when present, else the skill name.
3. `SkillDispatch` gains optional field `completion_outcome?: 'passed' |
   'blocked'` (hook-state-core.ts interface). `finalizeDispatchRecord`
   writes it: `'passed'` when the completion reached a non-blocked
   verification disposition, `'blocked'` otherwise (verification failed,
   promotion blocked, killed run, skipped gates). To see the disposition,
   `processVerifiedSkillCompletion`/`processDirectSkillCompletion` return
   `{ verification, disposition }` (adjust the two call sites).
4. `CompleteDispatchContext` gains `recheck?: boolean`. When true:
   `claimDispatch` is skipped (the record's `claimed_at` stands), and
   `recordEffortEvidence` returns a benign `{ status: 'verified', ... }`
   shaped value or is skipped such that `effortEligible` is true and no new
   evidence record is appended; `leaseScope` passed to
   `processVerifiedSkillCompletion` is built with `leaseScoped: false` so a
   CLI recheck holding the lease lock but owning no session lease still
   reaches `withProgression` — mirror how `advance-phase.ts` calls
   `withProgression` directly.

Planned tests (already committed, do not edit):
`bun test ./.claude/hooks/tests/promotion-recheck.test.ts` — the test
`promotion failure notice names the recheck command for the step` and
`shared root with a record naming another local root refuses with paths
and changes nothing` must pass. All `shared-promotion.test.ts`,
`subagent-stop-completion.test.ts`, `posttool-progression.test.ts`,
`dispatch-outcome.test.ts`, `deliverable-notice.test.ts` stay green.
Remaining `Module not found … recheck-completion.ts` reds belong to unit 3.

## 3. Read-first list

- `.claude/hooks/posttool/posttool-core.ts` (`evaluateVerificationDisposition`)
- `.claude/hooks/posttool/skill-completion.ts` (`completeDispatch`,
  `processVerifiedSkillCompletion`, `finalizeDispatchRecord`)
- `.claude/hooks/infrastructure/hook-state-core.ts` (`SkillDispatch`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`finalizeDispatch`,
  `claimDispatch`)
- `.claude/hooks/infrastructure/session-lease.ts` (`withLeaseOwner`,
  `isLeaseScoped`, `ProgressionLeaseScope` usage)
- `.claude/hooks/infrastructure/shared-promotion.ts` (`validatedPromotionRoots`)
- `.claude/workflow/scripts/advance-phase.ts` (progression under
  `withLeaseLock`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns (edit only these):
- `.claude/hooks/posttool/posttool-core.ts`
- `.claude/hooks/posttool/skill-completion.ts`
- `.claude/hooks/infrastructure/hook-state-core.ts` (interface field only)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`finalizeDispatch`
  signature: add an optional `outcome?: 'passed' | 'blocked'` parameter that
  stamps `dispatch.completion_outcome`)

Interfaces you produce (unit 3 consumes):
- `CompleteDispatchContext.recheck?: boolean` — set by the recheck script;
  skips claim, skips effort-evidence append, sets `leaseScoped: false` in
  the `ProgressionLeaseScope`.
- `SkillDispatch.completion_outcome?: 'passed' | 'blocked'`.
- The notice text exactly contains
  `recheck-completion.ts --step <phase>`.

Implementation notes:
- `evaluateVerificationDisposition` has `params.handoffPath` and
  `params.logPath`; pass `logPath` through to
  `promoteSharedDeliverableForHandoff(handoffPath, logPath)` (unit 1 added
  the second parameter).
- The probe must run before `runDeliverableVerification` so the verifier's
  `promotion` argument is ready; derive the deliverable path from the
  handoff's `outputs.deliverable_dir` the same way
  `promoteSharedDeliverableForHandoff` does.
- Keep every existing early-return and emit ordering; the disposition
  return shape change is internal to `skill-completion.ts` call sites.
- `processBlueprintProgression` keeps its current signature; the
  `leaseScoped: false` branch lives where `leaseScope` is constructed
  (`completeDispatch`), not in posttool-core.

## 5. Do-not, reasons and exceptions

- Do not edit `shared-promotion.ts` or `deliverable-verification.ts` —
  unit 1's interfaces are frozen; a gap is a mismatch.
- Do not edit `.claude/hooks/scripts/` — the recheck script is unit 3.
- Do not edit any test file — a red planned test after your code is a
  mismatch.
- Do not change `claimed_at`/`opened_at` semantics or bind/re-admission
  rules — the recheck replays the existing record, never re-admits.
- Do not change step-commit selection or `step-commit.ts` — sibling leaf
  step-commit-baseline owns it (cross-leaf note in the design).
- Reasons restated: worker ownership is partitioned; claim semantics are
  the record the recheck relies on; commit selection belongs to a sibling
  leaf. Exception: return a mismatch with evidence and the smallest brief
  correction.

## 6. Ordered steps

1. `hook-state-core.ts`: add `completion_outcome` to `SkillDispatch`.
2. `hook-state-tracking.ts`: `finalizeDispatch(windowKey, notice?, now?,
   outcome?)` stamps the field.
3. `skill-completion.ts`: `ctx.recheck` handling (claim skip, evidence
   skip, `leaseScoped: false`), disposition return values, outcome stamp
   at `finalizeDispatchRecord`.
4. `posttool-core.ts`: probe + `promotion` arg + enriched
   `shared-promotion-failed` message.
5. Run `bun test` on `subagent-stop-completion`, `posttool-progression`,
   `dispatch-outcome`, `deliverable-notice`, `shared-promotion`,
   `promotion-recheck` — named cases green, only recheck-script reds left.

Advisory size: 4 files, under ~30 turns.

## 7. Commands

Changed-tests command (run at least once before returning):
`AKROGON_BASE=1b8d3a4373f3a6b898d1634b330a83ac5465a056 bun run test:changed`

Plus targeted `bun test` runs in step 5. Run
`bun install --frozen-lockfile --backend=copyfile` first in your worktree.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
