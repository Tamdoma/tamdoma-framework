# Sub-brief U4 — repair B's three drawer Fixes (F1 focus trap, F2 slide, F3 reduced motion)

Leaf: one-mobile-nav, check.fix repair round. Worktree: `/home/ivan/.akrogon/worktrees/framework/one-mobile-nav-u4` (detached at `87dcef9f56`).

## 1. Goal

Repair the three defects review B proved on the built fixture (evidence: `implementation/check-review-b-drawer-1795505464077-415431.log`), so the already-committed corrected spec (`e2e/mobile-nav.spec.ts`, red at `check-fix-spec-red`) goes green. Product repair only; the spec is locked.

## 2. Numbered acceptance criteria

1. **F1 focus trap**: on the built `/mobile-nav` at 360px, with the drawer open, every Tab and Shift+Tab keeps `document.activeElement` inside `#mobile-nav-panel`; wrap lands first↔last of panel-local focusables.
2. **F2 open slide**: opening plays a real transform slide from the right — computed `transform` transition duration > 0 while open; panel moves leftward to final x (spec samples it). Close still slides out. No `clip-path` mechanism.
3. **F3 reduced motion**: under `prefers-reduced-motion`, the OPEN panel and backdrop both compute `transition-duration: 0s` (the open-state shorthands must not beat the media query).
4. `cmp` kit template vs fixture copy stays byte-equal (KIT_MOBILE_NAV_DRIFT).
5. `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` — all 17 cases pass.
6. Commits on worker HEAD; only files in section 4 touched.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro` — your file; current `<script>` trap at ~392 enumerates `drawer.querySelectorAll` (includes `.menu-btn`); open-state CSS at ~214–229 uses `transform 0s` + `clip-path` wipe; reduced-motion block at ~315 uses class selectors that lose to `#mobile-nav[data-state='open']` specificity.
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mobile-nav.spec.ts` — the corrected, locked spec; read all three repaired cases.
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` — toggle/aria idiom to mirror.
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths only:

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/TypedMobileNav.astro` (re-copy byte-for-byte after the template change)

Planned repair shape (any equivalent that greens the locked spec is acceptable; do not weaken assertions):

- **Structure**: move `.menu-btn` out of `#mobile-nav` (sibling before it), matching the Buffalo source shape — `#mobile-nav` then contains only `[data-nav-backdrop]` + `#mobile-nav-panel`. Keep `data-mobile-nav-ready` guard and the `DOMContentLoaded`/`pageshow` init.
- **Trap**: enumerate `drawerPanel.querySelectorAll('a[href], button, summary')` filtered by `offsetParent !== null` — panel-local only; keep strict first/last `===` wrap logic.
- **Slide**: closed panel `transform: translateX(100%)`, `visibility: hidden`, transitions `transform var(--motion-duration-base,300ms) var(--motion-ease-out)`, `visibility 0s var(--motion-duration-base,300ms)`; open `transform: none`, `visibility: visible`, `transition: transform <base> <ease>, visibility 0s`. Drop `clip-path` entirely.
- **Reduced motion**: prefix selectors with the ID so they beat the open-state shorthand: `#mobile-nav .typed-mobile-nav__backdrop, #mobile-nav .typed-mobile-nav__panel { transition-duration: 0s !important-free }` — prefer specificity (`#mobile-nav …`) over `!important`.
- Keep `aria-expanded`/`aria-controls`/`aria-haspopup` attrs, `data-nav-*` attrs, markers, `body` scroll-lock block, matchMedia(1024px) auto-close, and the same close triggers. `setMenu`'s focus targets: open → `[data-nav-close]`, close → `.menu-btn` (now found via `document.querySelector`, still fine since it left the drawer).

Chunks that must land first: my spec commit `87dcef9f56` (already your HEAD). Shared test resource: mpa-navigation fixture — yours alone. Creation commit: `87dcef9f56`.

## 5. Do-not, reasons and exceptions

- Do not edit `e2e/mobile-nav.spec.ts` or any test — it is locked; if you believe a case is wrong, return a mismatch with evidence instead.
- Do not touch files outside section 4 (docs already describe the slide/trap correctly).
- Never run `git stash`; to set work aside, WIP-commit then `git reset --soft 87dcef9f56` before returning and make the final commit once.
- Return a mismatch (conflict, evidence, smallest correction) rather than widening scope.

## 6. Ordered steps

1. Read the spec's three repaired cases; edit the template (structure + trap + slide + reduced-motion).
2. Byte-copy template → fixture `TypedMobileNav.astro`; `cmp` must exit 0.
3. Run `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` — 17/17.
4. Commit; return commit ID.

Advisory size: 2 files, under 25 turns.

## 7. Commands

- `cmp .claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro .claude/skills/dev-build-astro/test/mpa-navigation/src/components/TypedMobileNav.astro` → 0.
- `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` → all pass.
- Keep output via `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/website-at-source/mobile-drawer/one-mobile-nav --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; `akrogon log <path>` reads it back. If run-check refuses, paste output in your report and say so.

## 8. Done-when, evidence and report

Done when the three red cases are green, suite 17/17, cmp clean, one commit holds the work.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
