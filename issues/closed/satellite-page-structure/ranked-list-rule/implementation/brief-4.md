# Sub-brief 4 — ranked-list-rule U3: e2e runner swaps its inline finder for the shared one

> Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

Worktree: /home/ivan/.akrogon/worktrees/framework/ranked-list-rule-u3

## 1. Goal

Replace `one-client-link-e2e-runner.ts`'s inline h2/sibling ranked-list walk with the shared `firstRankedListItem` (plan D4), so the e2e runner and the audit cannot disagree.

## 2. Acceptance criteria

- The runner's rank-route branch (~lines 682-688: `querySelectorAll('h2').find(... 'ranked-list')`, the `nextElementSibling` loop, `firstLi = sib.querySelector('li')`) is replaced by `firstRankedListItem(root)` plus the existing `descendsFrom(anchors[0], item)` assertion; the same failures still fire (`fail(...)` messages may keep their current text or say the item/anchor is missing).
- The shared module is loaded with a dynamic `await import(join(WORKTREE, '.claude/skills/_shared/libraries/ranked-list.ts'))`, matching the runner's other worktree imports (lines ~230-237), not a static import — the runner executes from a synthesized root where only dynamic paths resolve.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` is green end to end (the full six-site pipeline; expect minutes — set a generous tool timeout).

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` — the rank branch ~lines 675-695 and the dynamic-import cluster ~lines 230-237.
- `.claude/skills/_shared/libraries/ranked-list.ts` — the function signature (`HTMLElement` root, `HTMLElement | null` first item).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `await import(join(WORKTREE, '.claude/skills/_shared/libraries/ranked-list.ts'))` destructuring `firstRankedListItem`, placed beside the runner's other `await import(join(WORKTREE, ...))` lines.
- Rank branch: `const item = firstRankedListItem(root); if (item === null) fail('ranked-list item missing on ' + route);` then `if (!descendsFrom(anchors[0], item)) fail('client anchor not first ranked item on ' + route);`.
- `descendsFrom` stays — the shared module does not export it.
- Owned path: `one-client-link-e2e-runner.ts` only. Requires U1's module (already landed at your HEAD).

## 5. Do-not, reasons and exceptions

- Do NOT edit `one-client-link-e2e.test.ts`, fixture bodies, or any other runner section — the test contract and fixtures are unchanged.
- Do NOT add a static import, do NOT duplicate the walk, do NOT alter the negative leg or reporting.
- Exception to every exclusion: a revised brief from A authorizing the change.

## 6. Ordered steps

Advisory: 1 file, under 8 turns plus one minutes-long e2e run.

1. Read the runner's import cluster and the rank branch.
2. Make the swap.
3. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.
4. Run the command in section 7 (minutes — set timeout ≥ 1200s).
5. `git add` the file, commit (`feat: e2e runner uses shared ranked-list finder (ranked-list-rule U3)`), return the commit ID.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>` from your worktree, cite the printed check line:

- `akrogon run-check --name 'one-client-link-e2e' -- bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`

## 8. Done-when, evidence and report

The e2e test green with a cited check line; the inline walk gone.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
