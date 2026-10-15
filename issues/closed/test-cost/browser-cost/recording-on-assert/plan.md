# Plan: recording-on-assert

Direct synthesis (`debate: "no"`). Evidence base: the live lane surfaces in the worktree (`38ef05f8d`) and the red runs recorded below.

## Decisions

- **D1 — One switch: `TAMDOMA_DIAGNOSTIC_RERUN=1`.** Default runs record nothing. The switch turns recording on for the whole lane run: Playwright configs read `trace: process.env.TAMDOMA_DIAGNOSTIC_RERUN === '1' ? 'on' : 'off'`, site-nav starts its interaction tracing only under the switch. A diagnostic rerun is a separate run of the failing lane with the switch, so its result and recording live in its own output and never overwrite or mask the default run's failure (criterion 2). The env read stays inline in each config: the emdash-kit, declared-surfaces and emdash-conversion configs compile to CommonJS and fixture copies in consumer repos ship without `_shared`, so a shared module would need absence handling in every config.
- **D2 — No in-run Playwright retries.** `retries` stays 0. A retry would rerun inside the default check and could turn a failure green; the operator's accepted cost is that a failure passing on rerun leaves no recording.
- **D3 — Lane configs.** `use.trace` follows D1 in hero-small-h1, action-activation, mpa-navigation, lead-trigger, emdash-kit, declared-surfaces, dev-build-emdash (emdash-conversion), motion-probe and the formspark validation fixture. `screenshot: 'only-on-failure'` is removed from motion-probe and formspark (no assertion reads it; the diagnostic trace carries screenshots). `video: 'off'` stays.
- **D4 — Package scripts.** Drop `--trace=on` from `test:e2e:emdash-kit`, `test:e2e:declared-surfaces`, `test:e2e:emdash-conversion` (package.json:25-27); nothing reads those traces. `test:e2e:satellite-live-replay` and `test:e2e:satellite-update-replay` (:23-24) keep `--trace=on`: `check-satellite-live-replay.ts:467` and `run-satellite-update-replay.ts:2864-2866` (AC9) assert the trace, so it is a capture contract.
- **D5 — hero-small-h1 and action-activation runners.** The trace.zip assertion moves to diagnostic mode: under the switch a run must produce a trace.zip; a default run must produce none (the real-boundary proof for criterion 1). A failing default run prints the rerun command.
- **D6 — site-nav.** `site-nav-e2e-run.ts` creates `traces/` and calls `tracing.start/stop` only under the switch. `site-nav-e2e.test.ts` asserts `traces/` exists exactly when the switch is set. captureSite manifest PNGs stay (gate evidence at :728/:738).
- **D7 — page-measure test callers.** `page-measure.test.ts` passes `null` for the five PNG paths no assertion reads (header-1440, header-1024, header-wide; scrolled and anchor in the covered test). The menu/scrolled/anchor PNGs whose existence the first test asserts stay; they cover the screenshot path. `pngPath === null` already skips the screenshot (page-measure.mjs:483/:554/:579/:599/:611).
- **D8 — Excluded (not named lanes, or capture contracts).** `variant-geometry.test.ts:337` (asserted by scratch-writer-isolation.test.ts:463), `verify-variant-parity.ts`, `verify-offer-tracking.ts`, `motion-runtime-fixtures.js`, `acceptance-labels.playwright.ts`, `freeze-check.spec.ts`/`run-upgrade.ts`, `add-offer.ts` (asserted by add-offer-publish.test.ts:296), `record-mockup-bundle.ts` and the mockup specs, `pattern-playwright.config.template.ts` (consumer template, not a lane).
- **D9 — Boundary with flaky-test-fixes.** That leaf moves `--output` of package.json:25-27 and the hero/action runners to tmpdir roots (its D4). This leaf touches the `--trace` token and the trace assertion only; whichever lands second rebases and reruns the hero/action lanes.

## Read-first paths

- `docs/reference-index.md` → `.claude/skills/AREA.md`
- `package.json:23-30`
- `.claude/skills/dev-build-astro/test/{hero-small-h1,action-activation,mpa-navigation,lead-trigger,emdash-kit,declared-surfaces}/playwright.config.ts`, `dev-build-emdash/test/playwright.config.ts`, `test-audit-design-impeccable/test/motion-probe/playwright.config.ts`, `_shared/subroutines/validation/fixtures/formspark/playwright.config.ts`
- `.claude/skills/dev-build-astro/test/{hero-small-h1,action-activation}/run.js` (`findTraces`, `main`)
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts:643-700`, `site-nav-e2e.test.ts`
- `.claude/skills/_shared/libraries/page-measure.mjs:479-615`, `page-measure.test.ts:110-245`
- `.claude/skills/dev-build-astro/libraries/emdash-runtime-guide.md:77` (describes the trace evidence the script no longer records)

## Units (serial-solo; implement by the seat inline)

1. U1 tests (committed red first): runner assertions (D5), site-nav assertion (D6).
2. U2 product: configs (D3), package scripts (D4), site-nav runner (D6), page-measure test callers (D7), emdash-runtime-guide line.

## Criterion → proof

| # | Proof command | Failure it catches | Size | Rerun when |
|---|---|---|---|---|
| 1 | `bun run test:e2e:hero-small-h1`, `bun run test:e2e:action-activation` (exit 0, "trace artifacts: none") | a lane config still records on a default run | ~1 min each | lane config, runner or Playwright version changes |
| 1 | `bun test --timeout=800000 ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` | site-nav starts interaction tracing by default | ~10 min | site-nav runner changes |
| 1 | `bun run test:e2e:emdash-kit` then `find .claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence -name trace.zip` empty | a package script or CJS config still traces | ~1 min | package script or config changes |
| 1 | `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts` | removing PNGs broke a measurement assertion | <1 min | page-measure changes |
| 2 | deliberate break: an `expect` in `hero-small-h1/e2e/hero.spec.ts` inverted, `TAMDOMA_DIAGNOSTIC_RERUN=1 bun run test:e2e:hero-small-h1` → exit 1, trace.zip listed for the failing case, "diagnostic rerun failed"; reverted | the switch does not reach the config or the trace of a failing case is not kept | ~1 min | switch name or config changes |
| 2 | `TAMDOMA_DIAGNOSTIC_RERUN=1 bun run test:e2e:action-activation` → exit 0 with trace.zip listed | diagnostic mode records nothing | ~1 min | as above |
| 3 | runner diff plus the red/green runs of rows 1 and 2 | trace assertion still demanded on default success | — | runner changes |
| 4 | `akrogon run-check --name test_changed`, `--name cheap`, `--name selftest` | regressions in selected lanes and the cheap floor | per check log | any commit |

## Red evidence (U1, before product code)

- `bun run test:e2e:hero-small-h1` → exit 1: three passing specs, then `hero-small-h1: default run recorded a trace.zip` (three trace.zip under `test-results/hero/`).
- `bun run test:e2e:action-activation` → exit 1: `action-activation: default run recorded a trace.zip`.
- site-nav: see the U1 commit note in implementation/report.md.

Last operation: plan.synthesis written; U1 tests red.
Next: commit U1, then `akrogon phase recording-on-assert implement --slot A`.
