# Review A: satellite-viewport-fit

- Base: `152ea7a238e5d74030a37004d12947e836ae030e`
- Reviewed head: `4bbd6c518` (branch tip at review time; verify receipt head `f556677b1` plus one trailer-only commit)

## Verdict: fix

## Evidence

- `akrogon verify` green on `f556677b1` (cheap check, receipt in implementation/).
- `check criterion-viewport-fit: 0 implementation/check-criterion-viewport-fit-1792579964646-930202.log` — 12/12 planned tests green; all plan-mapped proof for C1-C4 ran on the inputs still current at head.
- `check criterion-5-renderer-expectations: 0 .../check-criterion-5-renderer-expectations-1792579996251-932469.log` — all shipped versions reproduce, source matches frozen 1.8.7.
- `check criterion-5-scope: 0 .../check-criterion-5-scope-1792580000601-934662.log` — only 1.8.7 paths changed under renderers/ and renderer-expectations/.
- `check render-satellite-suite: 1 implementation/check-render-satellite-suite-1792580115690-981636.log` — skill-wide suite run for regression sweep; 173 pass, 1 fail (below).

## Fixes

- **F1 — stale `to_version` pin in `favicon-e2e.test.ts` reddens the suite and blocks merge.**
  - Realistic source: this leaf's `RENDERER_VERSION` bump 1.8.4 -> 1.8.7 (commit `f556677b1`). The test at `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts:351` sends `{"to_version":"1.8.4","site_ids":["site-1"]}`; that literal tracked the current renderer, so on base the upgrade was a no-change run that reached the favicon exhaustion it names. On this head it is now a real cross-version upgrade whose occupancy scan halts `VARIANT_SPREAD_EXHAUSTED` before the favicon check — observed in `check render-satellite-suite` (above): expected `FAVICON_MARKS_EXHAUSTED`, got `VARIANT_SPREAD_EXHAUSTED`.
  - Consequence today: `test:render-satellite` (merge_checks `verify`) goes red at merge, and criterion-2-adjacent favicon-exhaustion coverage no longer runs its named path.
  - Convention evidence: `git show b487df369` — the same repin was made for 1.8.0 ("the exhausted-upgrade pin tracks the current default renderer", also done at 1.8.4 in `5b0eb2fd2`).
  - Repair: repin the fixture `to_version` to `"1.8.7"`. This corrects a test expectation, so it routes to A's check.fix with a `Test-Change:` trailer citing the renderer bump.
  - Hits: the `favicon e2e` named scenario (existing suite, not a done-criterion) and merge-stage `verify`.

## Nits

- N1: `viewport-fit.test.ts` fixture ctx pins `rendererVersion: '1.8.4'`; the field is metadata (unused by `renderPage`, same pattern as `'1.0.1'` elsewhere). No consequence today; promotion would need a consumer asserting the literal.

## Docs

No `AREA.md` or doc files changed; behavior added (img cap, hero-plain wrap, `.table-scroll`) is renderer-internal with no documented consumer contract; SKILL.md unchanged by plan.
