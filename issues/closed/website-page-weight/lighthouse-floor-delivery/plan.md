# Plan: lighthouse-floor-delivery

Two product changes: `serveStatic` gains Brotli/gzip negotiation on compressible text
responses, and `verify-lighthouse-floor.js` gains a best-of-three run policy with the
`LIGHTHOUSE_ENVIRONMENT` measurement verdict. `post-build-gate.md` documents the verdict.

## Read first

- `.claude/skills/_shared/libraries/static-http.mjs` — the served path this leaf edits.
- `.claude/skills/_shared/libraries/static-http.test.ts` — suite that owns criterion 1 proof.
- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — gate being extended.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — suite that owns criterion 2 proof.
- `.claude/skills/dev-build-astro/test/lighthouse-floor/{pass-index,below-floor-index}.json` — committed real Lighthouse reports; `environment.benchmarkIndex` = 3983.5 / 4077.
- `.claude/skills/dev-build-astro/test/lighthouse-floor/capture-fixture.mjs` — fixture capture tool; header comment gains the compression provenance note.
- `integrations/lens/mockup-types.ts` — the imported MIME table; `.xml` and `.txt` are absent, so compressibility keys on extension, not MIME.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — the only reader of the gate's verdict codes; owns criterion 3.
- `package.json` — `test:lighthouse-floor` script; no `test:static-http` script exists, the test file is invoked directly.

## Decisions

- D1 Compressibility is keyed on file extension: `.html .css .js .mjs .json .svg .xml .txt .vtt`. The MIME table is read only for `content-type`; `.xml` and `.txt` keep their `application/octet-stream` fallback while still compressing.
- D2 The negotiated unit is the final 200 body: file bytes, or the transform's returned string when `ext === '.html' && transform !== null`. The ≥50-byte floor, encoding selection and `vary` header all evaluate against that post-transform body. A sub-50-byte file transformed to ≥50 bytes compresses; a transform that shrinks below 50 bytes does not.
- D3 `accept-encoding` is tokenized on `,`; a named token (`br`, `gzip`) or `*` with `q` absent or `> 0` counts as an offer, `q=0` refuses. Precedence `br` then `gzip` then identity, independent of the client's own ordering.
- D4 A compressible-eligible 200 response always emits `vary: accept-encoding`, including the identity arm; compressed responses set `content-encoding`. Non-eligible responses (other types, sub-50-byte, 206, 4xx) emit neither.
- D5 Range handling is untouched: the 206/416 branch returns before compression, so a range response is identity bytes regardless of `accept-encoding`. No new header is added inside the range branch.
- D6 `evaluatePage`'s `routeLine` gains three trailing fields printed for every run: ` score=<rounded|missing> benchmarkIndex=<number|missing> load1=<number>`. `load1` is `os.loadavg()[0]` read at run time inside `evaluatePage`. On non-Linux hosts `os.loadavg()` returns `[0,0,0]`; the field prints `0` and stays structurally present (answers the design's open load-average question). `benchmarkIndex` reads `report.environment.benchmarkIndex`; absent or non-number prints `missing`.
- D7 New export `decidePageRun(route, reports)` consumes the parsed Lighthouse reports accumulated for one page and returns `{ kind, ... }`:
  - `scoreMissing` — the newest report has no performance score (carries the existing `LIGHTHOUSE_SCORE_MISSING` line). Checked first; a missing score on any run ends the page immediately.
  - `pass` — the newest run reached the floor.
  - `environment` — the newest run is below floor with `benchmarkIndex <= 1000` (checked before the run-count rule, so a third-run environment result cannot become `LIGHTHOUSE_FLOOR`); carries `line = 'LIGHTHOUSE_ENVIRONMENT:' + route`.
  - `rerun` — the newest run is below floor, `benchmarkIndex` is above 1000 or absent, and `reports.length < 3`.
  - `floor` — three reports all below floor with `benchmarkIndex` above 1000 or absent; carries `floorLine`/`blockingLines` from the highest-scoring (best) run, computed through `evaluatePage`.
- D8 `main()` prints `routeLine` once per launch before calling `decidePageRun`. On `environment` it prints the environment line and returns 1 without launching remaining pages: the run's measurement is suspect for the whole session and the remedy re-runs the gate anyway. On `floor` it prints `floorLine` and `blockingLines`, increments the failure count, and continues pages as today. On `scoreMissing` the current fail-and-exit path is unchanged. Exit stays non-zero for every non-pass through `belowFloor > 0` or the environment early return.
- D9 `post-build-gate.md` lists `LIGHTHOUSE_ENVIRONMENT:<route>` beside `LIGHTHOUSE_FLOOR:<route>` in the `lighthouse-floor` bullet and the report template, and its Failure Recovery table names it a measurement result, not a site defect: rerun the gate once on a quiet machine; a second environment result goes to the operator.
- D10 `capture-fixture.mjs` gains a header-comment provenance note: fixtures recaptured after this leaf are served compressed, so transfer fields differ from pre-compression captures. The committed fixtures are not recaptured (no asserted field depends on transfer bytes) and the suite's two real launches stay the only launches.
- D11 Conflict note for review: none. Brief and design agree; the correction C F4 precedence (environment ends the page at once, `LIGHTHOUSE_FLOOR` needs three below-floor runs all above 1000) is D7.
- D12 The 200 path sets `content-length` explicitly to the emitted body length, matching the existing 206 branch. `res.end(buffer)` otherwise emits `transfer-encoding: chunked`, and raw-wire consumers (and the new tests) read cleaner with a declared length.

