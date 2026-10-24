# Plan: lighthouse-proof-shrink

Debate off (`debate: no`): synthesized directly from brief + design.

## Decisions

- **D1 — Seam = exported pure functions behind `require.main === module`** (answers design "Open for the plan"). Extract `selectPages`, `routeFor`, and `evaluatePage` as pure functions in `verify-lighthouse-floor.js`, export them via `module.exports`, and call `main()` only under `if (require.main === module)`. Verified on this host: `bun m.js` → `require.main === module` true; `require()` and `bun -e` import → false; node `require` → false. The runner (`skill-completion.ts:1593`) spawns the gate with `process.execPath` (bun) as a direct script, so the guard holds in production and the import path stays inert. Rejected: stub-runner CLI path — it adds a CLI/env surface and fakes the product's real invocation shape.
- **D2 — Extracted surface**:
  - `selectPages(distRoot)` → array of POSIX rel paths (`index.html` first when present, else first sorted; then up to 4 sorted others; `404.html` excluded at any depth) or `null` on zero eligible pages. Hoists `listHtmlFiles`; `main()` keeps the `LIGHTHOUSE_NO_ROUTES` fail on `null`.
  - `routeFor(rel)` → route string, exported for the selection test.
  - `evaluatePage(route, report)` → `{ routeLine: string|null, floorLine: string|null, blockingLines: string[], scoreMissing: string|null }` producing the exact strings `main` prints today (`lighthouse-floor: route=…`, `LIGHTHOUSE_FLOOR:…`, `LIGHTHOUSE_FLOOR_BLOCKING:…`, `LIGHTHOUSE_SCORE_MISSING:…`). `main()` prints them verbatim; print order unchanged (route line, then score-missing check). One-line change per call site; CLI text byte-identical.
