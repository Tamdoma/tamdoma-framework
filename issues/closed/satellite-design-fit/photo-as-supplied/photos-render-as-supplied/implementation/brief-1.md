# Sub-brief 1: SITE_PACKAGE_PHOTO_PIXELS in site-design.ts

## 1. Goal

Apply plan decisions D1–D3 of `photos-render-as-supplied` in `.claude/skills/_shared/libraries/site-design.ts`: a new validator rule `SITE_PACKAGE_PHOTO_PIXELS` refuses photo-pixel-changing CSS in every source the package declares, sharing one source list and one parse with `SITE_PACKAGE_CSS_CONTENT`, plus one published rule line in `sitePackageRules`.

## 2. Numbered acceptance criteria

1. `figure img { filter: grayscale(1) contrast(1.08) }` is refused with `SITE_PACKAGE_PHOTO_PIXELS`.
2. `filter`, `backdrop-filter`, `mix-blend-mode`, `background-blend-mode` refused values each refuse in site.css, a `<style>` block and a style attribute; `-webkit-` prefixed, escaped (`f\69 lter`) and `var()` forms refuse; `initial`/`unset`/`revert` and nested `var()` refuse.
3. `filter: none`, a list of `drop-shadow()`, `backdrop-filter: none`, `blur()` and `normal` blend modes pass.
4. An unparseable source reports once as `SITE_PACKAGE_CSS_CONTENT` and yields no photo finding.
5. `checkPackageCssContent` reports only `SITE_PACKAGE_CSS_CONTENT` (the `--network` gate's contract unchanged).
6. `SITE_PACKAGE_PHOTO_PIXELS:` appears exactly once in `SITE_PACKAGE_RULES`.

Planned tests (already committed on the leaf branch, commit `0fd585262c`): the `package photo-pixels rule` describe in `site-design.test.ts` and `the package rules carry the photo-pixels rule once` in `site-package-rules-context.test.ts`. They fail before your change; they must pass after. You write and edit no test.

## 3. Read-first list

- `.claude/skills/_shared/libraries/site-design.ts` — `checkPackageCssContent` (~line 900: source list, parse loop, `cssUnescape`, `contentValueOk`, `declSourceLabel`), `sitePackageRules` (~line 150-200: the rule lines ending at `SITE_PACKAGE_CSS_CONTENT:`), `validateSitePackage`'s tail `violations.push(...checkPackageCssContent(...))`.
- `.claude/skills/_shared/libraries/site-design.test.ts` — `package photo-pixels rule` describe for the exact expected shapes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- The reference shape (proven green at planning in `check-photo-pixels-green-impl-1795512143626-3817701.log`): extract the source-collection block into `packageCssSources(packageDir, pkg)` and the parse+walk loop into `checkPackageCssDecls(packageDir, pkg)`; the walk emits CSS_CONTENT and PHOTO_PIXELS violations together; `checkPackageCssContent` filters to `SITE_PACKAGE_CSS_CONTENT`; `validateSitePackage` pushes `checkPackageCssDecls(...)`.

## 4. Change list and needed interfaces

Owns only `.claude/skills/_shared/libraries/site-design.ts`.

- New internal (not exported): `packageCssSources(packageDir: string, pkg: SitePackage): { name: string; css: string; attribute: boolean }[]` — the source collection moved verbatim.
- New internal: `checkPackageCssDecls(packageDir: string, pkg: SitePackage): SitePackageViolation[]` — per source: `postcss.parse`; on `CssSyntaxError` push one `SITE_PACKAGE_CSS_CONTENT` (`<name>: CSS cannot be parsed`) and `continue`; else `walkDecls`: emit `SITE_PACKAGE_CSS_CONTENT` for bad `content` values (existing `contentValueOk` logic, unchanged) and `SITE_PACKAGE_PHOTO_PIXELS` for refused photo properties.
- `checkPackageCssContent(packageDir, pkg)` keeps its signature; body becomes `checkPackageCssDecls(packageDir, pkg).filter((violation) => violation.rule === 'SITE_PACKAGE_CSS_CONTENT')`.
- `validateSitePackage`'s tail becomes `violations.push(...checkPackageCssDecls(packageDir, pkg))`.
- New internals beside `contentValueOk`:
  - `PHOTO_PIXEL_PROPS = ['filter', 'backdrop-filter', 'mix-blend-mode', 'background-blend-mode'] as const`.
  - `cssPropName(prop: string): string` — `cssUnescape(prop).toLowerCase()`, then strip a leading `-webkit-`.
  - `photoPixelsValueOk(prop: string, value: string): boolean` — refuse if `valueParser(value).walk` finds a `var()` function at any depth; refuse empty node list after dropping `space` nodes; `filter`/`backdrop-filter` pass only when the single word is `none` or every node is a `function` named `drop-shadow`/`blur` respectively; the blend modes pass only a single word `normal`. `!important` needs no handling — postcss strips it into `decl.important`.
  - Violation detail shape (matches tests): `source.name + ': ' + declSourceLabel(decl, source.attribute) + ': ' + prop + ' ' + decl.value` where `prop` is the normalized name.
- `sitePackageRules`: append one line after the `SITE_PACKAGE_CSS_CONTENT:` line: `SITE_PACKAGE_PHOTO_PIXELS: photos render as supplied; the package frames them (crop, shape, size, position) and never changes their pixels — filter passes only none or a list of drop-shadow(), backdrop-filter only none or blur(), mix-blend-mode and background-blend-mode only normal, and var(), initial, unset and revert refuse in any of them.`

Must land first: nothing. Shared test resource: none. Worker worktree created at leaf HEAD `0fd585262c`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests are A's; a red/wrong planned test is a mismatch return, not a test fix.
- Do not touch `network-text/gate.ts`, `check-site-design.ts`, `renderers/*/render.js`, fixture packages or recordings — the gate keeps calling `checkPackageCssContent` alone (Taken 4a, criterion 6, criterion 7).
- Do not add prose to `site-design.md`/`site-design-repair.md` — rules reach the designer only through `SITE_PACKAGE_RULES`.
- Do not export the new helpers — `checkPackageCssContent` is the only public surface the gate needs.
- Do not run `git stash` — one shared stash across worktrees; set work aside as a WIP commit, and before returning `git reset --soft 0fd585262c` and make the unit's single returned commit.
- Do not stop a process by command-line pattern; `akrogon stop-run <run-id>` only.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- Reasons and exceptions restated: every exclusion protects either the gate's contract, the frozen bundles, or the plan's shape; the only escape is a mismatch return to A.

## 6. Ordered steps

1. Read the CSS-content section of `site-design.ts` end to end (~lines 860-960) and the rule block (~150-200).
2. Extract `packageCssSources`; add `PHOTO_PIXEL_PROPS`, `cssPropName`, `photoPixelsValueOk`; rewire the walk into `checkPackageCssDecls`; filter `checkPackageCssContent`; swap the `validateSitePackage` tail.
3. Add the `SITE_PACKAGE_PHOTO_PIXELS` rule line.
4. Run the targeted tests; all `package photo-pixels rule` cases must go green, all pre-existing tests stay green.

Advisory size: 1 file, ~120 lines changed, under 15 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (first thing in the worker worktree)
- `bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` — must end 49 pass / 0 fail
- Commit on the leaf branch in your worktree: `fix(site-package): refuse photo-pixel-changing CSS as SITE_PACKAGE_PHOTO_PIXELS` with `Issue: photos-render-as-supplied` trailer. No test files change, so no `Test-Change:` trailer.

## 8. Done-when, evidence and report

All acceptance criteria hold; targeted tests all pass; one commit holds the whole unit. Keep command output via `akrogon run-check --name <label> -- <cmd>` and cite its `check <label>:` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
