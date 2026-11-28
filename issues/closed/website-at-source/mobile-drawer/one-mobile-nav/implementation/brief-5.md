# Sub-brief U5 — repair B's round-2 Fixes (F1 opener placement, F4 backdrop interception)

Leaf: one-mobile-nav, check.fix round 2. Worktree: `/home/ivan/.akrogon/worktrees/framework/one-mobile-nav-u5` (detached at `ef383c0f7a`).

## 1. Goal

Repair the two defects review B reproduced on the current head `e59bd0005` (evidence: `implementation/check-recheck-b-drawer-1795508650385-2300212.log`) so the corrected locked spec goes green:

- **F1**: `.menu-btn` nested in `#mobile-nav-panel` with `right:100%` positioning means the toggle still receives Tab focus (it renders in the backdrop strip) and the dialog scope is a DOM trick.
- **F4**: the parked toggle intercepts the top-strip backdrop click (hit test finds it above the backdrop), and re-entering `setMenu(true)` while open zeroes `lockedScrollY`, losing the user's scroll position on close.

## 2. Numbered acceptance criteria

1. `.menu-btn` is a sibling outside `#mobile-nav` entirely (Buffalo shape: the toggle lives beside the drawer, not inside it or its panel). The drawer init binds it via `document.querySelector('.menu-btn')`.
2. Shift+Tab on `[data-nav-close]` focuses the last panel item (`a[href="/"]` Home); Tab on Home focuses `[data-nav-close]` — real key presses, no element outside `#mobile-nav-panel` ever holds focus while open.
3. A real pointer click at (30,16) on the exposed backdrop closes the drawer, returns focus to `.menu-btn`, and restores `scrollY` to its pre-open value (420 in the case).
4. `setMenu(open)` is idempotent: calling `setMenu(true)` while already open is a no-op (cannot clobber `lockedScrollY`); same for `setMenu(false)` while closed.
5. `cmp` kit template vs fixture `TypedMobileNav.astro` byte-equal; `run-e2e.mjs` 17/17.
6. Commits on worker HEAD; only the two files in section 4.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro` — `.menu-btn` is currently the last child of `#mobile-nav-panel` with `position:absolute; right:100%; visibility:visible`; `setMenu` at ~line 352 has no open-state guard.
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mobile-nav.spec.ts` — locked; cases at ~line 82 (backdrop strip click + scroll restore) and ~99 (endpoint wraps).
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths only:

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/TypedMobileNav.astro` (byte re-copy)

Required repair shape:

- Move `.menu-btn` out of `#mobile-nav` to be its sibling (immediately before it in document order). Remove its `position:absolute; top:0; right:100%; visibility:visible` rules — back to normal flow. `#mobile-nav` keeps `[data-nav-backdrop]` + `#mobile-nav-panel` only.
- In `setMenu`, add the idempotent guard first: `if (open === isOpen()) return;`.
- Keep everything else: trap over `drawerPanel` focusables, transform slide, `#mobile-nav[data-state]` reduced-motion selectors, close triggers, focus targets (open → `[data-nav-close]`, close → `.menu-btn`), `matchMedia` auto-close, `data-mobile-nav-ready` guard.
- `document.querySelector('.menu-btn')` is correct now that the button is outside the drawer.

Chunks that must land first: spec correction commit `ef383c0f7a` (your HEAD). Shared resource: fixture — yours alone. Creation commit: `ef383c0f7a`.

## 5. Do-not, reasons and exceptions

- Do not edit `e2e/mobile-nav.spec.ts` or any test — locked; return a mismatch with evidence if a case seems wrong.
- Do not touch files outside section 4.
- Never run `git stash`; WIP-commit then `git reset --soft ef383c0f7a` before returning, one final commit.
- Return a mismatch rather than widening scope.

## 6. Ordered steps

1. Move `.menu-btn` out of `#mobile-nav`, remove its parked positioning, add the `setMenu` idempotent guard.
2. Byte-copy template → fixture; `cmp` exits 0.
3. Run `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` — 17/17.
4. Commit; return commit ID.

Advisory size: 2 files, under 20 turns.

## 7. Commands

- `cmp .claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro .claude/skills/dev-build-astro/test/mpa-navigation/src/components/TypedMobileNav.astro` → 0.
- `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` → all pass.
- Keep output via `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/website-at-source/mobile-drawer/one-mobile-nav --name <label> -- <cmd>`; cite `check <label>:` lines. If run-check refuses, paste output in the report.

## 8. Done-when, evidence and report

Done when both red cases are green, suite 17/17, cmp clean, one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
