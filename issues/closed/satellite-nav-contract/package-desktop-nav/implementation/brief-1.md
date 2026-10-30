# Sub-brief 1 — W1-U1: `nav_links` binding + `SITE_PACKAGE_HEADER` (contract core)

## 1. Goal

Add the optional chrome-only `{{{nav_links}}}` binding (renders `<nav class="site-nav"><ul>` with the same `<li>` items as `{{{nav}}}`'s menu) and the new rule `SITE_PACKAGE_HEADER` (`{{{nav}}}` needs a `<header>`/`.site-header`/`.site-topbar` ancestor). Plan decisions P-D1, P-D2, P-D3, P-D4.

## 2. Numbered acceptance criteria

1. `site-design.ts`: `PAGE_KIND_BINDINGS.chrome.html` gains `'nav_links'`; `checkPackageRender` fails at most-once on a double `{{{nav_links}}}` in chrome; `SITE_PACKAGE_HEADER` emitted once when `{{{nav}}}` lacks the ancestor, not emitted when it has one, not emitted when `{{{nav}}}` is absent or duplicated.
2. `site-package-render.ts`: `navLinks` in `PackageBindingContext` + `expandPackageBindings` html map; `packageNavItemsHtml` extracted so `packageNavLinksHtml` and `packageMenuHtml` produce identical `<li>` strings.
3. Rule text `SITE_PACKAGE_RULES` gains `SITE_PACKAGE_HEADER` after `SITE_PACKAGE_BINDING`; the same block repasted verbatim into `site-design.md`, `site-design-repair.md`, `network-plan.md`; `site-design.md` constraints gain the hooks + three-forms wording; `network-plan.md` gains the directions line.
4. All committed tests green (see §7).

## 3. Read-first list

- `.claude/skills/_shared/libraries/site-design.ts` — `PAGE_KIND_BINDINGS` :69, `SITE_PACKAGE_RULES` block :141-160 (`SITE_PACKAGE_BINDING` line :148), `checkPackageRender` :648-667 (`countOccurrences` :642, `parseHtml` import :12).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `expandPackageBindings` :130-144, `packageMenuHtml` :154-180, `packageNav` :413, context build :577.
- `.claude/skills/_shared/libraries/site-design.test.ts` — the new nav_links/header-ancestor cases already written (read them first; they define the contract).
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — new CLI cases.
- `.claude/skills/dev-render-satellite/test/site-package-render.test.ts` — new `nav.site-nav` case.
- Pattern to copy: `SITE_PACKAGE_BINDING`'s own implementation (countOccurrences + rule id in `checkPackageRender`) and `packageMenuHtml`'s `<li>` construction.
- `/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (only these):
- `.claude/skills/_shared/libraries/site-design.ts`
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md`
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md`

Do NOT touch `rendered-satellite-review.md` / `rendered-satellite-variety.md` — another unit owns them. Do NOT touch any test file.

Interfaces other units consume (keep exact):
- `packageNavLinksHtml` is internal; the binding map key is `nav_links` → `ctx.navLinks`.
- `checkPackageRender` may gain an optional `chrome` DOM parse — `parseHtml` is already imported in `site-design.ts`.

`SITE_PACKAGE_HEADER` implementation: in `checkPackageRender`, only when `{{{nav}}}` count in chrome is exactly 1 — parse the chrome HTML, find the element containing the `{{{nav}}}` literal, require `.closest('header') ?? .closest('.site-header') ?? .closest('.site-topbar')` non-null; else emit `SITE_PACKAGE_HEADER: chrome.html: {{{nav}}} outside <header>/.site-header/.site-topbar` (match the existing rule message style; the test asserts the rule id prefix).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that is wrong or stays red once your code is correct is a mismatch — return it with evidence.
- Do not add `nav_links` to `template` bindings — chrome-only is the contract.
- Do not emit `SITE_PACKAGE_HEADER` when `{{{nav}}}` count ≠ 1 — the double-binding failure is already `SITE_PACKAGE_BINDING`; piling on breaks the test.
- Do not reorder or reword the existing `SITE_PACKAGE_RULES` block — the `.md` repaste is verbatim-equality-checked by `design-instructions.test.ts`.
- Do not change `packageMenuHtml`'s output — extraction must be byte-identical `<li>`s.
- Do not touch files outside your owned paths. Exception for any of these: a revised brief from A.

## 6. Ordered steps

1. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
2. Read the new tests (§3) — they define exact messages/shapes.
3. `site-design.ts`: add `'nav_links'` to `PAGE_KIND_BINDINGS.chrome.html`; add at-most-once count in `checkPackageRender`; implement `SITE_PACKAGE_HEADER` (§4); add the rule line to `SITE_PACKAGE_RULES`.
4. `site-package-render.ts`: extract `packageNavItemsHtml`; `packageNavLinksHtml(nav)` returns `<nav class="site-nav"><ul>${items}</ul></nav>` (match the `<ul>` markup style of `packageMenuHtml`'s list, minus the details/summary wrapper and minus the script); add `navLinks` to context type + `expandPackageBindings` html map.
5. Repaste the new full `SITE_PACKAGE_RULES` block verbatim into the three `.md` rule blocks (they quote the block between markers — follow the existing marker convention); add the two design-wording additions.
6. Run §7 commands until green.
7. Commit only your owned files: `feat(package-desktop-nav): nav_links binding + SITE_PACKAGE_HEADER`. No test files in the commit.

Advisory: ~5 files, under 30 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name u1-site-design -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts`
- `akrogon run-check --name u1-cli -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts`
- `akrogon run-check --name u1-render -- bun test --isolate ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts`
- `akrogon run-check --name u1-design-instr -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/`

## 8. Done-when, evidence and report

All §7 commands exit 0 citing their `check <label>:` lines. `bun test ./.claude/skills/design-satellite-homepage/test/` passes (the verbatim repaste). Commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
