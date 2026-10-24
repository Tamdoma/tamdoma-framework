# Plan: focus-walk-identity

Debate off (`debate: no`); synthesized directly from brief and locked design ("1a 2a 3a"). Design wins over brief; no conflicts found.

## Decisions

- D1: `measureFocusOrder` holds walk state on `window` under `Symbol.for('tamdoma.pageMeasure.focusWalk')` as `{ seen: WeakSet, prev }`. A setup eval installs fresh state before the first press; it never seeds `prev` with the pre-Tab active element.
- D2: The per-Tab eval returns `{ desc, verdict }`. `desc` is `null` or `{tag, id, text}` built exactly as `EXPR_FOCUS_DESC` builds it today (same expression text, reused or folded in verbatim). `verdict` is checked in this order: `e === prev` → `same`; `seen.has(e)` → `return`; otherwise `new` — `seen.add(e)`, `prev = e`. Missing or malformed state counts as `new`. Only `desc` enters `focus_order`; the walk stops on `desc === null` or `verdict === 'return'`, before recording.
- D3: The `for (let i = 0; i < 20; i += 1)` bound stays; every press counts, including `same` presses.
- D4: Setup and cleanup evals run through `evalVoid` (the side-effect helper at `page-measure.mjs:1021`, already used by `captureMenuOpen`). This answers the design's open question: `evalVoid`, not `evalOnPage` returning `null`.
- D5: The cleanup eval (`delete window[Symbol.for('tamdoma.pageMeasure.focusWalk')]`) runs in a `finally` after the press loop, so a mid-walk failure leaks no state either.
- D6: Criterion 2's cross-origin iframe uses a second `serveStatic` origin: the test starts two servers, writes the inner page under the second root, and interpolates that origin into the outer page's `iframe src` string when writing `index.html`. This answers the design's other open question — a string-built HTML file, not a transform.
- D7: `focus_order` entry shape, the `document.body` entry, `desc === null` stop, `review-variants.mjs`, `page-measure.d.mts`, `satellite-site-capture.ts`, `finished-site-review/site-capture.ts` and `captureMenuOpen` are all unchanged. No blepsis change.
- D8: Criterion 5 is proven by two fixtures: criterion 1's wrap to the first link (built into test 1's length assertion) and a single-focusable page yielding `[control, body]`.

## Read-first

- `.claude/skills/_shared/libraries/page-measure.mjs:77-83` — `EXPR_FOCUS_DESC`, the descriptor builder kept verbatim.
- `.claude/skills/_shared/libraries/page-measure.mjs:914-927` — `measureFocusOrder`, the function being rewritten.
- `.claude/skills/_shared/libraries/page-measure.mjs:941-1000` — `measureOnce`: walk placement, evidence hooks, later evals the walk must not disturb.
- `.claude/skills/_shared/libraries/page-measure.mjs:1020-1023` — `evalVoid`.
- `.claude/skills/_shared/libraries/page-measure.test.ts:797-968` — the new tests and their fixture helpers.
- `.claude/skills/_shared/libraries/static-http.mjs:26-85` — `serveStatic` origin/close contract.
- `issues/chart/focus-order-identity/forks/focus-walk-identity.md` — fork findings, C's iframe/shadow probe (`Before, IFRAME, IFRAME, After, BODY`), readiness proof.

## Interfaces needed

- Walk state value: `{ seen: WeakSet<Element>, prev: Element | null }` under `window[Symbol.for('tamdoma.pageMeasure.focusWalk')]`.
- Per-Tab eval result: `{ desc: {tag, id, text} | null, verdict: 'new' | 'same' | 'return' }`.

## Waves

Every wave holds one unit — serial-solo: A implements the plan itself, no workers.

### Wave 1

