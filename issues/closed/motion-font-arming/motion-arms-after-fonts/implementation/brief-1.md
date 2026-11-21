# Brief 1: observer port + runtime fixtures (plan D1, D2)

## 1. Goal

Port the locked #776 D1–D3 observer change into the dev-build-astro kit observer and its pinned test copy, plus the two runtime-fixture hunks that keep `initMotion()`'s new promise contract testable. Plan decisions D1 and D2.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` and `.claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/motion-observer.js` are byte-identical to each other after your change and carry: a module-level `initSeq` counter; `teardownMotion()` incrementing `initSeq`; `initMotion()` returning `Promise.resolve()` on the reduced-motion branch (revealing all `[data-animate]` synchronously) and otherwise `document.fonts.ready.then(() => { if (seq === initSeq) armMotion(); })` where `seq` is captured after `teardownMotion()`; `armMotion()` holding the old body minus the reduced-motion branch, with an IntersectionObserver constructed with no options argument.
2. `kit/fixtures/motion-runtime/init-failure.html` awaits both `initMotion()` calls so a deferred throw reaches the catch and sets `window.__initThrew`.
3. `scripts/motion-runtime-fixtures.js` `init-failure` check waits `await page.waitForFunction(() => '__initThrew' in window)` before asserting, and the stale `-10%` rootMargin comment in the `first-paint` fixture check is deleted (nothing else changes).

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/motion-arms-after-fonts-u1/.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` — current file.
- Same path under `test/mpa-navigation/src/scripts/motion-observer.js` — currently byte-identical; stays byte-identical.
- `kit/fixtures/motion-runtime/init-failure.html`, `scripts/motion-runtime-fixtures.js` — small targeted edits.
- The exact upstream diff (authoritative): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/kit/pattern-motion-observer.js .claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/motion-observer.js .claude/skills/dev-build-astro/kit/fixtures/motion-runtime/init-failure.html .claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js`
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Apply the Buffalo diff verbatim to the four owned files (the observer edit is identical in both copies; the resulting files must be byte-identical). Expected observer shape: `initMotion()` calls `teardownMotion()`, reads elements, returns `Promise.resolve()` on reduced motion, else captures `const seq = initSeq` and returns `document.fonts.ready.then(() => { if (seq === initSeq) armMotion(); })`. `armMotion()` is the former body without the reduced-motion early return; observer is `new IntersectionObserver((entries) => { ... })` with no options. `teardownMotion()` gains `initSeq += 1;` as its first line. Keep the `// Arming waits for web fonts...` comment above `initMotion` as in the diff.

Owned paths (you touch nothing else): the four files above. Shared test resource: none. Prerequisite units: none — you are wave 1. Worktree created at commit `9ff40b2b0c`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture expectation or `run.js` — a planned test that is wrong or red returns a mismatch, never a test fix.
- Do not port `verify-first-paint.js`, `post-build-gate.md`, or anything under `route-verdicts` — those belong to unit 2 or sibling leaves.
- Do not touch `dev-create-pitch/kit/*` — its observer is intentionally the older shape (lock D5).
- Do not run `git stash` in any form — worktrees share one stash. To compare against base, read the base file via `git show`.
- To set work aside, commit it as a WIP commit and before returning `git reset --soft 9ff40b2b0c` then make the unit's one returned commit.
- Mismatch return beats scope change: conflicting requirement + evidence + smallest brief correction goes back to A; the exception is a revised brief.

## 6. Ordered steps

1. Read the Buffalo diff for the four files (command in section 3). (~4 files, ~16 turns)
2. Apply it to `kit/pattern-motion-observer.js`; copy the resulting bytes verbatim to `test/mpa-navigation/src/scripts/motion-observer.js` (criteria 1).
3. Apply the two `init-failure.html` `await` edits and the `motion-runtime-fixtures.js` wait + comment removal (criteria 2, 3).
4. `bun install --frozen-lockfile --backend=copyfile` at the worktree root if `node_modules` is absent, then run section 7.
5. Commit all four files in ONE commit `feat(motion-arms-after-fonts): observer arms after fonts settle (D1-D3) + runtime fixture awaits`.

## 7. Commands

Targeted (run in your worktree root):
- `bun run test:sb-motion-astro` — must exit 0 (motion-runtime fixtures incl. init-failure, reduced-motion, stagger, first-paint).
- `bun run validators:verify-motion-vocabulary-fixtures` — must exit 0 (kit shape check accepts the new observer).
- Byte-identity: `cmp -s .claude/skills/dev-build-astro/kit/pattern-motion-observer.js .claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/motion-observer.js && echo identical` — must print `identical`.
- `bun run test:mpa-navigation` — run it; if it goes red, return the failing output (it is slow, ~15 min — still run it once).

Keep command output via `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All four files match the Buffalo diff result; byte-identity confirmed; `test:sb-motion-astro` and the vocabulary validator exit 0; one commit returned. Report the four fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
