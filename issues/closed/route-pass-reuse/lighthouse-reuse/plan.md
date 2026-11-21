# Plan: lighthouse-reuse

Serial-solo run: one cohesive change — the reuse hunk plus the exported
sampled-page loop in one gate script, its test file and one description
field — so A implements it directly, no workers.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (gate script; the loop that moves)
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` (sibling port already on main; reuse block and failed-route semantics to mirror)
- `.claude/skills/_shared/libraries/route-verdicts/index.cjs` + `index.d.cts` (consumed helper from `first-paint-reuse`; `openRouteVerdicts`, `key()`)
- `.claude/skills/_shared/libraries/static-http.mjs` (imports `integrations/lens/mockup-types.ts` line 21; `dependsOn` member per C4)
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (`parseDistRoot`, `assertDistRoot`; `dependsOn` member)
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` (reuse cases added; fixtures `lighthouse-floor/pass-index.json`, `below-floor-index.json`)
- `.claude/skills/dev-build-astro/verification-gates.json` (lighthouse-floor description)
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` lines 355–410 (mirror-of-checker pattern for editing `dependsOn` members off-checkout)
- Buffalo Exterminators `f772a0b07`, `git show f772a0b07 -- .claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (source hunk, read-only)
- `package.json` (`test:lighthouse-floor` line 121, `test:route-verdicts` line 28, `framework:verify:rest-d` membership line 228)

## Decisions

- **D1** Extract the whole sampled-page measurement sequence into exported `runSampledPages(opts)`. `opts`: `{ projectPath, distRoot, selected, runPage, lighthouseVersion, chromeVersion }`; return `{ code, ran, reused }`. `selected` is main's `selectPages` result so the sampler `lighthouse-family-sample` lands on feeds reuse unchanged (design interface note).
- **D2** `runPage` owns the launch *and* the report read: called once per attempted run as `runPage({ url })`, returns `{ error, status, stdout, stderr, report }` where `report` is the parsed LHR. The real implementation wraps `runLighthouse(cliPath, url, reportPath, chromePath)` plus the `LIGHTHOUSE_REPORT_MISSING` file check and `JSON.parse`. The loop keeps `LIGHTHOUSE_RUN_FAILED` (nonzero/error), `LIGHTHOUSE_REPORT_MISSING` (`report` undefined) and the `decidePageRun` policy verbatim; `reportDir`/`reportPath` move inside the runner.
- **D3** Reuse block (Buffalo port): `openRouteVerdicts({ checker: 'lighthouse-floor', projectPath, distRoot, dependsOn: [__filename, require.resolve('./lib/dist-dir.js'), fileURLToPath(STATIC_HTTP), <repo>/integrations/lens/mockup-types.ts], settings: { FLOOR, PAGE_LIMIT, MAX_PAGE_RUNS, ENVIRONMENT_BENCHMARK_MAX, lighthouseVersion, chromeVersion, throttling: 'simulate' } })` inside `runSampledPages`; `toRun = selected.filter(rel => verdicts.reused(rel) === undefined)`; `serveStatic` is imported/served only when `toRun` is non-empty; early exit at `toRun.length === 0` calls `verdicts.save()` then returns `{ code: 0, ran: 0, reused: selected.length }`; `verdicts.pass(rel)` on `decidePageRun` kind `pass` only; `verdicts.save()` after the loop before the below-floor verdict; early-return failures (`RUN_FAILED`, `REPORT_MISSING`, `SCORE_MISSING`, `ENVIRONMENT`) return without saving. `main` prints `lighthouse-floor: ok (<selected> pages; ran <n>, reused <n>)` on code 0 — the Buffalo ok line verbatim, replacing `ok (N pages)`. `fileURLToPath` is added to the `node:url` import.
- **D4** Order in `main` stays: `selectPages`/`NO_ROUTES` → `resolveLighthouseCli` + print → Playwright guard → chrome existence guard → version line → `runSampledPages` → ok line. Verdicts therefore open only after the fail-closed guards, exactly as Buffalo.
- **D5** `verification-gates.json` lighthouse-floor `description`: append the Buffalo sentence verbatim: ` A route whose HTML, shared dist outputs, checker code and settings are byte-identical to a stored pass (node_modules/.cache/route-verdicts/) reuses it without a browser visit; the ok line reports ran and reused counts.` (lock item 6; same sentence the first-paint entry carries).
- **D6** Tests (committed, `4ee9e0278`): six `reuse:` cases driving `gate.runSampledPages` with a call-counting `runPage` that returns committed LHRs, plus the real-run ok-line assertion `ok (1 pages; ran 1, reused 0)`. Checker-input edits run against a tmp mirror of the gate and every `dependsOn` member at repo-relative paths (mockup-types under `integrations/lens/`), required through `createRequire` — the hero-first-paint run.js mirror pattern adapted to the in-process seam. Real launches stay at 2 (budget test unchanged).

