# Worker brief W1-U1: shared rerun-identity pair in hook-state-tracking

## 1. Goal

Implement plan decisions D1 and D2: one exported predicate `effortFailureRerunMatch` and one exported clear `clearMatchingEffortFailures` in `.claude/hooks/infrastructure/hook-state-tracking.ts`, re-exported through `.claude/hooks/infrastructure/hook-state.ts`. No callers change in this unit; wave 2 and 3 consumers land on top.

## 2. Numbered acceptance criteria

1. `effortFailureRerunMatch(failure, skill, phase, handoffPath)` exists in `hook-state-tracking.ts` and is re-exported by `hook-state.ts` alongside `clearEffortFailure`.
2. `clearMatchingEffortFailures(dispatchId, skill, phase, handoffPath)` exists in `hook-state-tracking.ts` and is re-exported by `hook-state.ts`; it clears the entry at `dispatchId` plus every entry the predicate matches, each through the existing `clearEffortFailure(id)`.
3. `bun run hooks:typecheck` exits 0.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `clearEffortFailure` (~line 1424) and `listEffortFailures` (~line 1542) are the pattern: exported functions on the state maps behind `mutateHookStateStrict`/`readHookState`.
- `.claude/hooks/infrastructure/hook-state.ts` — the facade's re-export list; add both names next to `clearEffortFailure` (line ~118).
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName(name)` expects a lowercase name and returns `SkillInfo | null` with `argumentKind`.
- `.claude/hooks/infrastructure/paths.ts` — `normalizeRepoRelative` is already imported in hook-state-tracking.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state.ts`. Must land before units W2-U1, W2-U2, W2-U3, W3-U1. No shared test resource.

Signatures (exact, from plan.md):

```ts
export function effortFailureRerunMatch(
  failure: EffortFailure, skill: string, phase: string, handoffPath: string | null
): boolean

export function clearMatchingEffortFailures(
  dispatchId: string, skill: string, phase: string, handoffPath: string | null
): void
```

Predicate semantics (locked design, verbatim):

- skill equal case-insensitively (`failure.skill.toLowerCase() !== skill.toLowerCase()` → false);
- phase equal;
- path arm only when `getSkillByName(failure.skill.toLowerCase())?.argumentKind === 'handoff'`: a non-null `failure.handoff_path` requires a non-null `handoffPath` whose `normalizeRepoRelative` equals the failure's; a null `failure.handoff_path` matches any rerun path;
- for `positional`, `null`, or registry-absent skills the path is not compared.

`hook-state-tracking.ts` gains a static import of `getSkillByName` from `./skill-registry` — verified acyclic (skill-registry never imports hook-state). Place the pair near `clearEffortFailure`/`listEffortFailures` with a short comment naming it the shared rerun identity used by admission and every verified-evidence clear.

## 5. Do-not, reasons and exceptions

- Do not edit call sites (rule, skill-completion, pretool-skill, reconcile, recheck). Reason: later units own them; a mixed diff breaks wave ordering. Exception: none.
- Do not edit any test file. Reason: tests are locked after planning; a wrong planned test returns a mismatch. Exception: a revised brief from A.
- Do not add a lazy require or fall back to filesystem skill lookup. Reason: the plan names the static import; absent-skill behavior is the null argumentKind arm, not another lookup. Exception: a revised brief.
- Restated: no call-site edits, no test edits, no fallback lookups; conflicts return as a mismatch, not a workaround.

## 6. Ordered steps

1. Add the import, both functions and the comment in `hook-state-tracking.ts`.
2. Add both names to the `hook-state.ts` re-export list.
3. `bun run hooks:typecheck` → green. Advisory: 2 files, under 10 turns.

## 7. Commands

```sh
bun install --frozen-lockfile --backend=copyfile
bun run hooks:typecheck
```

Run from the worker worktree root. Keep output via `akrogon run-check --name u1-typecheck -- <cmd>` and cite the printed `check` line.

## 8. Done-when, evidence and report

Done when criteria 1–3 hold with pasted output and one commit on the detached HEAD carrying only the two owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
