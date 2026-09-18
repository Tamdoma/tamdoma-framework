# Brief 3: Documentation conversions

## 1. Goal

Convert every generation instruction, mockup rule, library and checklist that emitted or required the client router to the MPA shape, naming the optional CSS `@view-transition` at-rule and marking client routing out of scope. Plan decision D6.

## 2. Numbered acceptance criteria

1. `subroutines/phases/whole-skill-default.md`: :756 mount instruction uses `DOMContentLoaded`/`pageshow`-persisted init and `pagehide` teardown; :999-1016 Phase 8 layout example has no `ViewTransitions` import/emission; :1548 table entry says MPA layout (no ViewTransitions).
2. `subroutines/phases/build-mockup.md`: :23 purpose text, :53, and :82 checklist no longer describe/require the `DOMContentLoaded`→`astro:page-load` bridge or "client router omitted" as a mockup-only difference; mockup build is router-free by construction; the `MOCKUP_ROUTER_EMISSION` failure row stays accurate (router OR bridge emission).
3. `subroutines/phases/verification-gates.md` :486-505: inline-script requirements use `DOMContentLoaded` + `pageshow`-persisted, not `astro:page-load`.
4. `libraries/performance-checklist.md`: :448-473 View Transitions section replaced with the optional CSS `@view-transition { navigation: auto }` at-rule + reduced-motion opt-out; :544 and :621-630 ClientRouter network-chain references rewritten for MPA (no ClientRouter in the chain).
5. `libraries/astro-syntax-quickref.md`: :272-278 ViewTransitions example removed/replaced with CSS at-rule; :313 `fade`/`slide` helper import kept (non-router helpers are allowed); :341 lifecycle-events example uses `DOMContentLoaded`/`pageshow`.
6. `libraries/motion-mount-guide.md` :20-37: mount contract uses `DOMContentLoaded` init, `pageshow`-persisted re-run, `pagehide` teardown; routerless-bridge paragraph removed.
7. `libraries/typed-nav-rendering.md` :55: init on `DOMContentLoaded` + `pageshow`-persisted.
8. `libraries/view-transitions-guide.md`: rewritten — the guide now documents the optional CSS `@view-transition { navigation: auto }` at-rule for cross-document transitions with a `prefers-reduced-motion` opt-out, states client routing (`<ClientRouter />`/`ViewTransitions`) is out of scope for generated sites, and keeps the inline-script compliance section converted to the D1 listener contract. Router-only directives (`transition:persist`, `transition:animate`, `transition:name`, `astro:*` lifecycle events) are removed or marked router-only.
9. No remaining `astro:page-load`, `astro:before-swap`, `<ViewTransitions />`, `<ClientRouter />`, or `enableViewTransitions` references in the eight files except where explicitly marked router-only/out-of-scope.

## 3. Read-first list

- Each target file at the cited lines (read surrounding context before editing)
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — live MPA shape post-brief-1
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

The MPA contract to write into docs: `init()` on `DOMContentLoaded`; re-run on `pageshow` when `event.persisted`; teardown on `pagehide`; no `astro:page-load`/`astro:before-swap`; optional CSS `@view-transition { navigation: auto }` with `@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none } }` opt-out; client routing out of scope.

## 5. Do-not, reasons and exceptions

- Do not touch `.astro`, `.js`, `.ts`, `.cjs`, `.mjs` files — briefs 1/2/5 own code.
- Do not touch `subroutines/analytics/*.md` or `arch-create-analytics-config/` — brief 4 owns them.
- Do not delete `libraries/view-transitions-guide.md` — it is rewritten, not removed; other docs link to it.
- Do not document an SPA opt-in — foreclosed by the locked design.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from B authorizing that change.

Restated: only the eight named `.md` files; conflicts return as mismatch.

## 6. Ordered steps

1. `whole-skill-default.md` three sites. Criteria 1.
2. `build-mockup.md` three sites. Criterion 2.
3. `verification-gates.md` script rules. Criterion 3.
4. `performance-checklist.md`, `astro-syntax-quickref.md`. Criteria 4, 5.
5. `motion-mount-guide.md`, `typed-nav-rendering.md`. Criteria 6, 7.
6. `view-transitions-guide.md` rewrite. Criterion 8.
7. Grep the eight files for leftover router references; fix stragglers. Criterion 9.
8. Run the commands in section 7.

Advisory size: 8 files, under 35 turns.

## 7. Commands

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
grep -rn "astro:page-load\|astro:before-swap\|ViewTransitions\|ClientRouter\|enableViewTransitions" .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md .claude/skills/dev-build-astro/subroutines/phases/build-mockup.md .claude/skills/dev-build-astro/subroutines/phases/verification-gates.md .claude/skills/dev-build-astro/libraries/performance-checklist.md .claude/skills/dev-build-astro/libraries/astro-syntax-quickref.md .claude/skills/dev-build-astro/libraries/motion-mount-guide.md .claude/skills/dev-build-astro/libraries/typed-nav-rendering.md .claude/skills/dev-build-astro/libraries/view-transitions-guide.md
```
(grep must return only explicitly-marked router-only/out-of-scope mentions)

## 8. Done-when, evidence and report

All nine criteria hold; grep output pasted; `hooks:parity` and `contracts:verify` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
