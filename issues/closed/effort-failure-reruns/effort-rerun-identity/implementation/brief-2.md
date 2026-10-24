# Worker brief W2-U1: at-least-one admission in verification-gate-failure

## 1. Goal

Implement plan decision D3 in `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`: a Skill spawn is admitted when it reruns at least one open pinned mismatch failure under the shared rerun identity; otherwise the spawn is blocked listing every open failure.

## 2. Numbered acceptance criteria

1. The effort-failure arm admits when `entries.some(...)` matches under the shared predicate `effortFailureRerunMatch`, imported from `../../hook-state`; the private `isEffortFailureRerun` function is deleted.
2. When no entry matches, the block still lists every open pinned mismatch failure (message and `failures` metadata unchanged in shape).
3. The header comment's effort-failure paragraph describes the at-least-one admission.
4. `bun test ./.claude/hooks/tests/effort-failures.test.ts` exits 0.

## 3. Read-first list

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — the whole change is here; `isEffortFailureRerun` at the file bottom is the function being replaced.
- `.claude/hooks/infrastructure/hook-state.ts` — the new facade exports `effortFailureRerunMatch` and `clearMatchingEffortFailures` (landed in the previous wave).
- `.claude/hooks/tests/effort-failures.test.ts` — the locked tests; several admission cases were red before this change and must pass after.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` only. Requires the shared pair already landed (W1-U1). No shared test resource.

Shared predicate (import from `../../hook-state`):

```ts
function effortFailureRerunMatch(
  failure: EffortFailure, skill: string, phase: string, handoffPath: string | null
): boolean
```

Call shape, mirroring today's phase derivation in `isEffortFailureRerun` (skill may be null — the predicate returns false for a null/non-string skill; keep a guard so `skill` is only passed when it is a string):

```ts
const phase = invocation.handoff?.phase;
const invocationPhase = typeof phase === 'string' ? phase : 'direct-mode';
effortFailureRerunMatch(failure, invocation.skillName, invocationPhase, invocation.handoffPath)
```

Rule change: `entries` unchanged (open mismatches on pinned skills). Admit when some entry matches → `return result` (no blocks). Otherwise `pushBlock` with today's message built from `entries` (all open failures listed). Delete `isEffortFailureRerun`; drop now-unused imports (`normalizeRepoRelative`, `EffortFailure` type, whichever the diff leaves unused). Update the header comment's effort-failure paragraph: admits a spawn rerunning at least one open pinned mismatch; unmatched spawns stay blocked listing every failure.

## 5. Do-not, reasons and exceptions

- Do not touch the verification-gate or checker-complaint arms. Reason: design exclusion — gate and checker admission is off route. Exception: none.
- Do not edit `skill-completion.ts`, `pretool-skill.ts`, reconcile or recheck. Reason: sibling units own them. Exception: none.
- Do not edit any test. Reason: tests are locked; a wrong or red planned test returns a mismatch. Exception: none.
- Do not weaken the block message's failure list. Reason: done-criterion 1 requires unmatched spawns to list every open failure. Exception: none.
- Restated: only the effort-failure arm, no test edits, no message weakening; conflicts return as a mismatch.

## 6. Ordered steps

1. Import the shared predicate; rewrite the admission arm to `some`; delete `isEffortFailureRerun` and unused imports; update the header comment.
2. `bun install --frozen-lockfile --backend=copyfile`, `bun run hooks:typecheck`, `bun test ./.claude/hooks/tests/effort-failures.test.ts` → all green.
3. Commit only the owned path. Advisory: 1 file, under 10 turns.

## 7. Commands

```sh
bun install --frozen-lockfile --backend=copyfile
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-failures.test.ts
```

Run from the worker worktree root. Note: this wave is one commit behind the leaf lane only if the shared pair is missing — it must be present at your HEAD; if `hook-state.ts` does not export `effortFailureRerunMatch`, return a mismatch immediately. Keep output via `akrogon run-check --name u2-rule -- <cmd>` and cite the printed `check` line.

## 8. Done-when, evidence and report

Done when criteria 1–4 hold with pasted output and one commit on the detached HEAD carrying only the owned path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
