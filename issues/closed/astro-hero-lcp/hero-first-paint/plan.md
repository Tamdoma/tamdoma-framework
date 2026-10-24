# Plan: hero-first-paint

Debate is off (`debate: "no"`): direct synthesis from brief and locked design. No
credentials named by the design; `env_names` is empty, so no `Missing:` blocker
applies.

## Decisions

- D1: Kit observer. In `initMotion()`, each `[data-animate]` element is classified
  before arming via a new helper `intersectsViewport(element)`:
  `getBoundingClientRect()` vs `window.innerWidth`/`innerHeight`, strict positive
  overlap on both axes. Intersecting elements get `revealElement` only: no
  `data-motion-armed`, no `--motion-delay`, no `observe`. Non-intersecting
  elements arm as today; the stagger index stays the element's index in the full
  `[data-animate]` NodeList, so below-fold delays keep the document-order step.
  `revealElement`, `matchMedia`, `querySelectorAll(motionSelector)` and the
  `--motion-delay`/`setProperty` call keep verbatim AST shapes so
  `extractObserverContract()` reports no drift. The dev-create-pitch copy is
  untouched; the copies diverge here and no test asserts parity.
- D2: Kit fixtures. `stagger.html` moves its four armed elements below a
  `height:150vh` spacer and gains scroll assertions: at load each is armed,
  opacity `0`, `transform` still `translateY(30px)`; scrolling the first armed
  element into view yields opacity `1`. Delays stay `0ms,40ms,80ms,250ms`
  (document-order indices 0-3 unchanged; `data-delay` kept verbatim). A new
  `first-paint.html` fixture proves criterion 1: an in-viewport
  `data-animate="fade-up"` hero is `motion-visible`, computed opacity `1`,
  transform `none`, never carries `data-motion-armed`; a below-fold element arms
  with opacity `0` until a scroll reveals it to `1`. Shared
  `motion-runtime-fixtures.js` gains a `skills` filter per fixture
  (`first-paint` runs only for `dev-build-astro`); a required fixture HTML file
  that is absent fails loudly instead of 404. Pitch fixture files unchanged;
  pitch's runner skips `first-paint` by the skill filter.
- D3: Gate `scripts/verify-first-paint.js` (CJS, `verify-` prefix like
  siblings). Args `${project_path} --dist-root ${dist_root}` parsed through
  `lib/dist-dir.js` `parseDistRoot`/`assertDistRoot` exactly as
  `verify-script-execution.js`; its error codes pass through printed. Route
  discovery: walk the dist root for `*.html`; URL path is `/` + relative path
  minus a trailing `index.html`; zero routes exits 1 `FIRST_PAINT_NO_ROUTES`.
  Server: local `http` static server on `127.0.0.1` (MIME map pattern from
  `motion-runtime-fixtures.js`). Browser: one `launchTestBrowser(chromium)` per
  run via `_shared/libraries/browser-owner`; fresh context per
  route/viewport/pass so pass A's init script and pass B stay isolated; four
  contexts per route total. `context.route('**/*')` aborts every request whose
  URL host is not the local server host; the abort count is printed when > 0.
  Viewports: `mobile 412x823 dpr 1.75 isMobile:true` and `desktop 1440x900 dpr 1`.
  Pass A: `context.addInitScript` installs a no-op `IntersectionObserver`
  constructor (records targets, never fires, has `observe`/`unobserve`/
  `disconnect`) and sets `window.__firstPaintStub = true`; a CDP session sends
  `Animation.enable` then `Animation.setPlaybackRate {playbackRate: 0}` before
  `goto`; candidates read after `load`. Pass B: untouched fresh context;
  settle = `Promise.race` of all `document.getAnimations()` `.finished` capped
  at 2 s, then +700 ms; read, `mouse.wheel(0, innerHeight/4)`, settle, read.
  Candidates: elements intersecting the viewport with non-zero area that carry
  direct text, match `img|video|picture|svg`, have a `url()` background-image,
  or carry `data-lcp`. Hidden: product of computed opacity over the element and
  its ancestors is `0`, or any computed `visibility` is not `visible`. Finding:
  candidate hidden in pass A and shown (hidden = false) in either pass B read.
  Each finding prints
  `FIRST_PAINT_HIDDEN:<route>:<viewport>:<selector>:<hiding>` where `<selector>`
  is a DOM path (`TAG.cls` + `nth-of-type` when ambiguous) and `<hiding>` names
  the lowest ancestor with opacity 0 plus its pending `animationName` when
  `el.getAnimations()` has one, else `opacity:0 rule on <selector>`, or
  `visibility:<value> on <selector>`. Sentinel checks: pass A read with the
  sentinel absent fails `FIRST_PAINT_PASS_A_SENTINEL_MISSING`; pass B with it
  present fails `FIRST_PAINT_PASS_B_SENTINEL_PRESENT`; both exit non-zero and
  report no pass. `@playwright/test` is imported lazily (`await import`
  inside try/catch, never a top-level import that would crash first) and an
  unresolvable import exits `FIRST_PAINT_PLAYWRIGHT_MISSING` naming `bun
  install` at the workspace root;
  `launchTestBrowser` failure exits `FIRST_PAINT_CHROMIUM_MISSING` naming
  `npx playwright install chromium`. Coverage note printed in the gate's
  description: timer-driven script hides and clip, mask, or off-screen
  transform hides are out of scope (design Q2).
