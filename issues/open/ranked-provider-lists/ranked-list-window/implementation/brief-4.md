# Sub-brief 4: U4 audit indexing (ranked-list-window)

## 1. Goal

Point `evaluateClientLinkPlan` in `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` at the new locator: `rankedListItems(root, rankRow.providers)`, client item = `items[k - start]` where `k` is the client's index in the sitemap `providers` row (plan D5).

## 2. Numbered acceptance criteria

1. `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` passes whole, including `client-link rank rank-3-windowed` (client at rank 3, `<ol start="3">`, free heading) and `client-link rank rank-excludes` (windowed run excluding the client → `position_mismatch`), with every pre-existing client-link case unchanged.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u4/.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` (`evaluateClientLinkPlan`, the rank placement line ~L137)
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u4/.claude/skills/_shared/libraries/ranked-list.ts` (landed interface — read it)
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u4/.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`makeRankLinkSite`, `expectedRankViolations` — contract, do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` only.

Landed interface:

```ts
export interface RankedItem { el: HTMLElement; provider: string | null }
export function rankedListItems(root: HTMLElement, order: string[]): { items: RankedItem[]; start: number } | null
```

Current rank-placement line:

```ts
: (() => { const k = (rankRow?.providers ?? []).indexOf(plannedLink?.anchor_text ?? '') + 1; return k > 0 && isDescendant(anchor, rankedListItems(root)[k - 1] as HTMLElement); })();
```

New: call `rankedListItems(root, rankRow?.providers ?? [])`; when it returns `{items, start}`, the client's item element is `items[k - start]?.el` with `k` unchanged. `null`, out-of-range `k`, or undefined item → `placementHolds` false → `position_mismatch`. Keep the `k > 0` guard semantics (client absent from `providers` → false).

## 5. Do-not, reasons and exceptions

- Do not edit `run-fixtures.ts`, `ranked-list.ts`, or any other file — reasons: fixtures are the contract; the locator landed in U1. Exception: a revised brief from A.
- Do not change the violation vocabulary — reason: `position_mismatch` covers both "not found" and "wrong item"; the fixtures assert it. Exception: none.
- A planned test red once your code is correct is a mismatch to return, never a test fix. Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read `ranked-list.ts` and the placement line.
3. Edit `link-payload-core.ts`.
4. `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` — expect all pass (13 rank cases incl. 2 new).
5. Commit the single file. Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link`
- Output kept via `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All `--only client-link` cases pass, one commit. Report: changed files and reasons, tests run with pasted results, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
