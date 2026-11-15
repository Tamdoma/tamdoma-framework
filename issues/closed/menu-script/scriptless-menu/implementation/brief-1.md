# Brief 1 — U1: emitters script-free + reserved nav-group name

## 1. Goal

Remove both renderer-owned inline scripts from the package emitters and give every `details.site-nav-group` one shared reserved `name`, per plan decisions D1 and D3 (brief #623 / menu-behavior Taken: the fixed script strings are a network fingerprint). Worktree: `/home/ivan/.akrogon/worktrees/framework/scriptless-menu-u1`.

## 2. Numbered acceptance criteria

1. `packageMenuHtml` returns only the `details.site-menu` markup — no `<script` substring anywhere in its output.
2. `packageNavLinksHtml` returns only the `nav.site-nav` markup — no `<script` substring; the conditional grouped-script emission is gone entirely (not gated by anything).
3. Every `details.site-nav-group` emitted by `packageNavLinksItemsHtml` carries `name="site-nav"`, the attribute value read from one exported constant.
4. One exported constant `NAV_GROUP_NAME = "site-nav"` exists in `.claude/skills/_shared/libraries/site-design.ts`; `site-package-render.ts` imports it; the `SITE_PACKAGE_HEADER` line of `SITE_PACKAGE_RULES` names `name="site-nav"` as reserved for the renderer (same sentence style as the existing `details.site-nav-group` clause).
5. The JSDoc of `packageMenuHtml` and `packageNavLinksHtml` states the markup is script-free and why (#623 fingerprint).
6. Planned tests (already committed, do NOT edit) turn green for their static legs: `package-nav-groups.test.ts`, `site-package-render.test.ts`, `package-freeze.test.ts`, `site-package-rules-context.test.ts` (rules-text leg). Browser legs still red on `PANEL_FOCUS_GUARD_RULE` missing — that is U2's, expected.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `packageNavLinksItemsHtml` ~174-242 (script + `details.site-nav-group` emission), `packageMenuHtml` ~250+ (script tail).
- `.claude/skills/_shared/libraries/site-design.ts` — `sitePackageRules` ~165-199, `SITE_PACKAGE_HEADER` line ~186.
- `.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` — expected `name=` value and import path (read it; it imports `NAV_GROUP_NAME` from your target file).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own (do not touch others):

- `.claude/skills/_shared/libraries/site-design.ts`: add `export const NAV_GROUP_NAME = "site-nav";` (near other exported constants); extend the `SITE_PACKAGE_HEADER` rules line so it states the renderer emits `details.site-nav-group` disclosures carrying `name="site-nav"`, a value reserved for the renderer.
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`: import `NAV_GROUP_NAME`; emit `name={NAV_GROUP_NAME}` on each `details.site-nav-group`; delete the nav script constant/emission in `packageNavLinksHtml` (the whole conditional script block and its now-unused constant); delete the menu script constant/emission in `packageMenuHtml`; update both JSDoc blocks. Check for other references to the removed constants in the same file and delete them.

Interfaces other units consume (do not change): `packageMenuHtml`, `packageNavLinksHtml`, `packageNavLinksItemsHtml` signatures and markup shape stay; only the script tail leaves and `name` appears.

Preceding chunks: none (wave 1). Shared test resource: none — your targeted tests are static.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is wrong or stays red once your code is correct is a mismatch returned to me, never a test fix.
- Do not touch `templates/styles.ts` (U2 owns it) or `render-sites.ts`/`renderers/` (U3 owns it).
- Do not change emitted markup structure (classes, element order, summary text) beyond the `name` attribute — criteria 2-9 and frozen-version diffs depend on it.
- Do not rename `NAV_GROUP_NAME` or pick a different value — the tests import that exact export and assert `name="site-nav"`.
- A conflicting requirement or interface → return a mismatch with evidence, don't change scope; exception: a revised brief from me.

Reasons restated: test files are locked; neighboring units own the other paths; markup shape is a contract with frozen expectations and the page-measure captures.

## 6. Ordered steps

1. Read the two source files and `package-nav-groups.test.ts` to confirm the exact expected attribute and import path. (~4 turns)
2. Edit `site-design.ts`: export + rules-text sentence. Verify the rules line reads naturally next to the existing `details.site-nav-group` clause.
3. Edit `site-package-render.ts`: remove both scripts, add `name`, update JSDoc.
4. `bun run skills:typecheck` if it exists, else `bunx tsc --noEmit` on the touched files per repo convention — check `package.json` scripts first.
5. Run the targeted commands in section 7; static legs must pass. If a planned test is red for a reason in your code, fix the code; if the test itself is wrong, return a mismatch.

Advisory size: 2 files, ~15 turns.

## 7. Commands

Run each alone from the worktree root (a shared-runner interaction makes combined browser+render runs fail — run each file by itself):

```
bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts
bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts
bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts
bun test --timeout=60000 ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts
```

Note: `package-freeze.test.ts` may still be red if it renders the *current* version — the version bump is U3 (wave 2). Read its failure: a red caused only by `RENDERER_VERSION`/`render.js` not yet bumped is expected and not yours; a red caused by markup is yours. Report which.

## 8. Done-when, evidence and report

Commit only your chunk (`site-design.ts`, `site-package-render.ts`) on the detached HEAD, conventional message. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