- D4: Gate tests at `test/hero-first-paint/` mirroring `mpa-navigation`:
  `run.js` copies the fixture `site/` through `createFixtureRoot`, runs
  `bunx astro build` (real build, `build-origin.cjs` integration copied from
  `mpa-navigation`), then builds per-case dist subsets by copying `dist/` and
  deleting unwanted route HTML (`assertDistRoot` compares `build_id` only, so
  the project's `.build-published.json` stays valid for every subset). The
  fixture site is a minimal committed Astro project (`package.json` +
  `bun.lock`, `astro.config.mjs`, `src/pages/*`) with routes: `pass`
  (visible text, kit `data-animate` hero via runtime-copied kit files, a closed
  drawer at opacity 0 + visibility hidden, below-fold `data-animate`),
  `hidden-reveal` (`.reveal` + page IO), `hidden-keyframe-delay` (ancestor
  `animation: fade .8s ease .5s both`), `hidden-keyframe-nofill`
  (`animation: fade .15s`), `hidden-bg` (block whose only content is a `url()`
  background with `animation ... both`), `hidden-scroll-io` (`.reveal` at the
  bottom edge revealed only by the quarter scroll via `rootMargin:0px 0px -40%`),
  `sentinel-kill` (deletes `window.__firstPaintStub`), `sentinel-fake` (sets it),
  `external` (off-host `img` request). Kit `pattern-motion-observer.js` and
  `pattern-motion-styles.css` are copied into `site/public/motion/` at run time
  from the live kit dir (gitignored, never committed copies). `run.js` spawns
  the gate per case and asserts exit codes and finding lines. `run.js` also
  reads `verification-gates.json` and asserts the `first-paint` entry
  (blocking, the three routes, args shape) — no hand-copied list elsewhere.
- D5: Registry entry `first-paint`, last in `verification-gates.json`:
  `blocking: true`, routes `default`, `build-verify`, `page-assembly-finalize`,
  args `["${project_path}", "--dist-root", "${dist_root}"]`,
  `timeout_ms = max(60000, ceil(measured_seconds*3000/10000)*10000)` (3x a
  measured run over the built multi-route fixture site, recorded in the
  implementation report with route count and elapsed). Compatible with
  `runVerificationGates`: `spawnSync(process.execPath, [script, ...args])`,
  cwd repo root, exit 0/1 semantics.
- D6: Documented exception + policy reporting. `browser-default.md`
  "Documented Exceptions" gains a `Hero first-paint gate` entry: surface
  `dev-build-astro/scripts/verify-first-paint.js`; reason — the connector op
  surface has no pre-page-script hook and no animation playback control, and a
  server-injected stub is blocked by hashed page CSP; return path — when
  blepsis offers an init-script op and animation playback control through the
  connector, the gate migrates and the exception retires; review date — next
  blepsis connector release or 2027-10-21, whichever is first.
  `default-browser-policy.ts` gains `verify-first-paint.js` in
  `ALLOWLIST_PATHS` with a comment citing the doc entry, plus a
  `SANCTIONED_EXCEPTIONS` const (`path -> doc anchor`) and a `sanctioned`
  array on the result listing allowlisted paths that carry a documented
  exception, with the summary sentence naming them and pointing at
  `browser-default.md#documented-exceptions`. Other allowlist mechanics and
  classification are unchanged. The doc's "Verifier Overview" bullet gains one
  clause: sanctioned exceptions are named in scan output.
- D7: `motion-reference.md` edits only "Staggered reveals" and "Masked line
  reveal": each states hero and first-viewport content uses transform-only
  motion with opacity held at `1`, and the hidden-start examples are marked as
  below-fold content only. Normative text stays in `performance-checklist.md`
  Rules 2 and 5; `design-create-components` unchanged.
- D8: Docs wiring: `post-build-gate.md` Content Safety bullets gain a
  `first-paint` line; `package.json` gains `test:sb-hero-first-paint` =
  `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` appended
  to `framework:verify:rest-d`.

## Read-first

- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`
- `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css`
- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` and
  `kit/fixtures/motion-runtime/`
- `.claude/skills/dev-build-astro/scripts/verify-404.js`,
  `verify-script-execution.js`, `scripts/lib/dist-dir.js`
- `.claude/skills/dev-build-astro/test/mpa-navigation/` (fixture shape,
  `build-origin.cjs`, `run.js`)
- `.claude/skills/_shared/libraries/browser-owner/index.mjs`,
  `_shared/libraries/fixture-install/index.mjs`,
  `_shared/libraries/motion-vocabulary/index.js` `extractObserverContract`
- `.claude/hooks/infrastructure/default-browser-policy.ts`,
  `.claude/docs/browser-default.md`,
  `.claude/hooks/tests/default-browser-policy.test.ts`
- `.claude/hooks/posttool/skill-completion.ts` `runVerificationGates`/
  `resolveGateArg`
- `.claude/skills/design-create-mockup/libraries/motion-reference.md`
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`
- Recorded probe: `issues/chart/astro-hero-lcp/forks/hero-first-paint.md`
  (two-pass proof on real Chromium)

## Waves

### Wave 1

- U1 docs `motion-reference.md` two sections per D7. Owned:
  `.claude/skills/design-create-mockup/libraries/motion-reference.md`.
  Tests: `motion-reference.test.mjs` (planned, red).
- U2 policy + exception: `default-browser-policy.ts` (`ALLOWLIST_PATHS` entry
  with comment, `SANCTIONED_EXCEPTIONS`, `sanctioned` result field, summary
  line) and `browser-default.md` entry + verifier bullet per D6. Owned:
  `.claude/hooks/infrastructure/default-browser-policy.ts`,
  `.claude/docs/browser-default.md`. Tests: `default-browser-policy.test.ts`
  (planned, red). No dependency in this wave.
- U3 kit runtime: `initMotion()` per D1, `stagger.html` + new `first-paint.html`
  + `motion-runtime-fixtures.js` skill filter per D2. Owned:
  `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`,
  `.claude/skills/dev-build-astro/kit/fixtures/motion-runtime/stagger.html`,
  `.../first-paint.html`,
  `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js`.
  Tests: `test:sb-motion-astro` (existing, red). No dependency in this wave.

### Wave 2

- U4 gate + fixture site + registry + wiring: `verify-first-paint.js` per D3,
  `test/hero-first-paint/` implementation per D4 (kit copies stay runtime-only),
  `verification-gates.json` entry per D5, `post-build-gate.md` bullet and
  `package.json` scripts per D8, measured `timeout_ms` recorded in
  `implementation/report.md`. Depends on U2 (the script is flagged by the
  policy until the allowlist lands) and U3 (the `pass` fixture asserts the
  final observer behavior). Tests: `test:sb-hero-first-paint` (planned, red).

## Criterion proofs

| # | Observation and boundary | Before → after | Product failure caught | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | `first-paint`/`stagger` runtime fixtures in real Chromium: computed opacity/transform/armed state at `initMotion()` return and after scroll | armed+hidden hero → revealed hero; below-fold still arms | hero content hidden from first paint on kit sites | `akrogon run-check --name sb-motion-astro -- node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js --self-test` (same as `test:sb-motion-astro`) | seconds | observer, styles, or `motion-runtime*` files change |
| 2 | Gate exit + finding lines per hidden case at both viewports over the built fixture site | no gate → each case flagged with route/viewport/selector/hiding | a hidden first-viewport candidate ships | `akrogon run-check --name sb-hero-first-paint -- node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` (same as `test:sb-hero-first-paint`) | minutes (fixture install + astro build + Chromium) | gate script, fixture site, or dist-dir helper changes |
| 3 | Gate exit 0 on the `pass` case (visible text, kit hero, closed drawer, below-fold reveal) | no gate → clean pass | false positive blocking a healthy build | same command as #2 | minutes | same |
| 4 | Distinct exits for missing `@playwright/test` (script + deps mirrored outside the repo), Chromium launch failure (`PLAYWRIGHT_BROWSERS_PATH` to an empty dir), bad dist root, zero routes, sentinel A absent, sentinel B present | no gate → `FIRST_PAINT_PLAYWRIGHT_MISSING`, `FIRST_PAINT_CHROMIUM_MISSING`, `DIST_ROOT_*`, `FIRST_PAINT_NO_ROUTES`, `FIRST_PAINT_PASS_A_SENTINEL_MISSING`, `FIRST_PAINT_PASS_B_SENTINEL_PRESENT` | silent or confusing gate failure modes | same command as #2 | minutes | same |
| 5 | Off-host `img` request aborted; gate prints the blocked count, local server sees no leak | no abort → `first-paint: blocked N off-host request(s)` with N >= 1 | a gate run touching the network | same command as #2 | minutes | route handler changes |
| 6 | `verification-gates.json` read back: entry present, blocking, three routes, args `${project_path} --dist-root ${dist_root}`, `timeout_ms` from measured run | absent → entry verified | gate never runs on consumer builds | same command as #2 | seconds inside run | registry edit |
| 7 | Live scan result: gate path allowlisted, `sanctioned` names it, summary points at `browser-default.md`; a synthetic playwright file still violates | unlisted/unnamed → listed and named | silent bypass becoming a second standard | `akrogon run-check --name browser-policy -- bun test ./.claude/hooks/tests/default-browser-policy.test.ts` | seconds | policy scanner, allowlist, or doc entry changes |
| 8 | `motion-reference.md` sections parsed: no hidden-start example on first-viewport content; transform-only + opacity 1 guidance present | teaches hidden start → teaches first-viewport-safe motion | mockup guidance regenerating the LCP bug | same command as #2 (case inside `run.js` asserts both sections) | seconds | the two sections change |

No `merge_checks`-level additions; the brief names no whole-run criterion.

## Planned tests (written and committed red before product code)

- `.claude/skills/dev-build-astro/kit/fixtures/motion-runtime/first-paint.html`
  (new) + `stagger.html` rework + `motion-runtime-fixtures.js` skill filter and
  new check (shared runner file, counts as test surface) → criterion 1.
- `.claude/skills/dev-build-astro/test/hero-first-paint/` (new): `run.js`,
  `site/` fixture project, `.gitignore` for runtime kit copies → criteria 2-6, 8.
- `.claude/hooks/tests/default-browser-policy.test.ts` new cases → criterion 7
  (commit carries `Test-Change:` trailer).
- `.claude/skills/design-create-mockup/test/motion-reference.test.mjs` (new) →
  criterion 8 case also exercised from `run.js`; keep one owner: the doc
  assertion lives in `motion-reference.test.mjs` only, `run.js` does not
  duplicate it.

Red record (each run through `akrogon run-check`; logs under
`implementation/`):

- criterion 1: red — `check sb-motion-astro: 1`
  `implementation/check-sb-motion-astro-1792611170256-1005379.log`:
  `[FAIL] motion-runtime/first-paint: in-viewport element must never be armed`.
- criteria 2-6: red — `check sb-hero-first-paint: 1`
  `implementation/check-sb-hero-first-paint-1792611196867-1006376.log`: every
  gate case fails with `MODULE_NOT_FOUND` for `verify-first-paint.js`
  (missing behavior).
- criterion 7: red — `check browser-policy: 1`
  `implementation/check-browser-policy-1792611191464-1006148.log`:
  `(fail) hero-first-paint gate is allowlisted and reported as a sanctioned
  exception`; the copycat and zero-violations tests already pass.
- criterion 8: red — `check motion-reference: 1`
  `implementation/check-motion-reference-1792611176309-1005943.log`: both
  sections still carry `opacity: 0` and no first-viewport guidance.

## Open-for-the-plan resolutions

- Fixture armed elements sit below a `150vh` spacer; the scroll uses
  `locator.scrollIntoViewIfNeeded()` then waits for opacity `1` (transition
  ~600 ms + delay). Delays keep document-order indices.
- `extractObserverContract`: `querySelectorAll`, `classList.add`,
  `matchMedia`, and the `--motion-delay` `setProperty` shapes are preserved
  verbatim; verified during implementation by running `test:sb-motion-astro`
  static fixtures.
- Gate args/exit/timeout compatible with `runVerificationGates` (D5): plain
  script path under the skill, exit-code semantics, `timeout_ms` number.
- Pass B settle bound: animation `finished` race capped at 2 s plus 700 ms —
  matches the recorded probe.
- Total time per route: one browser for the whole run, four short-lived
  contexts per route (mobile A/B, desktop A/B).

## Notes

- Brief/design disagreement: none found. Standing dissent (B R1, R2, R4;
  C component-stage strip) is recorded in the fork and not reopened.
- `performance-checklist.md` and `design-create-components` are explicitly out
  of scope; `dev-create-pitch` kit copy is untouched and diverges here.

## Implementation notes (2026-10-21)

- `init-failure.html` also gains the 150vh spacer (committed with the test
  files): under the new observer, top-of-viewport elements are revealed before
  `observe()` runs, so the sabotage path would never execute. The spacer keeps
  the mid-arm failure meaningful.
- `test:sb-motion-astro` is the same invocation as the criterion-1 proof
  command (`node .../verify-motion-coverage.js --self-test`).
- Criterion-7 test contract: `scanDefaultBrowserPolicy` returns
  `sanctioned: { filePath, doc }[]` where `doc` is
  `.claude/docs/browser-default.md#documented-exceptions`, and `summary`
  contains the gate script path.
- The gate test runner `run.js` is CJS (`node`) while the gate script itself
  is ESM `import` (D3); the gate script name stays `verify-first-paint.js`
  because Node 26 + Bun both run ESM `.js` and every sibling gate shares the
  extension.
- A worker worktree must run `bun install --frozen-lockfile --backend=copyfile`
  before its targeted tests (repo `setup`).
