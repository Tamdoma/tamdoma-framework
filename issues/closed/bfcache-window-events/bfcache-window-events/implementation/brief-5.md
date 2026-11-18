# Brief 5: remaining fixtures — flip document-bound pageshow/pagehide to window

Worktree: created by A at commit 60faef6376 (bfcache-window-events leaf —
wave 1 landed: Check 23 now fails `document`-bound `pageshow`/`pagehide` in
BaseLayout.astro). Edit only this worktree.

## 1. Goal

Plan D8, keeps criterion 2/3's world green: four fixture layouts still carry
the kit's old `document.` listener lines and now fail the new Check 23 ban.
Move them to `window`.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/scripts/fixtures/raster-gate/project/src/layouts/BaseLayout.astro`:
   `document.addEventListener('pageshow'…)` → `window.addEventListener('pageshow'…)`;
   `document.addEventListener('pagehide'…)` → `window.addEventListener('pagehide'…)`.
   `DOMContentLoaded` stays on `document`.
2. Same two swaps in
   `.claude/skills/dev-build-astro/scripts/fixtures/raster-gate/offer-bound/src/layouts/BaseLayout.astro`.
3. Same in `.claude/hooks/tests/fixtures/deferred-gates-enable/project/src/layouts/BaseLayout.astro`.
4. `.claude/skills/dev-build-astro/test/emdash-kit/site/src/layouts/BaseLayout.astro`:
   its `document.addEventListener("pageshow", …)` and
   `document.addEventListener("pagehide", …)` (double-quoted) move to `window`;
   `DOMContentLoaded` stays on `document`.
5. `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-raster-gate`
   exits 0 in your worktree (the fixture layouts pass the new ban).
6. `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/`
   exits 0 (141 tests at base; layout edit must not break any).
7. `bun test ./.claude/hooks/tests/deferred-gates-enable.test.ts` — pre-existing
   state is 10 pass / 6 fail, all 6 `SITEMAP_FINALIZER_STALE`. After your
   edit it must still be exactly that set: no new failures, none missing.
   Report the failing test names.
8. Nothing else changes — whitespace, comments, other listeners byte-identical.

## 3. Read-first list

- Each of the four fixture BaseLayout files (they are tiny — read whole)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`
  (the ban your edits must satisfy — read the documentBoundEvents block)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

You own exactly these four files:

- `.claude/skills/dev-build-astro/scripts/fixtures/raster-gate/project/src/layouts/BaseLayout.astro`
- `.claude/skills/dev-build-astro/scripts/fixtures/raster-gate/offer-bound/src/layouts/BaseLayout.astro`
- `.claude/hooks/tests/fixtures/deferred-gates-enable/project/src/layouts/BaseLayout.astro`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/layouts/BaseLayout.astro`

Shared test resource: none. Chunks that must land first: wave 1 (on your
HEAD).

## 5. Do-not, reasons and exceptions

- Edit nothing else — no other fixture, no kit file, no checker; anything
  else broken is a mismatch returned to A.
- Do not add/remove listeners — only the binding target changes.
- Do not "fix" the 6 pre-existing deferred-gates failures — they are outside
  this leaf (stale sitemap-finalizer); only your Check-23 exposure matters.
- Write and edit no test — fixture data files change, not test logic; a red
  or wrong expectation is a mismatch.
- Never `git stash`; WIP-commit + `git reset --soft` for set-aside; mismatch
  over scope change; revised brief is the exception.
- Your commit changes files under `test/` and `fixtures/`, so it MUST end
  with one `Test-Change:` trailer line per changed file in the final trailer
  block (all four paths), each citing `brief criterion 2` and a one-line
  reason. Keep trailer lines contiguous.

## 6. Ordered steps

1. Flip raster-gate `project` layout (criterion 1).
2. Flip raster-gate `offer-bound` layout (criterion 2).
3. Flip deferred-gates-enable layout (criterion 3).
4. Flip emdash-kit layout (criterion 4).
5. Run the three Commands checks (criteria 5-7).
6. `git diff` review; commit on the detached HEAD, one commit with the
   `Test-Change:` trailers. Message like
   `fix: fixture layouts bind pageshow/pagehide on window for Check 23`.

Advisory size: 4 files, ~10 line edits, under 15 turns plus test time.

## 7. Commands

    node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-raster-gate
    bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/
    bun test ./.claude/hooks/tests/deferred-gates-enable.test.ts

Run from the worktree root.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
