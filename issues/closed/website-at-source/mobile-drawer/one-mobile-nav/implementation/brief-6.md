# Sub-brief U6 — repair B's round-3 Fix F5 (remove scroll API overrides)

Leaf: one-mobile-nav, check.fix round 3. Worktree: `/home/ivan/.akrogon/worktrees/framework/one-mobile-nav-u6` (detached at `42f8d1fa7a`).

## 1. Goal

Remove the `window.scrollTo`/`scroll`/`scrollBy` overrides added in the last repair. B proved they replay scroll requests made during the lock on close (y=0 → jumps to 500 after dismissal; evidence: `implementation/check-recheck2-b-drawer-1795509592024-2806014.log`). The plan's scroll-lock criterion defines the request during lock as a no-op — `position: fixed` on the body already blocks the scroll; the stubs add a deferred-apply defect on top.

## 2. Numbered acceptance criteria

1. No `window.scroll*` assignment anywhere in the template (the natives are never replaced).
2. The saved `lockedScrollY` is captured once at open and restored on close; the `if (open === isOpen()) return;` guard stays.
3. `focus({ preventScroll: true })` stays on the focus-return line.
4. `cmp` kit template vs fixture `TypedMobileNav.astro` byte-equal.
5. `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` — 17/17 (backdrop case expects scrollY restored to 420; scroll-lock case expects 0 after Escape dismissal).
6. One commit on worker HEAD; only the two files in section 4.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro` — `setMenu` at ~line 352; the `nativeScrollTo`/`nativeScroll`/`nativeScrollBy` captures and the two stub assignments inside `if (open)` / `else` are what to remove; keep `lockedScrollY = window.scrollY` on open and the plain `window.scrollTo(0, lockedScrollY)` restore on close.
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mobile-nav.spec.ts` — locked; cases ~82 (backdrop + restore) and ~140 (scroll-lock through dismissal).
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths only:

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/TypedMobileNav.astro` (byte re-copy)

Required repair: delete `nativeScrollTo`/`nativeScroll`/`nativeScrollBy` consts, both stub assignments (`window.scrollTo = window.scroll = …` and `window.scrollBy = …`), and the reinstall block (`window.scrollTo = nativeScrollTo; …`); restore calls the plain `window.scrollTo(0, lockedScrollY)`. Keep the idempotent guard, `preventScroll` focus, every other behavior.

Chunks that must land first: spec correction `42f8d1fa7a` (your HEAD). Shared resource: fixture — yours alone. Creation commit: `42f8d1fa7a`.

## 5. Do-not, reasons and exceptions

- Do not edit `e2e/mobile-nav.spec.ts` or any test — locked; mismatch with evidence instead.
- Do not touch files outside section 4; keep the fix minimal (removal over addition).
- Never run `git stash`; WIP-commit then `git reset --soft 42f8d1fa7a` before returning, one final commit.
- Return a mismatch rather than widening scope.

## 6. Ordered steps

1. Remove the overrides per section 4.
2. Byte-copy template → fixture; `cmp` exits 0.
3. Run `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` — 17/17.
4. Commit; return commit ID.

Advisory size: 2 files, under 15 turns.

## 7. Commands

- `cmp .claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro .claude/skills/dev-build-astro/test/mpa-navigation/src/components/TypedMobileNav.astro` → 0.
- `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` → all pass.
- Keep output via `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/website-at-source/mobile-drawer/one-mobile-nav --name <label> -- <cmd>`; cite `check <label>:` lines. If run-check refuses, paste output in the report.

## 8. Done-when, evidence and report

Done when overrides are gone, suite 17/17, cmp clean, one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
