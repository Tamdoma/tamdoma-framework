# Brief 1 — U1: generator drops its panel and halts STATUS_PANEL_MISSING

Worktree: `/home/ivan/.akrogon/worktrees/framework/status-panel-from-design-u1` (created detached at `82919badaf`, the leaf HEAD). Implement there; never in the leaf worktree.

## 1. Goal

Lock #775 D1 in `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs`: the generator no longer ships a panel design. Port the #775 mechanism from Buffalo commit `f772a0b07` — NOT its schema-facts/`routeKey` hunks, which belong to a sibling leaf and are absent on main.

## 2. Acceptance criteria

- `STATUS_PANEL_SOURCE` constant and its write are gone; `components_written` is gone from the report, its JSDoc `@returns`, and the header doc.
- At the start of `generateStatusPages` (before `resolveLayout`, before any write) the function throws `Error('STATUS_PANEL_MISSING: ' + statusPanelPath + ' does not exist; author it from the design\'s opening hero component before generating status pages')` when `src/components/StatusPanel.astro` is absent.
- The committed self-test (fixture P: library throw; fixture K: CLI spawn exit≠0/message/nothing-written + exit-0/byte-identical/panel-exists) goes green: `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` exits 0. It is currently red — your edit makes it green; the test file itself is already committed and you edit no test.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (the file you edit)
- Buffalo reference diff (read-only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` — apply the #775 hunks adapted to main's shape (main has no `--schema-facts`, no `routeKey`, no `graphs` map).
- This skill folder's `ponytail.md`.

## 4. Change list and interfaces

One file: `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs`.

- Header doc: `Prints {written, written_data, preserved, skipped, findings, ...}` (drop `components_written`); `Exits non-zero on invocation errors (missing flags, unreadable forms file) and on STATUS_PANEL_MISSING before any write.`; replace "Missing data files and a missing src/components/StatusPanel.astro are produced" with "Missing data files are produced" + the panel-is-a-project-component sentence (Buffalo wording: "`src/components/StatusPanel.astro` is a project component (authored from the design's own opening hero, so the page sits under the header like every other page); without it the generator halts `STATUS_PANEL_MISSING` and writes nothing").
- Delete the `STATUS_PANEL_SOURCE` const (keep `STATUS_COPY`).
- In `generateStatusPages`: move `const statusPanelPath = path.join(project, 'src', 'components', 'StatusPanel.astro');` to the first statement and add the existence check + `throw` immediately after. Remove `components_written: []` from `report`. Delete the mid-loop `if (!fs.existsSync(statusPanelPath)) { … write … push }` block.
- JSDoc `@returns` drops `components_written: string[]`.
- Nothing else changes: imports, `resolveLayout`, props logic, emission targets, findings, CLI parsing, selfTest (already updated in the test commit).

Owned paths: this one file only. Shared test resource: none beyond the file's own `--self-test`. Prerequisite chunks: none. Worktree created at `82919badaf`.

## 5. Do-not, reasons, exceptions

- Do NOT port `routeKey`, `schemaFacts`, `--schema-facts`, fixture S, or any schema-graph code — sibling leaf `status-page-schema-graph` owns them; adding them here is scope drift.
- Do NOT add a `.catch` or a `process.exit` inside `generateStatusPages` — the thrown `Error` propagating uncaught is the mechanism; a catch that prints and exits silently would drop the stack.
- Do NOT edit anything under `selfTest`, `buildFixture`, or any test/fixture file — a planned test that stays red once your code is correct is a mismatch returned to me.
- Do NOT run `git stash` in any form — every worktree shares one stash; set work aside as a WIP commit, then `git reset --soft 82919badaf` and make your one commit before returning.
- Do NOT edit `page-assembly-finalize.md` — that is the sibling unit's file; edits there collide on cherry-pick.

Restated: scope is the #775 mechanism on main's generator shape only; tests are locked; no stash; one file.

## 6. Ordered steps

1. Read the file's header doc, `STATUS_PANEL_SOURCE`, `generateStatusPages`, and the committed self-test's P/K checks.
2. Apply the removals and the preflight throw.
3. Run the self-test (§7) — all checks `[ok]`, `[PASS] generate-status-pages self-test`, exit 0.
4. Commit once on the detached HEAD, e.g. `feat(status-panel-from-design): generator drops its panel and halts STATUS_PANEL_MISSING` (no test-file changes → no trailer needed).

Size: 1 file, under ~15 turns.

## 7. Commands

`akrogon run-check --name gen-self-test-u1 -- node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` — cite the printed `check gen-self-test-u1: <exit> <path>` line; `akrogon log <path>` reads it back. Run from the worktree root. That's the only command; no `akrogon verify`, no other suites.

## 8. Done-when, evidence, report

Done when the self-test passes green on your commit. Report below:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