- **D3 — Fixtures are real captured LHRs, self-describing**. `.claude/skills/dev-build-astro/test/lighthouse-floor/pass-index.json` (score 100) and `below-floor-index.json` (score 56) hold `{ captured: { page, distRecipe, lighthouseVersion, date, command }, report: <raw LHR> }`. Capture script `capture-fixture.mjs` ships with the commit; it reuses the gate's own resolution (`frameworkRequire` lighthouse CLI, `@playwright/test` chromium, `static-http.mjs`) and flags. Synthetic negative input only for the `LIGHTHOUSE_SCORE_MISSING` branch (cut-rules 3a: synthetic negatives allowed below the runner); both score branches of the floor verdict run on real captures per cut-rules 3a (floor compare on low score goes below the runner on real captured output — dissent noted that B wanted a real low-score page; B's preference is satisfied: the low-score input *is* a real captured page).
- **D4 — Launch budget enforced inside the file**. `runGate` increments a file-scope counter by counting `lighthouse-floor: route=` + `LIGHTHOUSE_RUN_FAILED` + `LIGHTHOUSE_REPORT_MISSING` + `LIGHTHOUSE_SCORE_MISSING` matches in child output (every real spawn exits through exactly one of these). A final ordering-last test asserts the total is exactly 2. Criterion 1's wall before/after is a `report.md` record, not a code assertion (no seconds caps — operator carry).
- **D5 — Paths confirmed** (design "Open for the plan"): `CHECKOUT` = `test/../..` → repo root ✓ (gate spawns with cwd=repo root, green at 22bd7438b); `frameworkRequire` anchors `package.json` three levels above `scripts/` → repo root `node_modules` ✓; `STATIC_HTTP` resolves `.claude/skills/_shared/libraries/static-http.mjs` ✓.
- **D6 — Removed coverage**: today's five real-launch tests (≈14 lighthouse launches incl. inner per-page runs: criteria 1&5 slow run ~1 page, 2&5 small run 2 pages, 3 nopaint 1 page, 4 twice × 5 pages ≈ 10) become: selection → below-runner on fixture dists; floor verdict → below-runner on captured reports; kept real: one passing-page run, one runner-failure run. Cut license (cut-rules 2a): guarded code gone is licensed by the named survivors — selection and floor verdict are proven below the runner by the same functions the CLI executes; route determinism is proven by pure-function selection; per-page `route=` line printing is proven by `evaluatePage` returning the strings.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — gate under change.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — suite under rewrite.
- `.claude/skills/dev-build-astro/test/lighthouse-floor/` — `capture-fixture.mjs`, `pass-index.json`, `below-floor-index.json` (captured at rev 22bd7438b, 2026-10-24, Lighthouse 12.8.2).
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `parseDistRoot`/`assertDistRoot` used by `main()` only.
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic` (`{origin, close, requests}`) used by gate and capture script.
- `.claude/hooks/posttool/skill-completion.ts` (≈line 1593) — runner spawn shape; why `require.main === module` is correct.
- `.claude/skills/dev-build-astro/verification-gates.json` — `lighthouse-floor` blocking entry (unchanged).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounded; no leaf-specific lesson applies; `bun test` paths need `./` prefix (2026-09-13 lesson).

## Interfaces

- Gate exports (new): `selectPages`, `routeFor`, `evaluatePage`, `FLOOR`, `PAGE_LIMIT`. No new CLI args, env vars, or exit codes; `verification-gates.json` unchanged.
- Fixture schema: `{ captured: { page: string, distRecipe: string, lighthouseVersion: string, date: string, command: string }, report: LHR }`.
- Test helper: `runGate` unchanged signature; adds launch counting.

## Checklist (waves)

Wave 1, U1 (serial-solo — the only unit; A implements):
- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — extract/export per D1/D2; CLI output byte-identical.
- `implementation/report.md` — criterion 1 wall record (before: 161 s, rev 22bd7438b, loadavg 14.58/27.13/31.65 @ 2026-10-24 20:08; after: measure `bun run test:lighthouse-floor` wall + `uptime` at implement time), deliberate-break evidence, fixture capture record.
- Deliberate breaks (plant, never committed): (a) drop `404.html` filter or `slice(0, 4)` in `selectPages` → selection test red; (b) invert `rawScore * 100 < FLOOR` in `evaluatePage` → verdict test red.
- Committed at synthesis (this pass, before product code): rewritten `lighthouse-floor.test.ts`, `lighthouse-floor/capture-fixture.mjs`, both fixture JSONs.

Docs: none affected — `browser-default.md` still describes the gate's real Chromium launch; `default-browser-policy.ts` path list unchanged; no SKILL.md or guide names the suite's launch count.

## Verification

| Criterion | Proof | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 launch budget | counter test asserts 2 launches across suite (must run the whole file; filtering to it starves the counter) | `bun run test:lighthouse-floor` | minutes | suite edited; gate prints changed |
| 1 wall record | `report.md` before/after table with rev+load; merge verify log read by door (chart C X1) | `bun run test:lighthouse-floor` under `akrogon run-check` | minutes | implementation change |
| 2 selection | `selectPages` on tmp dist trees (index-first, 404-at-depth, 5-limit, no-index first-sorted); plant break red | `… -t 'selection'` | seconds | selection/seam change |
| 3 floor verdict | `evaluatePage` on real fixtures: pass (score 100, no floor lines), below (56→`LIGHTHOUSE_FLOOR` + `lcp_ms` + blocking URLs `big.css`/`blocking.js`), synthetic missing-score → `scoreMissing` | `… -t 'floor verdict'` | seconds | verdict/seam change; fixture bump |
| 4 real runs | pass page: exit 0, `lighthouse-floor: ok`, `version=12.8.2`, HeadlessChrome UA, `throttling=simulate`, `lighthouse=` contains `node_modules`; nopaint: non-zero, `LIGHTHOUSE_RUN_FAILED`, `NO_FCP` stderr | `… -t 'real'` | minutes | gate behavior, lighthouse/chrome bump |
| 5 fixture provenance | fixture test asserts `captured` fields non-empty, `lighthouseVersion` matches installed `lighthouse/package.json`, `report.lighthouseVersion` equal | `… -t 'fixture'` | seconds | fixture regenerated |

Model/outside stages: none — no recordings involved. Restart boundaries: none (suite runs in one process; real-launch tests each ≤40 s).

Red evidence recorded at synthesis (logs under `implementation/`):
- `check-lh-selection-red-1792865811233-1764064.log`: `TypeError: gate.selectPages is not a function` (guard-only gate, exports absent).
- `check-lh-verdict-red-1792865811237-1764066.log`: `TypeError: gate.evaluatePage is not a function` (same).
- `check-lh-suite-guarded-1792865888812-1793509.log`: full file, 5 pass / 2 intended fail in 43.7 s; real-run tests green, launch counter = 2.
- `check-lighthouse-floor-before-1792865468041-538377.log`: before wall 161 s at rev 22bd7438b.
Tests + fixtures committed at synthesis as `da67a37d0` (leaf branch, before product code).

## Notes for review

- Brief criterion 4's two real launches cover criteria 1, 4, 5's version/throttling pins and criterion 3's runner-error print; nothing else needs a live launch.
- `evaluatePage` returns the print strings (not raw numbers) so the format itself is proven below the runner — a format break fails the suite.
- Serial-solo: every wave holds exactly one unit; implement-issue's rule applies (A implements, no workers).

## Implementation notes

- 2026-10-24 proof-command correction (check.fix, B F1): criterion-1 launch-budget command `… -t 'launches exactly'` replaced by `bun run test:lighthouse-floor`. Reason: the filter excludes the two tests that populate `realLaunches`, so the planned command can never pass on the correct implementation (exit 1, received 0 — `check-review-b-launch-proof-1792866166991-1986503.log`). Equivalence: the corrected command runs the identical file's full test list — a strict superset including the budget test and its producers; deliberate break (third real launch planted via an extra `runGate` call) turns it red, Expected 2 Received 3 (`check-lh-plant-extra-launch-1792866354264-2098532.log`), then reverted. Table above updated.
