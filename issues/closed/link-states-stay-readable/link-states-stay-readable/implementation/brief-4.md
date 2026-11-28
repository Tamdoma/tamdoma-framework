# Brief 4: freeze renderer 1.19.0 (U4)

## 1. Goal

Plan decision D2 of leaf link-states-stay-readable (Tamdoma/tamdoma-framework#867). The renderer change of D1 (no `.text-role-link:hover` color, focus rings follow the scheme) ships as a new frozen renderer version 1.19.0 that new sites use.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: `RENDERER_VERSION` is `"1.19.0"` (was `"1.18.1"`, around line 92). Nothing else in the file changes.
2. `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` has written `.claude/skills/dev-render-satellite/renderers/1.19.0/` (render.js, closure.json, runtimes.json, assets/) and recorded `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.19.0.json`. The frozen `render.js` carries no `.text-role-link:hover` rule and does carry `--focus-ring`.
3. `.claude/skills/dev-render-satellite/SKILL.md` line "New sites use 1.18.1." becomes "New sites use 1.19.0." plus one clause: 1.19.0 drops the renderer link hover color (the underline stays) and its focus rings follow the scheme in force. The rest of the line is unchanged.
4. Planned proof C1, `.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts`, passes (2 tests: light and dark). It was red on 1.18.1 for the hover color and the dark ring.
5. `bun run test:renderer-expectations` passes (every shipped version, including 1.19.0, reproduces its expectations).

## 3. Read-first list

- Commit `53202bd564` (`git show --stat 53202bd564`): the last freeze, the exact template (render-sites.ts line, renderers/1.18.1/, expectations 1.18.1.json, SKILL.md line, and its `Test-Change:` trailer for the new expectations file).
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` header (refuses to overwrite a complete freeze).
- `.claude/skills/dev-render-satellite/templates/styles.ts` lines 60-150 (D1 landed by U1).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Files: `render-sites.ts` (one line), new `renderers/1.19.0/`, new `test/fixtures/renderer-expectations/1.19.0.json`, `SKILL.md` (one line). All under `.claude/skills/dev-render-satellite/`.
- Owned paths: those. Prerequisite landed: U1 (`styles.ts`). Shared test resource: the expectations sweep uses its own temp run root.
- Worktree created by A at commit: `4ca42b1b24`.

## 5. Do-not, reasons and exceptions

- Never edit or delete any existing `renderers/<version>/` or existing expectations file: frozen versions are never overwritten (grant stop line). If a freeze crashes and leaves an incomplete `renderers/1.19.0/`, delete only that incomplete 1.19.0 directory before rerunning.
- Do not change any renderer source (styles.ts, templates, scripts other than the one `RENDERER_VERSION` line): the freeze must capture exactly D1.
- Do not hand-edit `render.js`, `closure.json`, `runtimes.json` or the expectations JSON: only the freeze script writes them (no hand-patched recording).
- Do not edit any test. A planned test that stays red after a clean freeze is a mismatch you return to A with its output.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash, and a pop can lift a sibling worker's edit. To see base behavior use a second worktree of the base. To set work aside, commit a WIP commit and, before returning, `git reset --soft 4ca42b1b24` and make the unit's single returned commit.
- No process kill by pattern (`pkill -f`, `killall`). Stop a run with `akrogon stop-run <run-id>`.

Reasons and exceptions restated: frozen bundles are immutable and only the script writes them; the freeze must hold D1 alone; tests are A's; the stash is shared. The only exceptions are deleting your own incomplete 1.19.0 freeze, or a revised brief from A.

## 6. Ordered steps

1. `render-sites.ts`: criterion 1.
2. Run the freeze (section 7), criterion 2. Confirm with `grep -c 'text-role-link:hover' renderers/1.19.0/render.js` (0) and `grep -c -- '--focus-ring' renderers/1.19.0/render.js` (≥1).
3. `SKILL.md`: criterion 3.
4. Run C1 and the expectations sweep (section 7), criteria 4-5.
5. Commit once: `feat(link-states): freeze renderer 1.19.0 (D2)` with the final trailer line `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.19.0.json recorded by freeze-renderer.ts for the new frozen version`. No co-author line.

Advisory size: 2 edited files plus generated output, under 12 turns.

## 7. Commands

From the worktree root, after `bun install --frozen-lockfile --backend=copyfile`:

- `akrogon run-check --name u4-freeze -- bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (minutes)
- `akrogon run-check --name u4-c1-stylesheet -- bun test --timeout=180000 ./.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts`
- `akrogon run-check --name u4-expectations -- bun run test:renderer-expectations` (minutes)
- `akrogon run-check --name u4-typecheck -- bun run skills:typecheck`

All must exit 0.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and all commands pass. Record the wall time of the freeze and the expectations sweep. Cite each `check <label>: <exit> <path>` line. Keep output only through `akrogon run-check`; read logs back with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
