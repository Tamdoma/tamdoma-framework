# Brief 1: renderer stylesheet link states (U1)

## 1. Goal

Plan decision D1 of leaf link-states-stay-readable (Tamdoma/tamdoma-framework#867). The renderer package stylesheet stops changing link color on hover, and both focus rules read the ring of the scheme in force, so dark mode no longer gets the light ring.

## 2. Numbered acceptance criteria

1. `packageStylesheetLines` in `.claude/skills/dev-render-satellite/templates/styles.ts` emits no `.text-role-link:hover` rule. `.text-role-link { text-decoration: underline; }` stays.
2. `schemeDecls` adds `  --focus-ring: var(--focus-<scheme>-ring);` to each scheme's declarations, so the light `:root` block and the dark block (inside `@media (prefers-color-scheme: dark)` when `theme_mode` is `both`) each set `--focus-ring`. The existing `--focus-<scheme>-ring` line stays.
3. `a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }` and `.skip-link:focus { position: static; padding: 0.25rem 0.5rem; outline: 2px solid var(--focus-ring); }`.
4. The now-unused `primary` parameter of `packageStylesheetLines` is removed together with the argument at its one call site. Nothing else in the file changes.

The planned proof of this decision is `.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts`. It runs the frozen bundle of `RENDERER_VERSION`, which A freezes in a later unit, so it stays red after your change and you do not run it. You write and edit no test.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/templates/styles.ts` lines 60-150 (`schemeDecls`, `tokenBlocks`, `packageStylesheetLines`) and the function below it that calls `packageStylesheetLines`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- One file: `.claude/skills/dev-render-satellite/templates/styles.ts`.
- Owned paths: that file only. Prerequisites: none. Shared test resource: none.
- Worktree created by A at commit: `401e720cd4` (filled at wave start).

## 5. Do-not, reasons and exceptions

- Do not touch `renderers/`, `render-sites.ts`, `RENDERER_VERSION` or expectations files: A freezes 1.19.0 in a later unit after this lands, and frozen versions are never overwritten.
- Do not remove `--brand-<scheme>-accent-hover` or `--focus-<scheme>-ring`: the design keeps the emitted accent-hover variable and the `accentHover` contrast rows.
- Do not edit any test. A planned test that looks wrong is a mismatch you return to A with evidence.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash, and a pop can lift a sibling worker's edit. To see base behavior use a second worktree of the base. To set work aside, commit a WIP commit and, before returning, `git reset --soft 401e720cd4` and make the unit's single returned commit.
- No process kill by pattern (`pkill -f`, `killall`). Stop a run with `akrogon stop-run <run-id>`.

Reasons and exceptions restated: frozen bundles and the version bump belong to A's later unit; the kept variables are design decisions; tests are A's; the stash is shared. The only exception to any of these is a revised brief from A.

## 6. Ordered steps

1. `styles.ts`: criteria 1-4.
2. Run the commands in section 7.
3. Commit once with message `feat(link-states): renderer drops link hover color, focus rings follow the scheme (D1)`. No co-author line.

Advisory size: 1 file, under 6 turns.

## 7. Commands

From the worktree root, after `bun install --frozen-lockfile --backend=copyfile`:

- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`
- `akrogon run-check --name u1-package-render -- bun test --timeout=60000 ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts`

Both must exit 0. A runs criterion proof and checks.

## 8. Done-when, evidence and report

Done when the four criteria hold in the diff and both commands pass. Cite each `check <label>: <exit> <path>` line. Keep output only through `akrogon run-check`; read logs back with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
