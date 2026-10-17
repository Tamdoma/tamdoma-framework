# Implementation report: storefront-capture

Serial-solo run (plan.md: one unit per wave). Base `38985e4ad`; rebased onto `origin/main` mid-run: prior base `38985e4ad`, new base `723d146d8`, prior head `c8f6f71c4`, new head `962f0c0e0` (same content, rebased). No conflicts.

## Changed files

- `.claude/skills/_shared/libraries/page-measure.mjs` — `measureOnce`/`capturePage`/`measurePage` gain an optional `evidence` arg (`afterScreenshot`, `beforeScriptOff` probe hooks) plus `timings` emission when evidence is supplied. Callers passing no evidence are byte-identical (satellite unaffected).
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `MeasuredPage` index signature + optional `timings`, `MeasureEvidence` type, extended signatures.
- `.claude/skills/_shared/libraries/static-http.d.mts` — added the missing `resolveStaticFile` declaration (pre-existing drift: `site-capture.ts` already imported it).
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — four in-page evals (`EXPR_FIRST_SCREEN`, `EXPR_CONSENT_STATE`, `EXPR_IMAGES`, `EXPR_CARDS`) with per-group `status: complete|incomplete` + `error`; `routeScrollEvidence` probe (first screen → consent detect → single `[data-consent-accept]` click when identified → image evidence); `routeCardEvidence` probe (signature-deduped card measurement, scrollIntoView + elementFromPoint, zero clicks); `stubMeasuredJson` emits the new fields; `measureCards?: boolean` option.
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — `--no-card-measure` flag → `measureCards: false` (criterion-5 proof toggle).
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — Step 1 names the new measured-JSON fields (one line).
- `.claude/skills/test-verify/kit/fixtures/storefront-capture/` — fixture site (U1): 7 routes, 6 local PNG assets, `.build-origin.json` + `.build-published.json` (`storefront-capture-fixture-v1`).
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` — the committed criteria suite (planning-era file; two `Test-Change` corrections: card lookup by link href, request_hosts host:port shape).

## Criterion proof results (head `962f0c0e0`)

All through `akrogon run-check`; artifact logs under `implementation/`.

| # | Command | Result | Log |
|---|---|---|---|
| 1–8 | `akrogon run-check --name sc-evidence-final -- bun test --timeout 600000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts` | **8/8 pass**, 362s | `check-sc-evidence-final-1792170449692-274934.log` |
| regression | `akrogon run-check --name sc-regress-stub -- bun test …site-capture.test.ts file-format-capture.test.ts` | 14/14 pass | `check-sc-regress-stub-1792170074434-273321.log` |
| regression | `akrogon run-check --name sc-replay -- bun test …finished-site-review.test.ts` | 22/22 pass | `check-sc-replay-1792170077485-273622.log` |
| verify | `akrogon verify` | green | `check-cheap-1792170496439-386433.log` |

Red-first record: `check-storefront-evidence-red-1792167520768-3475649.log` (8/8 red before code+fixture: DIST_ROOT_NOT_FOUND + missing fields). Intermediate repair runs: `sc-first-screen` (empty candidates — template-literal escape bug, fixed), `sc-evidence` (3 fails: port-bearing href/current_src + whole-anchor card missed), `sc-evidence2` (1 fail: current_src port), then green.

### Criterion 8 timings — with/without comparison on one host (repair head `a121eee1d`)

Per-route wall time for the full capture work per route (two `capturePage` visits at 360+1440, the second-tab extras evals, JSON/PNG writes), measured by replicating `captureFinishedSite`'s loop verbatim twice on this host:

| route | without evidence (ms) | with evidence (ms) | added |
|---|---|---|---|
| /product | 5538 | 6603 | +1065 |
| /product-low-buy | 5558 | 6442 | +884 |
| /product-sticky | 5499 | 6448 | +949 |
| /product-consent | 6070 | 6675 | +605 |
| /product-overlay | 6048 | 6968 | +920 |
| /cards | 6987 | 7704 | +717 |
| /throwing | 5885 | 6680 | +795 |

Added evidence cost: ~0.6–1.1 s per route (~11–19%).
Evidence: runnable source kept at `implementation/sc-c8-compare.mjs` (`bun sc-c8-compare.mjs off|on`); `check c8-off2: 0` `implementation/check-c8-off2-1792172357242-675965.log` (baseline: `capturePage` with no `evidence` arg plus the second-tab extras, one browser + one static server per route); `check c8-on5: 0` `implementation/check-c8-on5-1792172613431-730109.log` (enabled: the real `captureFinishedSite` against single-route dist copies, one browser per route — the enabled numbers are a slight upper bound on the probe-only delta). Before accepting the enabled durations, the run verified evidence statuses: `first_screen`/`consent`/`cards` complete on every route, `/product-consent` dismissed via `[data-consent-accept]` with `overlay.identified: true`, `/product-overlay` `found: true, identified: false, clicked: null` (unmarked overlay, correctly never clicked), and `/throwing` `images` incomplete as designed. An earlier enabled run (`check-c8-on-…-632045`) reconstructed the probe templates without interpolating `${JS_*}` helpers, timed failed evals, and was discarded.

`timings.{core_ms, evidence_ms}` per route remains in the measured JSON as a partial in-process split (excludes navigation, the second tab and writes); the table above is the with/without record criterion 8 requires.

## Criterion mapping

1. `first_screen.price_candidates` (`structured-data` + `currency-text` sources), `actions[].bounds`/`positioning` verified on `/product`, `/product-low-buy`, `/product-sticky` — test "first screen records…".
2. `/product-consent` first_visit vs dismissed, `clicked: [data-consent-accept]`, `hidden_by_capture: false`; `/product-overlay` `identified: false`, `clicked: null`, never "undismissable" — test "consent overlay…".
3. Oversized pointer + `pointer_dimensions`, srcset `current_src`, lazy `unobserved`, `bytes` number-or-unavailable, remote flag with no fetch (`request_hosts` all loopback) — test "image evidence…".
4. `/cards` five variants: null / link / wrap / sibling-button hit ownership, below-fold `scrolled_into_view`, `clicks_sent: []`, unchanged page state hash — test "card measurement…".
5. Two full captures (default vs `--no-card-measure`): PNG sha256 and all scroll-0 fields byte-equal — test "scroll-0 evidence…".
6. `/throwing` `naturalWidth` getter throws → `images.status: "incomplete"` + error message; siblings stay `complete`, exit 0 — test "a throwing measurement…".
7. Stub emits `first_screen`/`consent`/`images`/`image_flags`/`cards`/`timings` — test "storefront stub capture…".
8. `timings.{core_ms, evidence_ms}` per route; numbers above — test "per-route timings…" + this table.

## Notes / limitations

- `/product`'s `main` matches the card-shape heuristic (img + text + button) and is recorded as a card item — extra evidence, not a verdict; the judgment owns interpretation.
- `bytes` reads `transferSize || encodedBodySize` from resource timing; values are recorded when reported, `"unavailable"` otherwise (asserted as shape, not pinned values).
- PNG byte-equality between runs held deterministically on this host (headless Chrome, static bytes); if a host renders nondeterministically, criterion 5's hash comparison is the sensitive point and the measured-field equality still stands alone.
- Single `dev-build-astro` doc read (`consent-lifecycle.md`) confirms no reject marker exists; design question resolved: no marker added, accept-only dismissal path.