- U1: `.claude/skills/_shared/libraries/page-measure.mjs` — rewrite `measureFocusOrder` per D1–D5; owns the setup/per-Tab/cleanup evals.
- U2: `.claude/skills/_shared/libraries/page-measure.test.ts` — the five committed tests (d7e185be5) turn green; needs U1.
- U3: doc check — no agent or human doc names the walk's dedup rule; `rendered-satellite-review.md:67` and `rendered-variant-review.md:130` judge `focus_order` by reach only. One line: no doc affected.

## Tests (written and committed before product code)

All five are new tests in `page-measure.test.ts`, committed as `d7e185be5` with the `Test-Change` trailer. One browser launch shared across cases (`sharedBrowser` memoized in the describe; `afterAll` closes servers, browser and roots). Proof command filters by name.

| # | Criterion | Test | Red evidence |
|---|-----------|------|--------------|
| 1 | Six controls incl. three same-label links listed once each, then body; no double | `focus walk records same-label controls once each in Tab order` | Base: `check focus-walk-base: 1` — `focus_order` returns `[Home, Read more]` (label collision stops walk at second same-text link) |
| 2 | Cross-origin iframe once, open shadow host once, both later links reached | `focus walk continues through iframe and shadow hosts` | Base: `check focus-walk-base: 1` — walk stops inside the iframe's repeat, `x-host` never reached (0 hosts) |
| 3 | 25 distinct links → exactly first 20 | `focus walk stops at the 20-press bound` | Deliberate break (bound 20→30): `check c3-break-raised-bound: 1` — 26 entries vs 20 |
| 4 | `beforeScriptOff` sees no walk key; `innerHTML` equal to pre-walk read | `focus walk leaves no window state and no DOM change` | Deliberate break (key installed, never deleted): `check c4-break-key-leak: 1` — `key: true` vs `false` |
| 5 | Return to a recorded element stops before recording | `focus walk stops when focus returns to a visited element` | Deliberate break (`seen.has` stop removed): `check c5-break-no-return-stop: 1` — 20 entries vs 2 |

Tests 3–5 are green on base because the kept behavior already holds there; each was shown red under its design-named deliberate break. Tests 1 and 2 are red on base and green after U1.

## Criterion proofs

One command proves all five criteria against the real boundary — `measurePage` on `serveStatic` pages in managed headless Chromium:

`akrogon run-check --name focus-walk-criteria -- bun test --timeout=120000 --test-name-pattern 'focus walk ' ./.claude/skills/_shared/libraries/page-measure.test.ts`

| Criterion | Proof | Size | Rerun trigger |
|-----------|-------|------|---------------|
| 1 | Test 1 in the run above; observes served-page `focus_order` in real Chromium | ~15 s | `measureFocusOrder`, evals, focus descriptor |
| 2 | Test 2; second `serveStatic` origin drives a real cross-origin iframe | ~15 s | same |
| 3 | Test 3 | ~15 s | loop bound or press counting |
| 4 | Test 4; uses the product's own `afterScreenshot`/`beforeScriptOff` hooks | ~15 s | walk state install/remove |
| 5 | Test 5 plus test 1's wrap (length 7 = stop before re-recording link 1) | ~15 s | verdict order, `return` handling |

Size is "minutes" for the full five-test run (measured ~4 s of walk time at base plus browser launch; bounded by the 120000 ms test timeout). Rerun trigger covers `page-measure.mjs` walk/descriptor changes. No model or outside stage: blepsis `eval`/`press_key` behavior is recorded in readiness `proofs`.

`checks`/`merge_checks`: the leaf adds no whole-suite requirement. Configured `merge_checks.verify` stays the merge gate.

## Preconditions

- `bun install --frozen-lockfile --backend=copyfile` done in the worktree (`check bun-install: 0`, log `implementation/check-bun-install-1792604713267-4141220.log`).
- Managed Chromium resolves at `/home/ivan/.cache/ms-playwright/chromium-1243` (`managedChromiumPath`).
- No credentials: `env_names` empty, no `Missing:` lines in `akrogon status`; no `produces`/`grants` needed.

## Docs affected

None — no doc names the `tag|id|text` dedup rule; review docs judge `focus_order` by reach, unchanged.