## Interfaces

- `serveStatic(root, transform)` — signature unchanged; 200 responses may now carry `content-encoding`/`vary` and compressed bodies.
- `evaluatePage(route, report)` — signature unchanged; `routeLine` gains three fields.
- `decidePageRun(route, reports)` — new export, CommonJS alongside the existing exports.
- New constants: `COMPRESSIBLE_EXTENSIONS`, `COMPRESS_MIN_BYTES = 50` in `static-http.mjs`; `MAX_PAGE_RUNS = 3`, `ENVIRONMENT_BENCHMARK_MAX = 1000` in `verify-lighthouse-floor.js` (added to `module.exports` for the tests).

## File / criterion checklist

Wave 1 — three units, disjoint paths, no shared resource:

- U1 `static-http` compression (criterion 1)
  - Owns: `.claude/skills/_shared/libraries/static-http.mjs`, `.claude/skills/_shared/libraries/static-http.test.ts`.
- U2 gate run policy (criterion 2)
  - Owns: `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js`, `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`, `.claude/skills/dev-build-astro/test/lighthouse-floor/capture-fixture.mjs`.
- U3 gate doc (criterion 3)
  - Owns: `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`.

Doc line: the only doc affected is `post-build-gate.md` (criterion 3); `capture-fixture.mjs` is a code comment, no other agent or human doc names these surfaces (checked `.claude/docs/browser-default.md`, `test-audit-satellite-network/kit/quickref.md` — neither reads the verdicts).

## Done-criteria proof

### Criterion 1 — compression negotiation

Observation: raw response bytes and headers over a real loopback socket (a decoding client cannot prove wire bytes). Product failure it catches: serving identity text to Lighthouse inflates transfer size and produces a floor result the deployed site does not have; wrong negotiation sends bytes the client cannot decode. Command: `bun test --isolate ./.claude/skills/_shared/libraries/static-http.test.ts` (existing runner, new cases). Size: seconds. Rerun: any change to `static-http.mjs`, `mockup-types.ts`, or Node HTTP behavior.

New cases in `static-http.test.ts` (test-only `rawRequest` helper over `node:net`, `Connection: close`):

- `br` offered → `content-encoding: br`, `vary: accept-encoding`, `brotliDecompressSync(body)` equal to file bytes, one case per compressible extension (html/css/js/mjs/json/svg/xml/txt/vtt) — the per-extension loop asserts the same property over the nine inputs.
- `gzip` only → `content-encoding: gzip`, decodes to file bytes; neither offered (no header / `deflate` only) → identity, no `content-encoding`.
- `vary: accept-encoding` present on the identity arm of a compressible file; absent on a png's response.
- png and mp4 stay identity bytes even when `br` is offered.
- Range request (`bytes=0-4` on a text file) with `br` offered → 206, `content-range`, identity slice, no `content-encoding` — proves D5.
- Text file under 50 bytes with `br` offered → identity — proves the ≥50 floor.
- HTML transform: transform appends a marker; decoded response contains the transformed body — proves compression is post-transform (D2).
- `.txt` and `.xml` compress while keeping `content-type: application/octet-stream` — proves extension keying (D1).
- `br;q=0` offered → identity — proves D3 refusal parsing.

Condition checks against the criterion (each violation a decision can reachably make gets a red case):

- Type membership: only the nine extensions compress → violation: compress the wrong set → the png/mp4 identity case catches it; red by base-commit run plus temp edit compressing everything.
- ≥50 floor: violation: compress regardless of length → sub-50 case; temp edit dropping the floor.
- Transform first: violation: compress file bytes pre-transform → transform case decodes wrong bytes; temp edit compressing before the transform call.
- Range precedence: violation: compress the 206 slice → range case; temp edit moving negotiation above the range branch.
- `q=0` refusal: violation: substring-match `br` → `br;q=0` case; temp edit replacing token parsing with `includes('br')`.
- `vary` on identity arm of an eligible response: violation: emit `vary` only when compressing → identity-arm assertion; temp edit gating `vary` on encoding.
- Precedence `br` over `gzip` when both offered: covered by the `gzip, br` ordering case; temp edit checking gzip first.

Recorded red output at planning — see §Recorded reds below.

### Criterion 2 — run policy

Observation: the exported `decidePageRun` fed sequences of the committed real reports (score/`environment.benchmarkIndex` edited per run in-test) and `evaluatePage`'s run-line format. Product failure it catches: one load-distorted run failing a page, or a slow-host run being reported as a site defect. Command: `bun run test:lighthouse-floor` for the suite; planning runs the decision cases through `bun test --isolate --timeout=240000` on the same file. Size: minutes for the full suite (two real Lighthouse launches ≈ 20–40 s each); seconds for decision cases. Rerun: gate or fixture change. The rerun trigger's model-facing inputs: none — Lighthouse runs live but its reports are not asserted; the two launches prove run + report path only.

