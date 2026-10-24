# Brief U4: first-paint verification gate + registry + wiring

Worktree: /home/ivan/.akrogon/worktrees/framework/hero-first-paint-u4
Leaf: hero-first-paint (framework repo)

This unit lands last. The committed test suite
`.claude/skills/dev-build-astro/test/hero-first-paint/run.js` is your contract;
read it first — every case asserts your script's exit code and output.

## 1. Goal

Plan decisions D3, D5, D8: a new blocking dev-build-astro gate
`verify-first-paint.js` proves first-viewport content is visible at first
paint on every built HTML route, registered in `verification-gates.json`,
wired into `post-build-gate.md` docs and `package.json` test scripts.

## 2. Acceptance criteria

1. `scripts/verify-first-paint.js` (ESM `import` syntax — the browser-policy
   scanner only flags `import` forms; a CJS `require('@playwright/test')`
   would bypass the documented-exception machinery):
   - `@playwright/test` loaded lazily (`await import` inside try/catch);
     unresolvable → exit nonzero printing `FIRST_PAINT_PLAYWRIGHT_MISSING`
     and the text `bun install` at the workspace root.
   - Args: `<project_path> --dist-root <path>`; parse with
     `./lib/dist-dir.js` `parseDistRoot` + `assertDistRoot` (CommonJS — use
     `createRequire`), print their `code: message` on error, exit nonzero.
   - Route discovery: walk dist for `*.html`; URL path = `/` + rel path minus
     trailing `index.html` and `.html`; zero routes → `FIRST_PAINT_NO_ROUTES`.
   - Local `node:http` static server on 127.0.0.1 serving dist (MIME map like
     `motion-runtime-fixtures.js`; path traversal guard identical).
   - One `launchTestBrowser(chromium)` per run via
     `../../_shared/libraries/browser-owner/index.mjs` (dynamic `import`);
     launch failure → `FIRST_PAINT_CHROMIUM_MISSING` naming
     `npx playwright install chromium`.
   - Every context: `context.route('**/*', r => r.request().url()` whose host
     is not the server host → `abort()`, else `continue()`); count aborts;
     print `first-paint: blocked N off-host request(s)` when N > 0.
   - Viewports: `mobile` 412x823 deviceScaleFactor 1.75 isMobile true;
     `desktop` 1440x900 dpr 1. Fresh context per route × viewport × pass.
   - Pass A: `context.addInitScript` sets `window.__firstPaintStub = true`
     and replaces `IntersectionObserver` with a no-op class (constructor
     records, observe/unobserve/disconnect no-op); new CDP session sends
     `Animation.enable` then `Animation.setPlaybackRate {playbackRate: 0}`
     BEFORE `goto`; read candidates after `waitUntil:'load'`.
   - Pass B: untouched context; settle = race(all document.getAnimations()
     `.finished` promises, 2000 ms) then +700 ms; read; `mouse.wheel(0,
     innerHeight/4)`; settle; read again.
   - Candidate read (in-page JS): elements intersecting viewport with
     non-zero rect area that carry direct text, match
     `IMG|VIDEO|PICTURE|SVG`, have a `url()` background-image, or carry
     `data-lcp`. For each: a stable DOM-path selector (TAG.classes plus
     nth-of-type when needed to be unique), hidden flag = opacity product
     over self+ancestors is 0 or any computed `visibility` is not `visible`,
     and `hiding` = lowest ancestor (or self) with opacity 0 plus its
     `animationName` when `el.getAnimations()` returns a pending animation,
     else `opacity:0 rule on <selector>`, else `visibility:<v> on <selector>`.
   - Finding: candidate hidden in pass A AND shown (hidden=false) in either
     pass B read → print
     `FIRST_PAINT_HIDDEN:<route>:<viewport>:<selector>:<hiding>` where
     `<viewport>` is the literal `412x823` or `1440x900`.
   - Fail closed: pass A read where `window.__firstPaintStub` is absent →
     `FIRST_PAINT_PASS_A_SENTINEL_MISSING`; pass B where it is present →
     `FIRST_PAINT_PASS_B_SENTINEL_PRESENT`. Both exit nonzero and print no
     pass result.
   - Exit 0 only when every route/viewport/pass ran with no findings and no
     sentinel failures; print a `first-paint: ok`-style success line.
   - The stub file `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`
     may already exist on your worktree (a stub from the sibling unit);
     replace it wholesale.
