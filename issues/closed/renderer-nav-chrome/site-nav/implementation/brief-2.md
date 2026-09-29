# Brief U2: renderer header/nav/menu + styles (plan D3, D4, D5)

## 1. Goal

Implement plan D3, D4 and D5: chrome-plan renderer input, header/nav/details
markup on every variant, heading ids, the Escape script, the stylesheet rules,
plus the `dev-render-satellite` doc lines.

## 2. Numbered acceptance criteria

1. `site-dist.ts` loads `<siteRoot>/03-ia/chrome-plan.json`, halts
   `CHROME_PLAN_MISSING` when absent and `CHROME_PLAN_INVALID` when
   unparseable, shape-wrong or `site_id`-mismatched (each naming the site),
   and populates `PageContext.chromePlan`; behaviour/menu are never read from
   `variant-assignment.json` (grep proves no such read).
2. All three header variants render the full section-root nav
   (`sectionRoots` order, `chrome.json` labels, about last);
   `nav-minimal` keeps compact padding and small logo but gains the nav.
3. One `<details class="site-menu menu-<drawer|overlay|sheet>">` wraps one
   `<nav aria-label="Site">` with no `menu` role; `<summary>` carries
   `menu_label`. Pinned renders sticky `<header data-behaviour="pinned">`;
   pinned-bar renders a sticky `<div class="site-topbar">` (brand, strapline,
   details) as a direct `<body>` child plus a static `<header>` with the
   desktop nav; static has no sticky element.
4. H2/H3 headings carry `id` slugs (same slug scheme as `parseBodyBlocks`
   section ids, deduped per page); one inline `<script>` (~15 lines) closes
   the open menu on Escape and refocuses the summary; opening works with JS
   disabled (native details); no scroll listener anywhere (grep).
5. Stylesheet: desktop nav `flex-wrap:nowrap` + `white-space:nowrap`;
   collapse breakpoint `70rem` (summary hidden + panel forced visible above,
   button + hidden panel below); pinned surfaces `position:sticky; top:0;
   z-index:50` on the opaque card background; `scroll-margin-top` 6rem on
   `h1,h2,h3,[id]` (0 for static); panels `position:fixed`,
   `max-height:100dvh`, `overflow:auto`; reduced-motion disables menu
   transitions; `.skip-link:focus` visible.
6. Every `PageContext` constructor found by grep (tests, fixtures) updated;
   existing render tests green; new asserts cover nav on all variants,
   details structure, behaviour markup, heading ids and the Escape script.
7. `SKILL.md` gains the behaviours/menu paragraph plus the one-inline-script
   exception to zero-JS; `kit/quickref.md` updated only if it enumerates
   renderer inputs.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-page.ts`
  (`headerModule`, `navList`, `parseBodyBlocks` slug scheme)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`
  (`loadSiteInputs`, chrome.json load + halt style, ctx construction)
- `.claude/skills/dev-render-satellite/templates/context.ts`
- `.claude/skills/dev-render-satellite/templates/styles.ts`
- `.claude/skills/_shared/libraries/chrome-copy.ts` (`sectionRoots`)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Existing pattern to copy: the current `headerModule` variant branches;
  extend them, do not restructure the page assembly.

## 4. Change list and needed interfaces

Files:

- EDIT `templates/context.ts` (`chromePlan` field)
- EDIT `scripts/site-dist.ts` (load + halt + ctx)
- EDIT `scripts/render-page.ts` (markup + ids + script)
- EDIT `templates/styles.ts` (D5 rules)
- EDIT tests/fixtures constructing `PageContext` (grep `chrome:` or
  `PageContext` under `dev-render-satellite/test/`)
- EDIT `SKILL.md`, maybe `kit/quickref.md`

Interfaces (binding):

```ts
PageContext.chromePlan = { headerBehaviour: "pinned"|"pinned-bar"|"static",
  mobileMenu: "drawer"|"overlay"|"sheet" }
```

For pinned-bar the summary/details live in the topbar; the static header
repeats the same nav list markup for the desktop row (one nav per viewport
mode, CSS shows exactly one). Heading ids reuse the `parseBodyBlocks`
lowercase-alnum-dash slug with `-2`, `-3` dedup per page.

Chunks that must land first: none (U1's file shape is copied in this brief).
Paths this unit owns: `.claude/skills/dev-render-satellite/` except
`renderers/`, `test/site-nav-e2e.*`, and `scripts/render-sites.ts` version
line. Shared test resources: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

1. Do not add header_nav variant modules or touch `modules.json`; behaviours
   are not variants. Exception: none.
2. Do not read behaviour/menu from `variant-assignment.json` or let review
   repair change them. Exception: none.
3. Do not use `role="menu"`, a scroll listener, or any JS for opening;
   brief criteria 4-5 forbid them. Exception: none.
4. Do not truncate, shrink, or drop nav labels at any width. Exception: none.
5. Do not freeze a renderer version; U6 owns the freeze. Exception: none.
6. On any conflict between this brief and the plan or live code, return a
   mismatch naming the requirement, the actual code, and the smallest brief
   correction instead of changing scope or an interface. Exception: a revised
   brief from B authorizing the change.

Reasons restated: markup contracts are consumed by U4/U7 browser asserts, so
structure stays exactly as briefed; version freezing is a separate unit;
mismatches go back to B.

## 6. Ordered steps

1. `context.ts` + `site-dist.ts` load/halting for criterion 1; unit-test the
   two halts with fixture site roots (red then green).
2. `render-page.ts` nav-on-all-variants + details + behaviour markup for
   criteria 2-3; assert emitted HTML per variant/behaviour.
3. Heading ids + Escape script for criterion 4; assert ids unique per page and
   script present, small, Escape-only.
4. `styles.ts` for criterion 5; assert each rule string present once.
5. Fix every `PageContext` constructor; full render-test files green
   (criterion 6).
6. Doc lines (criterion 7), grep for `menu` role / scroll listener /
   variant-assignment reads, then section 7 command.

Advisory size: about 8 files, under 24 turns.

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted unit checks during development:

```bash
bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with render tests green and section 7 passing.
Paste command results. Browser-fit proof belongs to U7.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
