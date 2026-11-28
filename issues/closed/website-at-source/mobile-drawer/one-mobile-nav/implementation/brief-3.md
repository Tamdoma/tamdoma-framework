# Sub-brief U3 — rewrite `typed-mobile-nav-template.astro` as the verified drawer

Leaf: one-mobile-nav. Unit U3, plan decisions D1–D5/D7. Worktree: `/home/ivan/.akrogon/worktrees/framework/one-mobile-nav-u3` (detached at `e31e288ea15bbc7dd3cade9ad27cfab3a0fecba2`).

## 1. Goal

`kit/typed-mobile-nav-template.astro` becomes the mobile drawer verified on Buffalo Exterminators (#846): backdrop, transform slide from the right, Escape closes, focus trap and focus return, `aria-expanded`, scroll lock, reduced motion, nested `<details>` for sub-menus, `data-nav-panel-type`/`data-nav-panel-label` markers kept. `mobile.strategy` leaves the `NavigationSpec` type. The fixture byte copy in the mpa-navigation test stays byte-equal, and the agent docs describing the old accordion are synced.

## 2. Numbered acceptance criteria

1. The rewritten template emits the DOM contract the committed spec binds: `#mobile-nav[data-state]` root; `.menu-btn[aria-expanded][aria-controls="mobile-nav-panel"][aria-haspopup="dialog"]` toggle; `#mobile-nav-panel[role="dialog"][aria-modal="true"]`; `data-nav-backdrop`; `data-nav-close`; `data-nav-panel-type`/`data-nav-panel-label` on dropdown and mega-menu panel roots.
2. Behavior ported verbatim from the Buffalo `page.js` drawer block (pasted below): `setMenu(open)` sets `data-state`, `aria-expanded`, `document.body.style.overflow`, and focus (→ `[data-nav-close]` on open, → `.menu-btn` on close); close triggers are Escape, backdrop click, `data-nav-close`, and any `a[href]` inside the panel; Tab/Shift+Tab wrap first↔last over visible `a[href], button, summary` in the panel; `matchMedia('(min-width: 1024px)')` auto-closes.
3. Styling is token-driven scoped CSS: no Tailwind classes, no external imports; backdrop `var(--color-overlay, rgb(0 0 0 / .55))`; panel `width: min(85%, 24rem)`, `transform: translateX(100%)` closed → none open, `visibility` gated; transitions on `transform`/`visibility` with `prefers-reduced-motion` killing them; root hidden at `min-width: 1024px`.
4. `src/components/TypedMobileNav.astro` in `test/mpa-navigation` is a byte copy of the new template (the `KIT_MOBILE_NAV_DRIFT` check compares them).
5. Doc syncs: `libraries/typed-nav-rendering.md` "Mobile Contract" describes the drawer; `subroutines/phases/component-build.md` and `subroutines/phases/layouts.md` say "mobile drawer" not "mobile accordion"; `libraries/islands-patterns.md` line ~39 matches (kit inline script, no island).
6. `NavigationSpec` in the template: `mobile?: { items: 'inherit' | NavigationItem[] }` — the `strategy` key and `const strategy = ...` line are gone; `nav.logo?: { src?: string; alt: string; href?: string }` added (drawer brand row renders only when `src` is set).
7. One commit on the worker HEAD contains all edits and nothing else.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro` — your file; keep the item-union types and the nested-`<details>` panel bodies (markers at old lines 90/117).
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` — conventions to mirror: `Props { nav }`, `aria-expanded`/`aria-controls` idiom, inline `<script>` with a `data-*-ready` guard + `DOMContentLoaded`/`pageshow` init, scoped `<style>` with `var(--token, fallback)` and a `prefers-reduced-motion` block.
- `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css` — tokens: `--motion-duration-base: 300ms` (slide), `--motion-ease-out`.
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mobile-nav.spec.ts` — the committed spec your DOM contract must satisfy; read it before writing markup.
- Verified Buffalo source (fetched, behavior to port): `MobileNav.astro` root `<div id="mobile-nav" data-state="closed" class="group/drawer lg:hidden">` with `data-nav-backdrop`, `#mobile-nav-panel` (`role="dialog" aria-modal="true"`), `data-nav-close`; `page.js`: `isOpen()` reads `data-state`, `setMenu(open)` does attributes + `document.body.style.overflow = open ? 'hidden' : ''` + `(open ? drawerPanel.querySelector('[data-nav-close]') : menuBtn).focus()`; `menuBtn.addEventListener('click', setMenu(true))`; drawer `click` → `e.target.closest('[data-nav-close], [data-nav-backdrop], a[href]')` → `setMenu(false)`; document `keydown`: Escape → close; Tab → `drawerPanel.querySelectorAll('a[href], button, summary')` filtered `offsetParent !== null`, wrap first/last; `matchMedia('(min-width: 1024px)')` change → close. `SiteHeader.astro` toggle: `<button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-nav-panel" aria-haspopup="dialog">`.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro` — full rewrite per section 2. Structure: frontmatter types + `mobileItems` resolution (existing line); markup = `.menu-btn` toggle + `#mobile-nav` root containing `[data-nav-backdrop]` + `#mobile-nav-panel` (brand row only when `nav.logo?.src`, close button `data-nav-close`, `<nav>` holding the existing nested-`<details>` item bodies with their markers); one inline `<script>` (the Buffalo port, `data-ready` guard, `DOMContentLoaded`/`pageshow` init); scoped `<style>` per criterion 3.
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/TypedMobileNav.astro` — re-copy the final template text byte-for-byte.
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` — replace the "Mobile Contract" paragraph (~line 61): the template renders one drawer (backdrop, right slide, Escape/focus-trap/focus-return, `aria-expanded`, scroll lock, reduced motion); `<details>` bodies for dropdowns/mega-menus; `mobile.items` `"inherit"` keeps meaning `desktop.items`; no strategy field.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (~line 115), `subroutines/phases/layouts.md` (~line 85), `libraries/islands-patterns.md` (~line 39) — wording: "mobile drawer" via the kit template's inline script; no Svelte island for the drawer.

Chunks that must land first: U2's committed fixture (already on HEAD). Shared test resource: the mpa-navigation fixture — yours alone this wave. Creation commit: `e31e288ea15bbc7dd3cade9ad27cfab3a0fecba2`.

## 5. Do-not, reasons and exceptions

- The drawer body keeps the existing nested-`<details>` rendering and the `data-nav-panel-*` markers verbatim — nav-render-coverage reads them (criterion 3). Exception: none.
- Do not remove `mobile.items` or change item-union semantics; only the `strategy` key dies.
- Do not import site-specific assets (Icon components, library-copy); self-contained component.
- Do not write or edit tests: the committed spec is the criterion proof; if it is wrong or stays red once your implementation is correct, return a mismatch.
- Do not edit files U1 owns (`shared-data-prepass.md`, `contracts.md`, `SKILL.md`, `content-separation-patterns.md`, `run-extract-worker-reads-proof.ts`, `input-verification-prompts.md`, `fail-empty-source/fixture.json`).
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft e31e288ea15bbc7dd3cade9ad27cfab3a0fecba2` and make the unit's returned commit once.
- Return a mismatch (conflicting requirement, actual evidence, smallest brief correction) instead of widening scope.

## 6. Ordered steps

1. Read the spec file and the header template; write the new `typed-mobile-nav-template.astro`. (A1–A3, A6)
2. Byte-copy it into the fixture component; verify `cmp`. (A4)
3. Sync the four docs. (A5)
4. Run the section-7 commands. (A4 stays green; spec goes green on drawer tests)
5. Commit all edits in one commit on the worker HEAD; return the commit ID. (A7)

Advisory size: 5 files, under 40 turns.

## 7. Commands

- `cmp .claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro .claude/skills/dev-build-astro/test/mpa-navigation/src/components/TypedMobileNav.astro` — must exit 0.
- `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` — builds the fixture and runs the committed spec; the 7 `mobile nav drawer` tests must pass and the other specs stay green.
- Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; `akrogon log <path>` reads it back. If `run-check` refuses in this detached worktree, capture the command output in your report instead and say so.

## 8. Done-when, evidence and report

Done when the template is the drawer, the copy is byte-equal, docs are synced, `run-e2e.mjs` passes, and one commit holds the work. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
