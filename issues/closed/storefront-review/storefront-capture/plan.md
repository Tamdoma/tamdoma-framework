# Plan: storefront-capture

Debate off (`debate: "no"`): direct synthesis from brief + locked design. Evidence only; judgments stay with storefront-judgments.

## Decisions

- **D1** — All new evidence is measured inside `capturePage`'s single visit per route/width, never a second tab: scroll-0 evidence right after the screenshot (before the Tab-walk of `measureFocusOrder`, which can scroll the page), card evidence after the existing evals and before `set_script_enabled` + `reload`. The consent dismiss-click is the only click the capture ever sends; it sits inside the same visit between first-screen and card evidence.
- **D2** — Extension mechanism: `measureOnce`/`capturePage` in `page-measure.mjs` gain an optional `evidence` argument holding two probe callbacks, `afterScreenshot` and `beforeScriptOff`, each `(browser, target) => Promise<Record<string, unknown>>`; their results merge into the measured object. `page-measure.mjs` stays policy-free; all EXPR strings and rules live in `site-capture.ts`. Callers that pass no `evidence` (satellite-site-capture) get byte-identical behavior.
- **D3** — Card candidates: a structural-signature rule, no class names — maximal groups of ≥2 siblings sharing the same ordered child-role signature (`img`, `heading|text`, interactive descendants), plus lone elements of any seen signature. Representative = first card per distinct signature, where the signature includes anchor topology (link position relative to img/heading/control) and interactive-descendant roles. Fixed ascent rule: from an `elementFromPoint` hit, walk ancestors to the nearest candidate subtree; `pointer: true` when the hit's owning anchor or candidate boundary differs from the recorded card (nested oddity). States not exercised are listed per item (hover, click, keyboard activation never sent).
- **D4** — Consent (design open question resolved): the only identified dismiss control is the contract's `[data-consent-accept]` inside the covering overlay — click it via the blepsis `click` op. No `data-consent-reject` marker is invented (the contract names the accept control only). An `external_cmp` banner has no marker path, so it is `identified: false`, `clicked: null`, `measurements.dismissed: null`. The banner is never hidden: `hidden_by_capture` is recorded `false` by construction (dismissal happens through the page's own click handler).
- **D5** — Price candidates (design open question resolved): parse `application/ld+json` blocks for `Product`/`offers` `price` values, normalize to digits+dot, match numeric equality against visible text runs' numbers → `source: "structured-data"`. Independently, currency-shaped runs (`[£$€¥]\s?\d[\d,]*(\.\d{2})?` or `\d[\d,]*(\.\d{2})?\s?(USD|EUR|GBP)`) → `source: "currency-text"`. Every candidate records element bounds and `visible_first_screen` (rect intersects the 360x800 viewport at scroll 0); no candidate is chosen as the price.
- **D6** — Remote-URL flag (design open question resolved): `image_flags` lists every remote URL (host ≠ `location.host`) used as an `img`/`source` candidate that carries no bounded size — no `w` descriptors, no `sizes`, no `width`/`height` bound. The fixture exercises it with `https://images.example-cdn.test/…` on a `<source media="(min-width:2000px)">` inside `<picture>`: present in built HTML, never fetched at 360 or 1440, so the proof needs no outside request. `request_hosts` asserting `["127.0.0.1"]` proves no fetch.
- **D7** — Every new evidence group returns `{status: "complete" | "incomplete", error?, ...}`; an in-page throw is caught per group and recorded as `incomplete` + `error`, never empty evidence. `cards.status` adds `"skipped"` under `--no-card-measure`. Stub mode emits the same keys with `status: "stub"` (and `stub: true` already at root).
- **D8** — `timings: {core_ms, evidence_ms}` per route's measured JSON: `core_ms` wraps the pre-existing eval block, `evidence_ms` wraps the new block. Criterion 8's "with and without" = `core_ms` vs `core_ms + evidence_ms`, same run, same host, per route; the implementation report copies both.
- **D9** — `run-site-capture.ts` gains `--no-card-measure` → `captureFinishedSite({measureCards: false})` → card evidence emitted as `status: "skipped"`. Proof toggle for criterion 5 only.
- **D10** — Fixture site `test-verify/kit/fixtures/storefront-capture/` (`dist/` + `project/`): hand-written static routes `/product`, `/product-low-buy`, `/product-sticky`, `/product-consent`, `/product-overlay`, `/cards`, `/throwing`; locally served PNG assets; `data-consent-accept` on the fixture banner's accept control; the remote flag via the non-matching `<source>` (D6). Test data, not machinery.
- **D11** — Check runner (standing-design open question resolved): the criterion suite `.claude/skills/test-verify/test/storefront-evidence.test.ts` sits in the directory `test:meta-content-coverage` already sweeps (`bun test ./.claude/skills/test-verify/test/`, inside `framework:verify:rest-b`, part of `merge_checks`), so the real-Chrome proof runs under an existing check command; no new script is added. Precedent: `test:playback-probe` already launches the real browser inside `merge_checks`. Page-measure precedent applies: tests launch unconditionally and name the managed browser on failure.
- **D12** — Doc surface: one line in `test-verify/subroutines/verify/finished-site-review.md` Step 1 gains the new measured-JSON field names. `finished-site-review.test.ts` replay asserts PNG sizes and manifest routes only, so added fields do not break recordings (verified live). `site-capture.test.ts` stub assertions keep passing: `stubMeasuredJson` only gains keys.

