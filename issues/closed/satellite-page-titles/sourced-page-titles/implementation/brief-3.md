# Brief U3: renderer-title

Worktree: /home/ivan/.akrogon/worktrees/framework/sourced-page-titles-u3 (detached at leaf HEAD 1797768eb; work and commit there).

## 1. Goal

Plan decision D3 (locked design home-title Q2 2a): when a page's `source.title` equals `ctx.businessName`, the emitted `<title>` is just the name, not `Name | Name`. Ship it as new frozen renderer 1.8.8.

## 2. Acceptance criteria

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `renderPage` (~L449): replace `'<title>' + esc(source.title) + ' | ' + esc(ctx.businessName) + '</title>'` with an expression that emits `esc(source.title)` alone when `source.title === ctx.businessName`, else the existing `title | business` form. `og:title`, H1, everything else unchanged.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` L72: `RENDERER_VERSION` → `"1.8.8"`.
- `.claude/skills/dev-render-satellite/modules.json`: `renderer_version` → `"1.8.8"`.
- Run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` from the worktree root: creates `renderers/1.8.8/` (render.js, modules.json, assets/, closure.json, runtimes.json) and auto-records `test/fixtures/renderer-expectations/1.8.8.json` (it builds fixture sites; expect several minutes). Commit the whole new directory and the expectations file it writes.
- `test/render-page.test.ts` "title suffix" describe passes; `test/render-frozen-titles.test.ts` (frozen-bundle proof) passes.

## 3. Read-first

- `render-page.ts` L435-470 (the head string), `render-sites.ts` L72.
- `scripts/freeze-renderer.ts` — the freeze is self-contained; run it, don't re-implement.
- `test/render-frozen-titles.test.ts` — the criterion-5 proof already committed; it renders `renderers/1.8.8/render.js`.
- ponytail.md in the implement-issue skill folder.

## 4. Change list and interfaces

- `render-page.ts`: one expression. `esc` and `ctx.businessName` already in scope.
- `render-sites.ts`, `modules.json`: version literals.
- `renderers/1.8.8/` + `test/fixtures/renderer-expectations/1.8.8.json`: produced by running freeze-renderer.ts.

## 5. Do-not

- Never edit anything under `renderers/1.8.7/` or older — frozen bundles are immutable; the change ships only as the new version. No exception.
- Do not re-record expectations for versions other than 1.8.8 — unit U5 owns that (the freeze's auto-record of 1.8.8 in this worktree reflects pre-title-change planner bytes and will be re-recorded later; that's expected, not a defect).
- Do not change `og:title` or the H1; do not apply the rule to any field other than `<title>`.
- Do not write/edit tests. Red or wrong planned tests = mismatch back to A.
- Restating: no frozen-bundle edits, no other-version re-records, no scope creep on the suffix rule; exception is a revised brief.

## 6. Ordered steps (~4 files + generated dir, <30 turns)

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Confirm red: `akrogon run-check --name u3-red -- bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts --test-name-pattern "title suffix"` (fails: `Alpha Plumbing | Alpha Plumbing`).
3. Edit render-page.ts; re-run — green.
4. Bump `RENDERER_VERSION` and `modules.json`; run freeze-renderer.ts (several minutes inside the worktree; it re-records 1.8.8 expectations — let it finish).
5. `akrogon run-check --name u3-frozen -- bun test ./.claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts` — builds the fixture network then renders through 1.8.8; can take several minutes; must be green.
6. `akrogon run-check --name u3-render -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` — full render suite (excludes nothing; if an unrelated test fails on old-title grounds like fixture-network recorded pages, report it, don't fix tests).
7. `bun run hooks:typecheck` clean.
8. Commit `feat(sourced-page-titles): freeze renderer 1.8.8 with equal-name title suffix rule` with a `Test-Change:` trailer for `test/fixtures/renderer-expectations/1.8.8.json` (new expectation file recorded by freeze-renderer for the new version).

## 7. Commands

- `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts`
- `bun test ./.claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts`
- `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`
- `bun run hooks:typecheck`
- Keep output via `akrogon run-check --name <label> -- <cmd>`, cite printed `check <label>: <exit> <path>` lines.

## 8. Done-when and report

Both targeted tests green, freeze artifacts committed, full render suite green or unrelated failures reported as limitations, commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
