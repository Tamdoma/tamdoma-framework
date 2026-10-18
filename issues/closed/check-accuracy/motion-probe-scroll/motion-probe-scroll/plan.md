# Plan: motion-probe-scroll

## Decisions

- D1: Add `behavior: "instant"` to all three in-page `scrollIntoView({block: "center"})` expressions in `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs`: `reachSnapExpr` (async reach), `clickSnapExpr` (post-click), `reachSnapExprSync` (js-off). The bounded settles (`SCROLL_SETTLE_MS`, `WAIT_DEADLINE_MS` polls) stay unchanged.
- D2: Export `reachSnapExpr`, `clickSnapExpr`, `reachSnapExprSync` and `effectExpr` from `motion-probe.mjs`. `effectExpr` travels with the three positioning expressions because the spec must run the probe's verbatim five-field effect snapshot (visible, class, hidden_attr, aria_expanded, focus-deleted) to judge `effect` the way `probeControls` does; recomputing it in the spec would be a second copy.
- D3: The recorded real case — `.claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan/variant-01-first-batch.html` (`scroll-behavior:smooth` on `html.page`, native `<details class="menu">` menu) — is served to the spec by `page.route` fulfill on the fixture-server origin. No copy of recorded bytes, no change to `serve.mjs`. External fetches (fonts.googleapis.com, fonts.gstatic.com, cdn.tailwindcss.com, `assets/logo.svg`) are aborted by route so the proof is deterministic offline; the page's own inline `<style>` carries the menu layout.
- D4: Synthetic cases (labelled synthetic per design) are one inline HTML string served through the same route mechanism at `/smooth-scroll.html`: static `html { scroll-behavior: smooth }` (works with JS off, unlike the recorded page's `.page` class), a nested `overflow:auto` smooth scroller, a root-level FAQ pair and a FAQ pair inside the nested scroller (both targets initially offscreen, hidden with `visibility:hidden` so only the `visible` effect field can flip — class, hidden_attr and aria_expanded stay constant, mirroring the #272 false-negative channel), a fixed-position inert button, and a static always-visible offscreen marker for the sync/reach paths. The FAQ buttons are `position:fixed` so `page.click` never pre-scrolls the page.
- D5: `test/motion-probe/playwright.config.ts` sets `trace: 'on'` for the spec (drop the `TAMDOMA_DIAGNOSTIC_RERUN` conditional), per the design's trace requirement. Output stays in the run scratch dir (`MOTION_PROBE_TEMP`) or `test-results/` on direct runs.
- D6: Serial-solo: the only implementation unit (motion-probe.mjs) sits in its own wave; the spec surface is authored and committed in this pass. Every wave holds one unit, so implement-issue's rule has A implement the plan itself, no workers.

## Read-first

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` — the three positioning expressions, `probeControls` effect judgment, `loadState` js-off path.
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts`, `playwright.config.ts`, `fixture-server.mjs`, `serve.mjs`, `run.js` — spec surface and acceptance runner.
- `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/probe/` — existing non-smooth fixture pages + probe maps (criterion 4 evidence runs through `test:motion-probe` untouched).
- `.claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan/variant-01-first-batch.html` — recorded real case.

## Bug mechanism (why the fix works)

`clickSnapExpr` calls `scrollIntoView` with no behavior, then polls for `snap.visible || rect-stable-across-two-polls`. The poll yields on `MessageChannel` tasks, so several polls run inside one animation frame; under CSS smooth scrolling the first two polls see the identical pre-scroll rect, `stable` exits the poll mid-scroll, and the returned `snap`/`effect` capture pre-scroll geometry — `effect.visible:false` → `control_no_effect`. `reachSnapExprSync` has no settle at all: a smooth scroll only starts animating after the synchronous eval returns, so it always reads pre-scroll geometry. `behavior:"instant"` completes the scroll inside the call, before any poll or snapshot runs.

On the recorded page the `<details>` panel is inside the sticky header: closed, `.menu-panel` has no box (`scrollIntoView` is a no-op); open, it renders in-viewport at any scroll offset. So the recorded case proves verdicts on real bytes but cannot discriminate the smooth-scroll defect — the discriminating red cases are the synthetic offscreen targets (D4), as the design allows.

## Units and waves

| Wave | Unit | Owns | Needs landed | Shared test resource |
|------|------|------|--------------|----------------------|
| 1 | U1 spec + trace config (authored this pass, committed before product code) | `test/motion-probe/motion-probe.spec.ts`, `test/motion-probe/playwright.config.ts` | — | worker-scoped fixture server, local chromium |
| 2 | U2 probe positioning | `kit/scripts/lib/motion-probe.mjs` | U1's spec (imports the new exports) | worker-scoped fixture server |

Every wave holds exactly one unit → serial-solo run.

## Acceptance criteria → tests

New tests go in one `test.describe('motion-probe smooth-scroll positioning')` block in `motion-probe.spec.ts`, each title carrying `[smooth]` so the block runs alone via `--grep smooth`.

- AC1 (brief 1): On the recorded page, `.menu-toggle` opens `.menu-panel` and `clickSnapExpr` reports `effect===true` with `snap.visible===true`. On the synthetic page, the offscreen root FAQ and the FAQ inside the nested smooth scroller each report `effect===true` and `snap.visible===true` from starting scroll offsets `0` and `scrollY 800`. → tests `recorded real case`, `[synthetic] root-smooth FAQ`, `[synthetic] nested scroller FAQ`.
- AC2 (brief 2): The inert button's `clickSnapExpr` returns `effect===false` (the `control_no_effect` channel) before and after the fix — a guard, not a red-able assertion. → `[synthetic] inert button`.
- AC3 (brief 3): Under `javaScriptEnabled:false` on the synthetic page (static smooth CSS), `reachSnapExprSync` returns `snap.visible===true` for the offscreen marker in one synchronous eval. → `[synthetic] js-off sync path`.
- AC4 (brief 4): Unmodified verdicts on the existing non-smooth fixtures — proven by the existing `run.js` suite, no new test. Plus a cheap guard asserting each exported expression source contains `behavior: "instant"`. → `positioning expressions use instant behavior`.
- `reachSnapExpr` async reach also returns `visible===true` on the synthetic offscreen marker (green before and after — regression guard for the reach path). → `[synthetic] async reach path`.

## Verification

| Criterion | Proof command | Boundary observed | Before → after | Product failure caught | Size | Rerun trigger |
|-----------|---------------|-------------------|----------------|------------------------|------|----------------|
| 1 | `akrogon run-check --name motion-probe-smooth -- sh -c 'cd .claude/skills/test-audit-design-impeccable/test/motion-probe && bunx playwright test --project=chromium --grep "smooth"'` | exported `clickSnapExpr`/`effectExpr` evaluated in headless chromium on recorded + synthetic bytes | synthetic cases `effect:false`, `snap.visible:false` → `effect:true`, `visible:true` | sampling mid-scroll reports a working control as `control_no_effect` (#272) | minutes | any change to positioning expressions or scroll handling |
| 2 | same command | same channel, inert control | `effect:false` → `effect:false` | the fix flipping inert controls to false positives | minutes | same |
| 3 | same command | `reachSnapExprSync` under `javaScriptEnabled:false` | `visible:false` → `visible:true` | js-off snapshot reading pre-scroll geometry | minutes | same |
| 4 | `akrogon run-check --name motion-probe -- bun run test:motion-probe` | existing spec + blepsis probe + Playwright↔record comparison on unmodified fixtures | green → green | regression on non-smooth pages | minutes | any motion-probe.mjs or spec change |
| all | `checks.cheap` via `akrogon run-check --name cheap` | repo typecheck/lint/scans | green → green | type/export breakage | minutes | repo config change |

Each new test is shown red before the fix (export-only uncommitted edit, spec run, failing output below), then the spec and config are committed with `Test-Change` trailers; the mjs change lands in implement.

Red-run evidence (`check motion-probe-smooth-red`, run 3e6d1566-5c6a-4f91-a36c-4e37f6c9b003 + per-case runs, logs under `implementation/check-motion-probe-smooth-red-*.log`), against export-only motion-probe.mjs without `behavior:"instant"`:

| Test | Pre-fix verdict | Post-fix expected | Discriminates |
|------|-----------------|-------------------|---------------|
| recorded real case (.menu-panel/.menu-toggle) | pass (effect:true) | pass | no — sticky header keeps the panel in view; proves real-byte verdicts only |
| [synthetic] root-smooth FAQ (startY 0) | FAIL effect:false (the #272 false negative) | pass | yes |
| [synthetic] nested scroller FAQ | FAIL effect:false | pass | yes |
| [synthetic] inert button | pass (effect:false, correct verdict) | pass | guard, not red-able |
| [synthetic] js-off sync path | FAIL visible:false (snap reads pre-scroll geometry) | pass | yes |
| [synthetic] async reach path | pass (reach poll rides out the smooth scroll) | pass | guard |
| positioning expressions use instant behavior | FAIL (no `behavior:"instant"` in source) | pass | yes |

## Docs

No agent or human doc is affected: no doc describes the probe's scroll behavior, SKILL.md carries no scroll claim, and the change is internal to one expression builder plus exports.

## Commit plan

1. `test(motion-probe): cover instant positioning under smooth-scroll pages` — spec + playwright config; `Test-Change:` trailers for `motion-probe.spec.ts` (new smooth-scroll block) and `playwright.config.ts` (trace on), citing `check motion-probe-smooth-red`.
2. `fix(motion-probe): position controls with instant scrolling` — `behavior:"instant"` on the three calls, new exports.

## Notes

- Brief vs design: no conflict; `Open for the plan: none`.
- No credentials, env values, grants, or produces are involved (`env_names: []`, readiness empty).
- Not a slow-run leaf: each proof command finishes in minutes; no restart boundaries needed.