## Read-first

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `captureFinishedSite`, `measureRouteExtras`, `stubMeasuredJson`, EXPR style.
- `.claude/skills/_shared/libraries/page-measure.mjs` — `measureOnce` sequence (lines ~691-745), `bcOk` ops incl. `click`, `evalOnPage`.
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — CLI arg parse + stub path.
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic`, `resolveStaticFile` (`.html` fallback).
- `.claude/skills/test-verify/test/site-capture.test.ts` — CLI/test conventions (`writeHandoff`, `runCli`, mkdtemp).
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` — the committed criteria tests; field shapes asserted there are the contract.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — Step 1 output contract (one-line doc update).
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — `simple_banner` contract; `data-consent-accept` marker (read only, unchanged).
- `issues/chart/storefront-build-quality/forks/{first-screen,remote-images,card-link}.md` — verbatim bindings.

## Needed interfaces

- `page-measure.mjs`: `capturePage(browser, url, width, pngPath, evidence?)` / `measureOnce` same; `evidence = { afterScreenshot?, beforeScriptOff? }` probe callbacks returning `Record<string, unknown>` merged into the measured object; `timings` emitted when evidence hooks are supplied.
- `site-capture.ts`: EXPR_* constants for first-screen/consent/images/cards; probe functions implementing D3-D7; `captureFinishedSite` opts gains `measureCards?: boolean` (default `true`); measured JSON gains `first_screen`, `consent`, `images`, `image_flags`, `cards`, `timings`; `stubMeasuredJson` emits the same keys (`status: "stub"`).
- `run-site-capture.ts`: `--no-card-measure` flag → `measureCards: false`.

## Checklist (waves)