New/updated cases in `lighthouse-floor.test.ts`:

- `[pass]` → `pass`, one run.
- `[below, pass]` → `pass` at the second run.
- `[below>1000, below>1000, below>1000]` → `floor`, `floorLine` carries the best run's rounded score and `lcp_ms`, plus that run's `LIGHTHOUSE_FLOOR_BLOCKING` URLs.
- `[below>1000, below≤1000]` → `environment` after two runs — proves a rerun happened before the environment stop.
- `[below>1000, below>1000, below≤1000]` → `environment`, not `floor` — proves the precedence check outranks the run count (the condition C F4 locks).
- `[below=1000]` → `environment` — boundary `<= 1000`.
- `[below with benchmarkIndex absent]` → `rerun` — a missing benchmark is not a slow host.
- `[scoreMissing]` and `[below, scoreMissing]` → `scoreMissing` — keeps the current verdict on run one and stops a retry sequence.
- `routeLine` regex updated to carry `score=`, `benchmarkIndex=`, `load1=` on pass, below-floor and missing-score reports.

Traced conditions without separate cases:

- "LIGHTHOUSE_FLOOR needs three below-floor runs all above 1000" and "all three runs printed": `decidePageRun` reaches `floor` only at `reports.length === 3`, and `main` prints `routeLine` unconditionally per launch before the decision, so three `floor`-bound reports always have three printed run lines — structurally proven by the three-below floor case plus the main-loop ordering.
- "Every run line prints score, benchmarkIndex and load average": one `routeLine` is built identically for every report path (pass, below, missing) — the updated regex asserts all three fields on each.
- "Any non-pass exits non-zero": `environment` returns through the same `return 1` main-path as `belowFloor > 0`; the decision cases prove the verdict kind and the exit is `main`'s constant for every non-pass.

Condition reds: missing `decidePageRun` export fails every decision case on base; run-line regex fails on the old format on base; precedence is shown red by a temp edit checking `length < 3` before the environment check; score-missing-on-retry shown red by a temp edit skipping the `scoreMissing` early return.

### Criterion 3 — `post-build-gate.md`

Observation: the doc text after the edit. Product failure it catches: a `LIGHTHOUSE_ENVIRONMENT` verdict treated as a site defect, sending the build owner to fix a page the deployed site serves fine. Command: `grep`/`sed -n` read of the `lighthouse-floor` bullet, the report-template line and the Failure Recovery table (text inspection, printed by `checks`-exempt `git diff`). Size: seconds. Rerun: doc edits.

No test proves criterion 3 by the standing design (doc criterion, observed by reading); the implementation report records the diff.

## Recorded reds

All runs went through `akrogon run-check`; logs live under `implementation/` in this folder.

Base-commit reds (missing behavior):

- `check static-http-base-red: 1` — 3 new tests fail on base: no `content-encoding`/`vary` on any response; a png is chunked identity but no negotiation exists.
- `check lh-policy-base-red: 1` — `gate.decidePageRun is not a function` in all three run-policy tests plus the verdict test's new run-line regex fails on the old format.

Sanity greens against the temporary correct implementation (uncommitted, reverted after the demos):

- `check static-http-temp-green2: 0` — 11/11 pass.
- `check lighthouse-policy-temp-green: 0` and `check lighthouse-verdict-temp-green: 0` — policy and verdict cases pass.

Deliberate-break reds (temp violation edit, reverted; criterion 1):

- `check sh-red-membership: 1` — compress every extension → `encoding for photo.png` got `br`.
- `check sh-red-floor: 1` — drop the 50-byte floor → `small.txt` came back `br`.
- `check sh-red-transform-order: 1` — compress pre-transform file bytes → decoded body missed the injected marker.
- `check sh-red-range: 1` — compress the 206 slice → range response carried `content-encoding: br`.
- `check sh-red-q0: 1` — `includes('br')` negotiation → `br;q=0, gzip` served `br` instead of `gzip`.
- `check sh-red-vary: 1` — `vary` only inside the encoding branches → identity arm had no `vary`.
- `check sh-red-precedence2: 1` — gzip checked before br → `gzip, br` served `gzip`.

Deliberate-break reds (criterion 2):

- `check lh-red-env-precedence: 1` — environment check only reachable below `MAX_PAGE_RUNS` → third-run `benchmarkIndex <= 1000` produced `floor` instead of `environment`.
- `check lh-red-score-retry: 1` — score-missing check gated on `reports.length === 1` → a missing score on the second run returned `pass`.

Test commit (before any product code): `e93890167 test(lighthouse-floor-delivery): compression negotiation and run-policy criterion tests`.

## Operator blockers

None: no env names, no grants, no outside or paid calls. The two real Lighthouse launches reuse committed local machinery.
