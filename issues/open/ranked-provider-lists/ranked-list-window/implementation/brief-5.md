# Sub-brief 5: U5 e2e runner (ranked-list-window)

## 1. Goal

Update `one-client-link-e2e-runner.ts` to the new locator (plan D6): pass the dossier order to `rankedListItems` and index the client item by `clientRank - start`. The committed fixture change (`body-topn.md` windowed 3–8, free headings) exercises this through the real pipeline.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` passes — the whole pipeline: init → network-plan ×2 → prepare-briefs → assemble-page → finalize → verify → render → check-link-payload, with the windowed unplanned fixture and the free-heading planned fixture assembling and the rank route's client anchor verified inside `items[clientRank - start]`.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u5/.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` (the `rankRoute` assertion ~L740 and the `rankedListItems` import ~L249)
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u5/.claude/skills/_shared/libraries/ranked-list.ts` (landed interface — read it)
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u5/.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md` and `body-topn-client.md` (committed fixtures — do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` only.

Landed interface:

```ts
export interface RankedItem { el: HTMLElement; provider: string | null }
export function rankedListItems(root: HTMLElement, order: string[]): { items: RankedItem[]; start: number } | null
```

Current assertion (rank route):

```ts
const clientRank = readProvidersClientRank();
const items = rankedListItems(root);
const item = items[clientRank - 1];
```

New: read the dossier order for Tucson once (the runner already loads it via `readProvidersClientRank`; extend that helper or add a sibling that returns the `order` array), then `const found = rankedListItems(root, order)`; `const item = found?.items[clientRank - found.start]?.el`. `found === null` or undefined item → the existing `fail('ranked-list item ... missing on ' + route)`.

`readProvidersClientRank` currently returns the rank; add `readProvidersOrder()` returning `order` (or change the helper to return both — your call, smallest diff).

## 5. Do-not, reasons and exceptions

- Do not edit fixtures, `one-client-link-e2e.test.ts`, `ranked-list.ts`, `assemble-page.ts` or `link-payload-core.ts` — reasons: tests/fixtures are the committed contract; other files are other units. Exception: a revised brief from A.
- Do not weaken the runner's assertions — reason: it is end-to-end evidence. Exception: none.
- A planned test red once your code is correct is a mismatch to return, never a test fix. Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read the runner's `readProvidersClientRank`, the import site and the rank-route assertion.
3. Edit per section 4.
4. `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` — expect pass (~4s).
5. Commit the single file. Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`
- Output kept via `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

E2E passes, one commit. Report: changed files and reasons, tests run with pasted results, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
