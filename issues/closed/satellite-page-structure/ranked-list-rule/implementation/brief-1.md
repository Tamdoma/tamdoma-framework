# Sub-brief 1 — ranked-list-rule U1: shared finder module + audit-core import

> Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

Worktree: /home/ivan/.akrogon/worktrees/framework/ranked-list-rule-u1

## 1. Goal

Move the audit's ranked-list finder into one shared pure module and have the audit consume it (plan D1, D2). Audit acceptance is unchanged: the walk body moves verbatim.

## 2. Acceptance criteria

- `.claude/skills/_shared/libraries/ranked-list.ts` exports `isRankedListHeading(text: string): boolean` and `firstRankedListItem(root: HTMLElement): HTMLElement | null`, importing only `NodeType`/type `HTMLElement` from `node-html-parser`, reading nothing at import.
- `audit-core.ts` imports `firstRankedListItem` from the module and no longer contains the local `firstListItem`/`firstRankedListItem` bodies; `checkLinkPayload` and every reason code are unchanged.
- `bun test ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` is green (this test file already exists and is committed at HEAD — do not touch it).
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` is green (existing audit fixtures must keep passing unchanged).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` lines ~1044-1071 (the code to move) and its import block (lines 7-50).
- `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` (committed test; the contract it pins).
- `.claude/skills/_shared/libraries/tree-hash.ts` (style precedent for a flat shared library file).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- NEW `.claude/skills/_shared/libraries/ranked-list.ts`:
  - `import { NodeType, type HTMLElement } from 'node-html-parser';`
  - `export function isRankedListHeading(text: string): boolean` — true when `text.trim().toLowerCase().match(/[a-z0-9]+/g)?.join('-')` matches `/(^|-)ranked-list$/`.
  - `export function firstRankedListItem(root: HTMLElement): HTMLElement | null` — today's body moved verbatim: first h2 passing `isRankedListHeading(element.text)`, then `nextElementSibling` walk until a sibling `h1`/`h2`, first `ol` as sibling or nested inside one (`node.querySelector('ol')`), first `<li>` child via a private `firstListItem` helper moved along. Keep the existing comment block (heading canonicalization note) on the moved function.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`:
  - Delete local `firstListItem` and `firstRankedListItem` (lines ~1051-1071) including their comments.
  - Add `import { firstRankedListItem } from '../../_shared/libraries/ranked-list';` in the import block (same relative style as `../../_shared/libraries/artifact-contract` at line 21).
  - Keep `isDescendant`, `NodeType`, `HTMLElement`, `parse` imports — they are still used elsewhere in the file.
- Owned paths: `ranked-list.ts`, `audit-core.ts`. Prerequisite for U2/U3 (later wave); no shared test resource.

## 5. Do-not, reasons and exceptions

- Do NOT edit `ranked-list.test.ts`, `assemble-page.ts`, `one-client-link-e2e-runner.ts`, `run-fixtures.ts`, or any file not listed above — those belong to other units or the plan's committed tests; return a mismatch instead.
- Do NOT change the walk's behavior (no extra guards, no URL helpers, no different canonicalization) — audit acceptance must stay byte-identical; return a mismatch with evidence if you believe it is wrong.
- Do NOT add exports beyond the two named — the interface is the plan's literal contract.
- Exception to every exclusion: a revised brief from A authorizing the change.

## 6. Ordered steps

Advisory: 2 files, under 10 turns.

1. Read `audit-core.ts` ~1044-1075 and its imports.
2. Write `ranked-list.ts` with the moved code (keep comments and tab indentation).
3. Edit `audit-core.ts`: remove the two functions, add the import.
4. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree if `node_modules` is absent.
5. Run the two commands in section 7; both must be green.
6. `git add` the two files, commit (message: `feat: shared ranked-list finder module (ranked-list-rule U1)`), return the commit ID.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from your worktree and cite the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name 'ranked-list-unit' -- bun test ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts`
- `akrogon run-check --name 'audit-fixtures' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`

## 8. Done-when, evidence and report

Both commands exit 0 with cited check lines; the diff deletes the moved functions from audit-core and adds the module.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