## Interfaces

- `runSampledPages({ projectPath, distRoot, selected: string[] (dist-relative .html rels), runPage, lighthouseVersion, chromeVersion }) => Promise<{ code, ran, reused }>` — new export; `main` delegates; tests drive it directly.
- `runPage({ url }) => Promise<{ error, status, stdout, stderr, report }>` — injected per attempted run; `report` is the parsed LHR or `undefined` (maps to `LIGHTHOUSE_REPORT_MISSING`).
- `openRouteVerdicts<T>({ checker, projectPath, distRoot, dependsOn, settings })` — consumed from `first-paint-reuse`; store at `<project>/node_modules/.cache/route-verdicts/v1/lighthouse-floor.json`.
- Unchanged exports: `FLOOR`, `PAGE_LIMIT`, `MAX_PAGE_RUNS`, `ENVIRONMENT_BENCHMARK_MAX`, `routeFor`, `selectPages`, `evaluatePage`, `decidePageRun`; `runLighthouse` stays module-private.

## Checklist (waves)

### Wave 1 — test commit (done, `4ee9e0278`, red before product code)

- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — six reuse cases, mirror block, `runSampledPages` on the typed gate object, ok-line assertion (D6)

### Wave 2 — product code

- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — `runSampledPages` extraction + reuse block + `main` delegation (D1–D4)
- `.claude/skills/dev-build-astro/verification-gates.json` — lighthouse-floor description sentence (D5)

## Criterion proofs

1. **Rebuild with no change runs 0 routes** — test `reuse: an unchanged rebuild runs 0 sampled routes and reuses all stored passes`: cold run `{ran: 5, reused: 0}` with 5 calls, `.build-origin.json` `built_at` rewritten, warm run `{code: 0, ran: 0, reused: 5}`, `calls === []`. Command: `bun run test:lighthouse-floor`. Size: seconds for this case. Rerun trigger: gate script, helper or test file changes.
2. **Sampled-scope HTML change** — test `reuse: an HTML-only change runs that page when sampled and 0 when unsampled`: `gamma/index.html` edit (outside the five-page sample) → `{ran: 0, reused: 5}`; `beta/index.html` edit → `{ran: 1, reused: 4}` and the single runner call URL is `/beta/`. Command: same.
3. **Non-HTML dist / checker / helper / mockup-types / settings change runs every sampled page** — `shared.css` append → `{ran: 5}` (non-HTML); mirror test: editing mirrored copies of the checker, `dist-dir.js`, `route-verdicts/index.cjs`, `static-http.mjs`, `mockup-types.ts` each reruns all 5 (`ran: 5`) against the gate's own `dependsOn` (helper is also implicitly listed via `HELPER_FILE`); settings clause proven by helper test `a shared asset, checker file or setting change reruns every route` per brief note (D): `bun run test:route-verdicts`. Command: `bun run test:lighthouse-floor` + `bun run test:route-verdicts`.
4. **Below-floor page not stored, measured next run; exit codes and finding lines unchanged** — test `reuse: a below-floor page is not stored...`: beta fails thrice → `{code: 1}`, saved store lacks `beta/index.html` and keeps `index.html`, `LIGHTHOUSE_FLOOR:/beta/:score=56:lcp_ms=<fixture>` and `LIGHTHOUSE_FLOOR_BLOCKING:/beta/:` printed verbatim; unchanged bytes → measured again (3 calls, `code: 1`); repaired → `{code: 0, ran: 1, reused: 4}`. Exit-code/finding-line surface held by the existing suite (`test:lighthouse-floor` whole: floor verdict, run policy, real-run, nopaint). Command: `bun run test:lighthouse-floor`.
5. **Deleted sampled page (store truncation)** — test `reuse: a deleted sampled page leaves the store and is measured when it returns`: all-reused early exit saves, dropping `epsilon/index.html` (`{ran: 0, reused: 4}`, absent from `routes`); restored → `{ran: 1, reused: 4}` and only `/epsilon/` is called. Command: `bun run test:lighthouse-floor`.
6. **`ran <n>, reused <n>` printed** — real-run test asserts `lighthouse-floor: ok (1 pages; ran 1, reused 0)` on the suite's one passing real launch. Command: `bun run test:lighthouse-floor`. Lock item 6's description text ships in the same diff (D5); the registry test asserts the entry intact.

