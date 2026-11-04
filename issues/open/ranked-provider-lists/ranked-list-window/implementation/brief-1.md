# Sub-brief 1: U1 locator contract (ranked-list-window)

## 1. Goal

Rewrite `rankedListItems` in `.claude/skills/_shared/libraries/ranked-list.ts` to find the ranked list by content instead of by heading (plan D1, D2). The ranked list is the one top-level `<ol>` in the document whose direct `<li>` items name at least one provider of `order`. Zero or more than one such `<ol>` → `null`.

## 2. Numbered acceptance criteria

1. `ranked-list.test.ts` passes whole (10 tests): single list under a free heading; `start` read from `<ol start>` and default 1; `null` on no provider list and on two provider lists; a steps `<ol>` ignored; per-item `provider` mapping including `null` for a non-provider item; longest-name resolution (`Beta Hydro West` over `Beta Hydro`); earliest mention when an item names two providers.
2. `isRankedListHeading` is deleted with the heading walk; nothing else in the repo references it (verify with `grep -rn "isRankedListHeading" .claude/ | grep -v issues/`).

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u1/.claude/skills/_shared/libraries/ranked-list.ts` (the file you rewrite)
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u1/.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` (the contract, already committed — do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/ranked-list.ts` only.

New signature (already the contract the callers will be updated to in later units):

```ts
export interface RankedItem {
  el: HTMLElement;
  provider: string | null;
}

export function rankedListItems(root: HTMLElement, order: string[]): { items: RankedItem[]; start: number } | null
```

Semantics:

- Candidate: a top-level `<ol>` (not nested inside another candidate's `<li>`) with at least one direct `<li>` child whose text names a provider of `order`.
- Exactly one candidate → `{ items, start }`; otherwise `null`.
- `start`: `parseInt` of the `<ol>` `start` attribute; `1` when absent or non-integer.
- `provider`: for each item, the `order` name the item text contains. Matching: collect every `order` name contained in the item text; resolve by earliest index in the item text, ties by longest name. `null` when none match.
- Provider names are matched as substrings of `li.text` (same convention the old item check used).
- An `<ol>` nested inside an `<li>` of another `<ol>` is not a candidate.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture, caller or doc — reasons: the tests are the committed contract; callers land in units 2–5. Exception: a revised brief from A.
- Do not keep `isRankedListHeading` "for compatibility" — reason: D1 deletes it; exception: none.
- Do not add error codes or richer result types — reason: `null` is the whole contract; callers map it. Exception: none.
- A planned test red once your code is correct is a mismatch to return, never a test fix. Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Read `ranked-list.ts` and `ranked-list.test.ts`.
3. Rewrite `ranked-list.ts` per section 4.
4. Run `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` — expect 10 pass.
5. `grep -rn "isRankedListHeading" .claude/ | grep -v issues/` — expect no output.
6. Commit the single file. Advisory size: 1 file, under 8 turns.

## 7. Commands

- Targeted test: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts`
- Output kept via `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

10/10 locator tests pass, no `isRankedListHeading` references remain, one commit on the detached HEAD. Report: changed files and reasons, tests run with pasted results, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