| Wave | Unit | Owned paths | Prerequisites |
|---|---|---|---|
| 1 | U1: fixture site | `.claude/skills/test-verify/kit/fixtures/storefront-capture/**` (dist routes, PNG assets, `.build-origin.json`, `project/.build-published.json`) | none |
| 2 | U2: capture evidence | `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`, `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/test-verify/scripts/run-site-capture.ts`, `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (one line) | U1 (tests run the fixture) |

Every wave holds one unit → **serial-solo**: A implements the plan itself, no workers. Shared test resource: the fixture site, produced by U1 then consumed by the already-committed `storefront-evidence.test.ts`.

Docs affected: `finished-site-review.md` Step 1 field list (one line). No other agent or human doc changes; `consent-lifecycle.md` unchanged (D4).

## Verification

Criterion tests are committed (`storefront-evidence.test.ts`, commit `37d8fbc99`); all currently red — `check storefront-evidence-red: 1` at `implementation/check-storefront-evidence-red-1792167520768-3475649.log` (`DIST_ROOT_NOT_FOUND`: fixture and fields absent, the missing behavior). Each proof command is one direct invocation of the product (the real CLI) inside `bun test`; the test file and fixture are new in this leaf's commits.

| # | Observation (boundary, before→after, failure caught) | Proof command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Real Chrome at 360x800 on fixture routes: before, `first_screen` absent; after, price candidates carry `source` + bounds and `Add to basket`/`Buy now` bounds place above/below 800 px, sticky bar marked `positioning`. Catches: missing scroll-0 eval, wrong source tagging, missing fixed/sticky flag. | `akrogon run-check --name c1-first-screen -- bun test --timeout 240000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "first screen records"` | minutes | first_screen/consent eval changes |
| 2 | `/product-consent`: overlay `identified: true`, `clicked === "[data-consent-accept]"`, first_visit covers buy action → dismissed does not; `/product-overlay`: `identified: false`, `clicked: null`. Catches: guessed clicks, hidden banner, missing dual measurement. | `akrogon run-check --name c2-consent -- bun test --timeout 240000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "consent overlay"` | minutes | consent eval or click sequencing changes |
| 3 | `/product`: oversized image `oversized_pointer: true` with pointer dimensions; srcset `current_src` is a `gallery-*w` candidate; lazy image `state: "unobserved"`; bytes numeric-or-unavailable with ≥1 numeric; remote flag listed, `request_hosts === ["127.0.0.1"]`. Catches: forced lazy loads, wrong ratio dims, remote fetches. | `akrogon run-check --name c3-images -- bun test --timeout 240000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "image evidence"` | minutes | images eval changes |
| 4 | `/cards`: per-variant `owning_anchor` hit results (null / card link), sibling `Add to basket` at own point, below-fold card `scrolled_into_view`, `clicks_sent: []`, identical before/after page state. Catches: `closest('a')` shortcuts, accidental activation, missed variants. | `akrogon run-check --name c4-cards -- bun test --timeout 240000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "card measurement"` | minutes | card candidate/eval changes |
| 5 | Two real captures of the same routes (default vs `--no-card-measure`): PNG sha256 and `first_screen`/`images`/`consent`/`image_flags` byte-equal. Catches: scroll-0 contamination by card scrolling (lazy loads, layout shift). | `akrogon run-check --name c5-scroll0 -- bun test --timeout 480000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "scroll-0 evidence"` | minutes | evidence ordering or scroll behavior changes; PNG nondeterminism in headless renders would surface here |
| 6 | `/throwing` redefines `naturalWidth` to throw: `images.status === "incomplete"` + nonempty `error`; `first_screen`/`cards` stay `complete`; CLI still exits 0. Catches: one bad eval emptying evidence or halting the route. | `akrogon run-check --name c6-incomplete -- bun test --timeout 240000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "throwing measurement"` | minutes | error-recording shape changes |
| 7 | Stub run emits `first_screen`, `consent`, `images`, `image_flags`, `cards`, `timings`. Catches: stub/real field drift. | `akrogon run-check --name c7-stub -- bun test --timeout 60000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "stub capture"` | seconds | stubMeasuredJson changes |
| 8 | `timings.{core_ms, evidence_ms}` numeric per route on the same run/host; implementation report records both per route. Catches: unpriced evidence cost. | `akrogon run-check --name c8-timings -- bun test --timeout 240000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "per-route timings"` — plus the implement report's recorded numbers | minutes | evidence eval count changes |

Cheap check stays as configured (`framework:verify:cheap`). No `merge_checks` additions; `test:meta-content-coverage` picks the suite up under `rest-b` (D11).

## Risks / notes

- PNG byte-equality (criterion 5) assumes deterministic headless rendering on static fixture pages; if renders prove nondeterministic, U2 must record it and compare scroll-0 measured fields only — flagged at the assertion site.
- `bytes` depends on resource-timing reporting; first-visit loopback fetches should report, but the assertions stay shape-based with a ≥1-numeric presence check rather than pinning values.
- Focus-order Tab-walk can scroll: first-screen evidence must precede it (D1); this ordering is the fragile point and is why the probes split at after-screenshot/before-script-off rather than one block.
