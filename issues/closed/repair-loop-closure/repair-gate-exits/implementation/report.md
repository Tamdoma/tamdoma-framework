# Implementation report: repair-gate-exits

Seat A, implement, 2026-11-21. Repo framework, worktree `/home/ivan/.akrogon/worktrees/framework/repair-gate-exits`.

## Base and head

- Base (`AKROGON_BASE` / `origin/main`): `23bfdb55d0569c0aedfd91cd9bdd1b4113a0dfc7`
- Committed head: `421b55b97f58ebb2041cdce1badc45145f3964a1`
- Refreshes: fetch before the wave and before verify; `origin/main` still `23bfdb55d0`, rebase no-op, branch never moved.

## Wave

One wave, two delegated units (plan wave 1; the plan's U3 was already committed at planning as `58ba30dd6`, its test is proof machinery, so only U1 and U2 delegated).

- **U1** (`brief-1.md`, worker sa-1): `parallel.md` exits paragraph + mixed-kind sentence. Returned commit `0fa2c165`, cherry-picked as `591d113f80`. Worktree removed.
- **U2** (`brief-2.md`, worker sa-2): `checkGateRule` refusal suffix. Returned commit `877dee2c`, cherry-picked as `421b55b97f`. Worktree removed.

## Changed files and reasons

- `.claude/workflow/orchestrator/parallel.md` — `### Repair Lane`: mixed-kind sentence appended to step 4 (producerless rows join the `dev-assemble-batch` group; parent derives the filtered envelope without the contested unit's `rendered_review` entries, dispatches, rebuilds, reruns, dispatches `rendered_review` only if still reported) and the `Exits by cause.` paragraph (never accepted at close; per-cause exits) added before the direct-lane paragraph.
- `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule`: both `lists N repair unit(s)` refusal returns append `; exits by cause: Repair Lane, .claude/workflow/orchestrator/parallel.md`. No behavior change.
- `.claude/hooks/tests/failure-path-close.test.ts`, `.claude/hooks/tests/batch-lane-fixtures.test.ts` — criterion tests, committed at planning (`58ba30dd6`); unchanged in this pass.
- `implementation/brief-1.md`, `brief-2.md` — delegated sub-briefs (artifacts, not on the branch).

## Proof results

- Criterion 3 — `bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts`: red on the test commit (fails only on the pointer, `check plan-t3-refusal: 1`, planning log); green on head `421b55b97f` inside the combined run `check impl-criteria: 0` (52 pass / 0 fail across both files), worker's own run `check gate-exits-refusal: 0`.
- Criterion 2 — `bun test --timeout=30000 ./.claude/hooks/tests/batch-lane-fixtures.test.ts`: green on head inside `check impl-criteria: 0`; staging exits 0 and keeps the producerless `failing_checks` row.
- Criterion 1 — doc paragraph; proof is the reviewing seat's diff read against `forks/gate-exits.md` and `forks/lock-corrections.md` (model-choice reading recorded in plan.md D6). All pointer targets verified to exist: `finished-site-review.md` Step 4, Selected-page rewrite steps 1–5, objective-only `apply-change` Domain Notes, sanctions Step 3.
- `akrogon verify` on committed head `421b55b97f`: `verify leaf 421b55b97f58: green` (full `checks` suite on a fresh checkout). One foreground run, wall time unmeasured.

## Commands run

- `bun install --frozen-lockfile --backend=copyfile` (worktree setup).
- `bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts` — planning red (see plan.md T3 record).
- `bun test --timeout=30000 ./.claude/hooks/tests/batch-lane-fixtures.test.ts` — planning green; temporary producerless-drop break failed the kept-row assertion and was reverted (plan.md).
- `bun test --timeout=30000` on both files post-landing — `check impl-criteria: 0 .../check-impl-criteria-1795223521527-2189151.log`.
- `akrogon verify` — green, receipt above.

## Grant count lines

None. No grants, no paid or live launches in this leaf.

## Worker returns (folded in)

- U1: doc diff only, `capture-parallel-md-diff` kept by the worker; no tests (none prescribed). Ponytail note: brief's `ponytail.md` entry refers to the skill-folder file; workers couldn't resolve it — brief wording artifact, no impact.
- U2: both returns carry the suffix; 31/31 green; no deviations.

## Known limitations

- Prose adequacy of the exits paragraph is unproven mechanically — its proof is the reviewing seat's diff read (locked in criterion 1).
- The retired-scope sibling refusal carries the same suffix by construction (one string shared), not separately asserted.

## Unverified criteria

None beyond criterion 1's review-read proof.

## check.fix, 2026-11-21

B's review (`review-B.md`): F1 (dead upstream-lane path in `parallel.md`) repaired by B at `3872c72f` (rebased `58ed670c80`); F2 handed to A — criterion-3 case asserted the pointer only by substring.

- **F2 repair** (A, test-expectation correction under the one-correction exception): `failure-path-close.test.ts` case now asserts `outcome.message.endsWith('lists 1 repair unit(s); exits by cause: Repair Lane, .claude/workflow/orchestrator/parallel.md')` plus kept `did not accept`/`refused`. Red evidence: a trailing-text break and a pointer-before-count break each turned the case red; kept run `check fix-f2-break: 1 .../check-fix-f2-break-1795223911657-2440132.log`. Commit `85b843ee3` (rebased `3f3fea9b35`), `Test-Change:` trailer citing criterion 3 and F2.
- **Refresh**: `origin/main` moved `23bfdb55d0` → `ea587806d7`; clean rebase. Prior reviewed base/head: `23bfdb55d0`/`421b55b97f`. Handed-off base/head: `ea587806d7`/`3f3fea9b35`.
- **Rerun proofs**: `bun test --timeout=30000` on both touched test files on `3f3fea9b35`: 52 pass / 0 fail — `check fix-f2-criteria: 0 .../check-fix-f2-criteria-1795223928236-2450161.log`. Criterion 2's inputs unchanged; criterion 3 proven on the strengthened assertion; criterion 1 unchanged (B's F1 already verified `check repair-b-upstream-step: 0`).
- `akrogon verify` on committed head `3f3fea9b35`: `verify leaf 3f3fea9b35ea: green`. One foreground run, wall time unmeasured.

Grant count lines: none this pass either.