2. `verification-gates.json`: append gate `first-paint`, `blocking: true`,
   routes `["default","build-verify","page-assembly-finalize"]`, script
   `scripts/verify-first-paint.js`, args `["${project_path}","--dist-root","${dist_root}"]`,
   description covering: two-pass rendered check at 412x823 and 1440x900, one
   `FIRST_PAINT_HIDDEN:<route>:<viewport>:<selector>:<hiding>` finding per
   hidden first-viewport candidate, fail-closed sentinel checks, local-server
   request containment, and the stated coverage note (timer-driven script
   hides and clip/mask/off-screen-transform hides are out of scope).
   `timeout_ms` = `max(60000, ceil(measuredSeconds*3000/10000)*10000)` where
   measuredSeconds is your timed gate run over the built multi-route fixture
   site (the `all`-route dist — no subset) — record routes probed and elapsed
   seconds in your report.
3. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`
   Content Safety bullets: add a `first-paint` line naming what it verifies
   (same shape as sibling bullets).
4. Root `package.json`: `test:sb-hero-first-paint` =
   `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`,
   appended to the `framework:verify:rest-d` command list.
5. `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` exits 0:
   every hidden case reports both viewports with the hiding name, `pass` is
   clean, sentinel/dist-root/zero-routes/playwright-missing/chromium-missing
   cases produce their codes, the external case prints the blocked count,
   and the registry assertion passes.

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` (contract)
- `.claude/skills/dev-build-astro/scripts/verify-404.js` and
  `verify-script-execution.js` (arg/error/exit conventions)
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`
- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js`
  (server + launchTestBrowser pattern)
- `.claude/skills/_shared/libraries/browser-owner/index.mjs`
- `.claude/skills/dev-build-astro/test/hero-first-paint/site/` (fixture pages)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `scripts/verify-first-paint.js` (new or replace stub).
- `.claude/skills/dev-build-astro/verification-gates.json` (append entry).
- `subroutines/phases/post-build-gate.md` (one bullet).
- Root `package.json` (script + rest-d list).
- Consumed upstream (landed before you run): `initMotion()` in
  `kit/pattern-motion-observer.js` reveals in-viewport elements at init
  (your `pass` fixture depends on it); `default-browser-policy.ts` allows
  this script path — ignore it, another unit owns it.
- Shared test resource: none. Owned paths: the four above.

## 5. Do-not, reasons and exceptions

- Do not edit `run.js`, the fixture site, kit files, the observer, or
  `default-browser-policy.ts` — tests and sibling units own them. A planned
  test that is wrong or stays red once your code is correct is a mismatch
  returned to A, never a test fix.
- Do not touch `verify-motion-coverage.js`, `verify-script-execution.js`, or
  `performance-checklist.md` — locked exclusions.
- Do not weaken the sentinel checks, the off-host abort, or the candidate
  rules to make a case pass — those are the criterion.
- Keep the gate's own run time bounded: one browser for the whole run, four
  contexts per route, settle caps as specified.
- Return a mismatch with evidence instead of changing scope; the exception
  is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read run.js end to end; list every asserted string and exit code.
2. Implement the gate script.
3. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
4. Run `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`
   (fixture install + astro build + Chromium — expect minutes) until green.
5. Time one gate run over the un-subset dist (all routes): record routes and
   elapsed; compute `timeout_ms`; write the registry entry.
6. Doc bullet + package.json wiring; re-run run.js to prove the registry
   assertion.
7. Commit on the detached worktree HEAD.

Advisory size: ~4 files plus the gate script; under 30 turns.

## 7. Commands

Targeted test (run with akrogon run-check, cite the `check <label>: <exit>
<path>` line it prints to stderr):

    akrogon run-check --name sb-hero-first-paint -- node .claude/skills/dev-build-astro/test/hero-first-paint/run.js

## 8. Done-when, evidence and report

Test passes; measured `timeout_ms` inputs (route count, elapsed) reported;
commit exists on the detached worktree HEAD; return the commit ID with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
