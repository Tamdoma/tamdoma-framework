# Review A: inline-dispatch-finish

Reviewed: base `7ec8aee5c6`, head `15120b284` (3 commits: tests → product → mini-blueprint coverage). Diff scope: 5 product files, 7 test files.

## Verification evidence

- `akrogon verify` on `15120b284`: green (fresh checkout, full cheap suite — 5000+ tests; reported by implement pass, re-confirmed by reading the branch state this pass).
- Targeted criterion runs observed this session: `bun test` on posttool-skill / lost-receipt-replay / phase-advance-decisions / hook-state / gate-runs-outside-hooks / declared-output-window / promotion-recheck → 295 pass, 0 fail, twice (pre-commit and post-rebase).
- Red-first evidence: `check-plan-red-inline` log shows all 11 new cases red on the pre-product tree; advance-phase cases red on unchanged code.

## Findings

### Fixes

**F1 — Doc surfaces describing posttool completion are stale for inline skills.**

Realistic source: the orchestrator/agent reads these docs to decide what happens after a Skill call; the leaf changed that behavior.

Three stale surfaces:

1. `.claude/workflow/orchestrator/invoke-contract.md:10` — "`posttool-skill` records the log, runs verification gates, and advances non-parallelizable phases" is stated unconditionally for handoff skills. For inline handoff skills (dev-build-emdash, dev-build-redirects, and any future `context`-less handoff skill), posttool now does none of that; the skill's own Return recheck does. A reader dispatching an inline skill waits for an auto-advance that never comes and has no doc naming the finish mechanism. Also `:127` — "the notice arrives … at the next Skill PreToolUse for a deferred inline completion" still implies inline completions produce notices; they produce none.
2. `.claude/hooks/posttool/posttool-skill.ts` header comment (lines 8–16) — "enforces universal log discipline … Set checkpoint_gate if phase has checkpoint: true … Detect HALT signal" now describes only the forked path; the file's own new code skips all of it for inline skills.
3. `.claude/hooks/scripts/recheck-completion.ts` header comment (~line 18) — "every other unclaimed record replays through the one fork route" is false: unclaimed inline records take the new completer route with no worker identity.

Consequence today: orchestrator docs misstate which component finishes an inline phase; a maintainer reading the recheck header believes unclaimed records always fork-replay and debugs the wrong route. Criterion/gap: the leaf's own `plan.md` "Docs: no agent or human doc affected" line is contradicted; A's doc-update rule covers stale docs the diff creates.

Suggested shape: scope invoke-contract's posttool sentence to forked dispatches and note the inline finish is the skill's own Return recheck; scope the posttool header; add the inline kind to the recheck header's kind enumeration.

### Nits

**N1 — Blueprint TTL fixture has `openedAt` before `phase_entered_at`.** In `lost-receipt-replay.test.ts` "inline replay past one hour … blueprint keeps the record and completes," the seed uses `openedAt: Date.now() - 3_600_001` while `inlineBpPhase('convert', 0)` writes `phase_entered_at: Date.now()`, so `openedAt < enteredAt` — a state real admissions can't produce (a dispatch can only open after its phase entered). Progression is refused on that check; the test only asserts completion passes, so it still proves the criterion's result (kept record completes). No promotion evidence beyond an unrealizable state.

**N2 — Comment count drift.** `posttool-skill.test.ts:20` comment says "nine inline skills" while the lists below hold ten (8 positional + 2 handoff). The brief's own "nine" predates `admin-mini-blueprint` landing; the test is right, the comment is stale.

## Verdict: fix

F1 alone. N1/N2 are informational and need no separate work.
