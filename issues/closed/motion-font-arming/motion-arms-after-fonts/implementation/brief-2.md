# Brief 2: gate font determinism + re-copy line + remedy row (plan D3, D4, D5)

## 1. Goal

Make `scripts/verify-first-paint.js` pass A deterministic around web fonts (lock D4), print the one re-copy advisory line per the recopy-line fork, and add the matching remedy row to `post-build-gate.md`. Plan decisions D3, D4, D5.

## 2. Numbered acceptance criteria

1. `passA` registers `const domReady = new Promise((resolve) => page.once('domcontentloaded', resolve));` then `await page.route('**/*', async (routeHandler) => { if (routeHandler.request().resourceType() === 'font') await domReady; await routeHandler.fallback(); });` immediately after `const page = await context.newPage();` (before the CDP session), and awaits `await page.evaluate(() => document.fonts.ready);` between `loadRoute(page, url)` and `return page.evaluate(READ_CANDIDATES)`. Keep the two-line comment the Buffalo diff carries above `passA` (fonts held to DOMContentLoaded, cold-cache order, read waits for the swap).
2. Nothing else in `passA`, `passB`, or the route loop changes: no `route-verdicts` import or calls, no `relFor` map, no `toRun`/`reused`/`verdicts.pass`/`verdicts.save`, no parallel worker pool, no `playwrightVersion` import. (Those belong to sibling leaves `first-paint-reuse` and `first-paint-parallel-pairs`.)
3. Re-copy line: in `main()`, after the sentinel check and inside the `findings.length > 0` exit block, when some finding line starts with `FIRST_PAINT_HIDDEN` and `path.join(projectPath, 'src', 'scripts', 'motion-observer.js')` exists and differs in bytes from `path.join(__dirname, '..', 'kit', 'pattern-motion-observer.js')`, print exactly one line to stdout then `return 1`:
   `first-paint: src/scripts/motion-observer.js differs from kit/pattern-motion-observer.js. Re-copy the kit file when the site copy is an unmodified older kit copy (libraries/motion-mount-guide.md)`
   Both `readFileSync` calls guarded so a missing file (either side) prints nothing and never throws. No `FIRST_PAINT_` prefix on this line. No new failing condition.
4. `subroutines/phases/post-build-gate.md` Failure Recovery table gains exactly one row:
   `| Post-build | `FIRST_PAINT_HIDDEN` with a differing `src/scripts/motion-observer.js` | Re-copy `kit/pattern-motion-observer.js` per `libraries/motion-mount-guide.md` when the site copy is an unmodified older kit copy, then rerun the canonical Astro build closure |`

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/motion-arms-after-fonts-u2/.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — `passA` ~line 262, findings tail ~line 510.
- Upstream diff for shape reference (port ONLY the passA hunks and none of the main() verdict/pool hunks): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/scripts/verify-first-paint.js`
- `subroutines/phases/post-build-gate.md` Failure Recovery table at ~line 320 — follow its row format.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`. Shared test resource: none. Prerequisite units: none — wave 1. Worktree created at commit `9ff40b2b0c`.

Interface note: `projectPath` is already computed in `main()` (the resolved project arg); `findings` is the array of finding strings printed during the loop; finding lines are also already `console.log`'d at emit time.

## 5. Do-not, reasons and exceptions

- Do not edit `test/hero-first-paint/run.js` or any test/fixture — planned tests that are wrong or red return a mismatch, never a test fix.
- Do not port route-verdicts or the parallel pool — sibling leaves own them; porting them collides.
- Do not touch `passB`, `READ_CANDIDATES`, `PASS_A_INIT`, `guard`, or the sequential route loop shape.
- Do not run `git stash` — worktrees share one stash; use `git show` for base comparisons.
- To set work aside: WIP commit, then `git reset --soft 9ff40b2b0c` and make one returned commit before finishing.
- Mismatch return beats scope change: the exception is a revised brief from A.

## 6. Ordered steps

1. Read the Buffalo `verify-first-paint.js` diff; extract only the passA hunks (domReady, page.route, fonts.ready) and its comment. (2 files, ~12 turns)
2. Apply to `passA` (criterion 1), verify criterion 2 by `git diff` review.
3. Add the re-copy block at the findings tail (criterion 3).
4. Add the Failure Recovery row (criterion 4).
5. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent; run section 7.
6. ONE commit `feat(motion-arms-after-fonts): first-paint gate holds fonts to DOMContentLoaded + observer re-copy line`.

## 7. Commands

- `bun run test:sb-hero-first-paint` — the whole suite. Expected on this wave's head: still red on `font-shift-old` runs (the kit observer is not updated yet — that is unit 1's half; the old-copy runs should now fail with `FIRST_PAINT_HIDDEN` naming `font-shift-item` at 1440x900 and print the re-copy line once after findings — that IS your new code working). Report which font-shift cases pass/fail exactly.
- `node -e "require('/path/to/scripts/verify-first-paint.js')"` syntax check equivalent: `node --check` is wrong for this file's top-level await-less style — instead run `node .claude/skills/dev-build-astro/scripts/verify-first-paint.js /tmp --dist-root /tmp/nonexistent` and expect `DIST_ROOT_NOT_FOUND` (proves the script parses).

Keep output via `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Font hold + read-wait in place; re-copy line prints under exactly the stated condition; remedy row added; one commit. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