## Condition checks (decisions vs done-criteria)

- **D3 `pass()` only on kind `pass`** — condition: a below-floor or unmeasured page never enters the store. Below-floor test proves absence from `routes` and re-measurement; `SCORE_MISSING`/`ENVIRONMENT`/`RUN_FAILED` return before `save()` (store untouched — same construction as first-paint; the suite's real-runner failure test covers the code path, and criterion 4's remeasure case covers the consequence).
- **D3 `save()` on the empty `toRun` early exit** — condition: an all-reused run still drops deleted pages. The deleted-page test fails without it (store keeps `epsilon/index.html`, the return leg then shows `reused 5`/0 calls instead of `ran 1, reused 4`).
- **D1 `toRun` feeds the measurement loop, not `selected`** — condition: only changed sampled pages reach the runner. Asserted at the seam by runner URL (`['/beta/']`, `['/epsilon/']`), not just counts.
- **D4 verdicts open after fail-closed guards** — condition: missing Playwright/Chrome exits must not read or write the store. Traced: `runSampledPages` runs after the guards return; store cannot open on those paths because the call never happens. No case needed.
- **D3 `dependsOn`/`settings` completeness** — condition: every input the lock names invalidates. The mirror test edits five real members plus the helper (implicit); settings contents are a verbatim Buffalo list and the settings-change mechanism is helper-proven. Traced: `serveStatic` and the checker constants are the only runtime inputs; both listed.
- **D2 `report` contract replaces the file read** — condition: `LIGHTHOUSE_REPORT_MISSING`/`RUN_FAILED` semantics unchanged. The runner returns `report === undefined` iff the file was absent; the real-runner failure case (`LIGHTHOUSE_RUN_FAILED` + `NO_FCP`) stays an unmodified existing test, green by suite run.
- **D5 description is doc text** — lock item 6 assigns the reuse rule to the gate description; the verbatim Buffalo sentence carries no functional assertion, registry test guards the entry's shape.

## Red-at-planning evidence

- `check lighthouse-reuse-red5: 1` — `bun test ... -t "reuse"`: all six new cases fail `TypeError: gate.runSampledPages is not a function` / `mirrorGate.runSampledPages is not a function`, 0 pass / 6 fail (log `implementation/check-lighthouse-reuse-red5-1795225772702-3448174.log`). Earlier red runs in this pass (missing deps install, then two path bugs in the mirror anchor — `CHECKOUT` is `.claude`, repo root is `CHECKOUT/..`) are superseded by this clean-red run.
- `check lighthouse-reuse-okline-red: 1` — `-t "real run: a passing"`: gate exits 0 and prints `lighthouse-floor: ok (1 pages)` — fails on the missing `ran 1, reused 0` counts (log `implementation/check-lighthouse-reuse-okline-red-1795225751358-3436048.log`).

## Open questions

Design names no `Open for the plan:` items. Brief/design conflict: none found. `post-build-gate.md` keeps first-paint-reuse's reading (run policy and checklist refer to measured routes; the reuse rule ships only in `verification-gates.json` per lock item 6) — noted for review.

## Affected docs

No agent or human doc is affected. `post-build-gate.md` describes the run policy (unchanged); `browser-default.md` names the surface (unchanged); the reuse rule lands in `verification-gates.json` per lock item 6 (D5).

## Grants / blockers

No paid or live operations. `grants: []`, `env_names: []`, no `Missing:` lines in `akrogon status`. Buffalo repo is read-only evidence (signpost 6a). `bun install --frozen-lockfile --backend=copyfile` was run in this worktree during the pass (deps were absent); the `js-yaml` failure that preceded it is recorded in `check lighthouse-reuse-red`'s log.

## Implementation notes

- `runSampledPages` returns `{ code, ran, reused }` rather than a bare exit code so the tests assert counts at the seam; `main` composes the ok line from the returned counts.
- The fake `runPage` returns the fixture object directly, so `LIGHTHOUSE_REPORT_MISSING`'s file contract becomes `report === undefined`; the real runner preserves the `existsSync` + `JSON.parse` inside `runLighthouse`'s wrapper.
- Mirror copies keep repo-relative depth so `../../_shared/libraries/...` requires and `../../../../integrations/lens/mockup-types.ts` resolve inside the mirror; `<mirror>/package.json` `{"type":"commonjs"}` pins CJS interpretation.
