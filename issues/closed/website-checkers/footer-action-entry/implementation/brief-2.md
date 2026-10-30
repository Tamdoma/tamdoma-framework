# Worker brief 2 — U2: EmDash seed skips footer action entries

Worktree: `/home/ivan/.akrogon/worktrees/framework/footer-action-entry-u2` (detached at the leaf head; edit and commit there only).

## 1. Goal

Implement plan decision D7 of `footer-action-entry`: the EmDash seed's footer menu build emits no menu item for footer links whose `href` is not a string (action entries `{label, href: null, action}` carried unchanged through `site-chrome.json`).

## 2. Acceptance criteria

1. In `build-seed.ts`, the `footerColumns` loop that builds `footerItems` skips any `link` with `typeof link.href !== 'string'`.
2. The committed `build-seed.test.ts` happy-path case (injects `{label: "Cookie settings", href: null, action: "consent-open"}` into `site-chrome.json` and asserts no footer menu item carries that label) passes.
3. When the skip empties `footerItems`, no `footer` menu is emitted (existing `footerItems.length > 0` guard, no new code needed).
4. Desktop/dropdown/mega-menu menu loops unchanged; route links still seed `{label, type: "custom", url}` items.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — footer menu loop around line 455 (`const footerColumns = ...`; `for (const column of footerColumns)`).
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` — the committed happy-path assertion (read, never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- `build-seed.ts`: inside the `for (const link of column.links ?? [])` loop, `continue` when `typeof link.href !== 'string'` before `footerItems.push(toCustomItem(...))`. The `NavGroupItem`/column link type allows `href?: string`; `href: null` and `action` keys arrive as runtime JSON from `site-chrome.json`.
- Owned paths: `.claude/skills/dev-build-emdash/scripts/build-seed.ts` only. Shared test resource: the `build-seed` command below. Chunks that must land first: none (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit `build-seed.test.ts` or any fixture: planned tests are locked; a red planned test or wrong expectation is a mismatch returned to A, never fixed here.
- Do not add an `action` field to the emitted menu item or emit a `#` fallback: the locked decision is "emits no item".
- Do not change desktop/dropdown/mega-menu loops: the spec validator refuses `action` there before the seed reads them; a skip there is dead code.
- Do not run `akrogon verify` or the full `checks` suite: A owns those.
- Restating: return a mismatch with evidence to A instead of changing scope, tests, or interfaces; the only exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit the footer menu loop per section 4 (criterion 1, 3).
3. Run the command in section 7; it must pass (criterion 2, 4).
4. Commit only `build-seed.ts` on the detached HEAD with a message `feat(footer-action-entry): seed skips footer action entries`; report the commit ID.

Advisory size: 1 file, under 10 turns.

## 7. Commands

```sh
bun test --isolate --timeout 240000 -t 'happy path' ./.claude/skills/dev-build-emdash/test/build-seed.test.ts
```

Must exit 0, run via `akrogon run-check` as below.

## 8. Done-when, evidence and report

Done when the command passes on the committed head of your worktree and the commit ID is returned. Keep command output through `akrogon run-check --name build-seed -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; read cited logs with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
