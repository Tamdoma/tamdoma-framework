# Plan: ga4-direct-click-binding

## Decisions

- **D1** — `ga4-direct.md` section "2. Add Custom Event Handlers" gains a `customEvents` variable: the Analytics.astro frontmatter block is told to read `tracking.custom_events` from the `analytics_config_path` YAML (the build step already has that path; `src/data/analytics.public.json` carries no custom events and `apply-config.md` is unchanged). The script tag becomes `define:vars={{ debug, customEvents }}`. One delegated `click` listener loops the click events; per event `target.closest(event.selector)` matches root or any descendant; a match emits `gtag('event', event.name, params)` once per activation. Entries with `on` other than `click` never bind a click path.
- **D2** — Params: each `params` key `<param>_attr` emits gtag param `<param>` (key minus `_attr`) with the value of that attribute on the matched element; an absent attribute omits the param. For `cta_click` the handler also emits the existing hardcoded pair `cta_location` (`data-cta-location` attribute on the matched element, default `unknown`) and `cta_text` (matched element `textContent.trim()`), so existing reports keep working. This is the locked design's literal reading; under the shipped schema example `location_attr: data-cta-location` a `cta_click` emits `location` alongside `cta_location`. Design wins over the implied conflict; noted for review.
- **D3** — Label rule: when the click target sits inside a `label` element and `label.control` is inside the same matched target element, the handler returns without emitting (the forwarded click on the control counts the activation once). A label outside the target forwarding to a control inside counts once via the forwarded click; no special case needed.
- **D4** — Gate: in `verify-gtm-import.js` `resolveApplicability`, on the `declined` + `container.type === 'ga4-direct'` path, after `readConfig` succeeds and before `inapplicableOutcome`, every `tracking.custom_events` entry with `on === 'click'` is run through `validateClickSelector` (already imported as `ClickSelectorError`'s sibling; the import line gains `validateClickSelector`). Each refusal produces `GA4_DIRECT_CLICK_SELECTOR_INVALID: <configPath>: custom event <name> selector <selector> — <reason>`; any findings return `{ findings }` so exit is 1. Non-click entries are not validated (design limits the claim to click selectors).
- **D5** — Browser proof is a new `dev-build-astro/test/ga4-click-binding/` folder, serial-solo test unit written at plan.synthesis: `run.js` extracts the handler script from the "Add Custom Event Handlers" astro fenced block in `ga4-direct.md`, composes `handler.js` as `const debug = false; const customEvents = <fixture JSON>;\n` + the verbatim body (same consts `define:vars` emits), writes it into the fixture `site/` next to `index.html`, serves `site/` through `_shared/libraries/static-http.mjs`, and runs one Playwright spec in headless Chromium via `_shared/libraries/browser-owner` with `trace: 'on'`, `video: 'off'`, asserting a `trace.zip` exists. The page stubs `window.gtag` to record calls in `window.__gtagCalls`; no request reaches Google. Fixture installs only `@playwright/test` through `fixture-install` (no Astro build — the doc snippet is the surface under test).
- **D6** — package.json gains `test:e2e:ga4-click-binding` following the `test:e2e:action-activation` convention. The script is not added to any `framework:verify:rest-*` bundle: the brief adds no whole-suite requirement.
- **D7** — Test-red commit contents: the whole `ga4-click-binding/` test folder, the new fail fixture `declined-ga4-direct-click-selector-fail/`, one `custom_events` block added to `declined-ga4-direct-pass/analytics-config.yaml`, and the self-test registrations inside `verify-gtm-import.js` (cases-array line plus a `verifyGa4DirectClickSelectorGate` helper asserting event name and selector appear in stderr). The product-side branch validation is committed later, so the red commit proves missing behavior in both surfaces.
- **D8** — `config-schema.yaml` `custom_events.params` description gains one line documenting the `<param>_attr` mapping so the interface the test locks is spelled out at the config boundary.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` — owned surface, "Add Custom Event Handlers" section.
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` — owned surface; `resolveApplicability` ga4-direct path, `selfTest`, `runGate`/`runFixture` helpers.
- `.claude/skills/arch-create-analytics-config/scripts/click-selector.js` — `validateClickSelector`, `ClickSelectorError` (merged by click-selector-expansion; blocker satisfied, file verified in worktree).
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — `tracking.custom_events` entry shape `{name, selector, on, params}`.
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/declined-ga4-direct-pass/` — pass fixture to extend.
- `.claude/skills/dev-build-astro/test/action-activation/` — run.js static-serve + Playwright + trace pattern; `test/lead-trigger/playwright.config.ts` for the browser-owner config shape.
- `.claude/skills/_shared/libraries/static-http.mjs`, `browser-owner/index.mjs`, `fixture-install/index.mjs` — shared test libraries.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — consumer: emits `data-track-cta`/`data-cta-location`; unchanged.

## Interfaces

- `customEvents` (define:vars): array of `{name, selector, on, params}` entries read from `tracking.custom_events`; click path filters `on === 'click'` at bind time.
- `validateClickSelector(selector)` → throws `ClickSelectorError` with `error.selector` and a message; imported in `verify-gtm-import.js` from `./click-selector.js` (same folder).
- New diagnostic code `GA4_DIRECT_CLICK_SELECTOR_INVALID` emitted on the declined+ga4-direct applicability path.
- Fixture page contract: `window.__gtagCalls` array of `{0:'event', 1:<name>, 2:{params}}`; spec reads it via `page.evaluate`.

## Checklist

Tests written at plan.synthesis (A, red-first, committed on the leaf branch before product code):

- `test/ga4-click-binding/run.js`, `playwright.config.ts`, `package.json`, `site/index.html`, `e2e/binding.spec.ts` — criterion 1.
- `scripts/fixtures/gtm-import/declined-ga4-direct-click-selector-fail/{analytics-apply-branch.json,analytics-config.yaml}` — criterion 2.
- `scripts/fixtures/gtm-import/declined-ga4-direct-pass/analytics-config.yaml` — valid `tracking.custom_events` addition.
- `scripts/verify-gtm-import.js` — self-test registration only (cases line + `verifyGa4DirectClickSelectorGate` helper).
- `package.json` — `test:e2e:ga4-click-binding` script.

Implementation waves:

| Wave | Unit | Owned paths | Depends on |
|------|------|-------------|------------|
| 1 | U1 handler | `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` (section 2 only) | test commit |
| 1 | U2 gate + schema line | `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` (import line, `resolveApplicability` ga4-direct path), `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` | test commit |

Wave 1 holds 2 units with disjoint owned paths and no shared test resource. If implement runs serial-solo, order is U1 then U2.

## Verification

- **Criterion 1** (handler binds configured click events): observed at the page boundary — a served fixture page runs the verbatim handler body from `ga4-direct.md`; clicks produce `gtag('event', ...)` calls recorded in `window.__gtagCalls`. Before: every non-`[data-track-cta]` goal records zero. After: each case records exactly the calls listed. Product failure caught: hardcoded selector/event, double counts on label-forwarded or child clicks, params read off the wrong element. Command: `akrogon run-check --name e2e-ga4-click-binding -- node .claude/skills/dev-build-astro/test/ga4-click-binding/run.js` (run from worktree root; installs `@playwright/test` into a tmp fixture, serves `site/` on 127.0.0.1, runs the chromium spec, requires a trace.zip). Size: minutes. Rerun trigger: any change to `ga4-direct.md` section 2 or the spec/fixture; model-facing input is the md snippet text; the recording is the composed `handler.js` plus trace.zip; consumers replay it by rerunning the same command.
- **Criterion 2** (gate refuses invalid click selector on ga4-direct branch): observed at the gate's exit code and stderr — a declined+ga4-direct fixture whose click event selector `validateClickSelector` refuses must exit 1 with `GA4_DIRECT_CLICK_SELECTOR_INVALID` naming the event name and selector. Before: exit 0 pass message. Command: `akrogon run-check --name gtm-import-gate -- node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` (contains the new fail fixture, the extended pass fixture, and the stderr content check). Size: seconds. Rerun trigger: any change to `verify-gtm-import.js`, `click-selector.js`, or the gtm-import fixtures.

## Red-first evidence (intended failures, tests-only commit e1daf2a38)

- Criterion 2: `check gtm-import-gate: 1` — `fixture declined-ga4-direct-click-selector-fail expected exit 1, got 0`; the stderr content check also fails. Log: `implementation/check-gtm-import-gate-1792920191706-1183627.log`.
- Criterion 1: `check e2e-ga4-click-binding: 1` — 4 of 9 spec cases fail (child-icon `interest_click`, label-inside, label-outside, overlap `interest_click` count); all failures are the missing configured-event binding, 5 cta_click cases pass on today's hardcoded handler. Log: `implementation/check-e2e-ga4-click-binding-1792920217323-1217404.log`.

No env names declared; `akrogon status` shows no `Missing:` lines; no grants consumed. No doc besides `ga4-direct.md` and the one-line `config-schema.yaml` note is affected; `component-build.md`'s `data-track-cta` convention stays valid (default selector unchanged).

## Implementation notes (2026-10-25)

- `customEvents || []` and `customEvent.params || {}` guards added in the committed handler: `params` is optional in the schema and a config may omit `custom_events` entirely; without the guards a click throws in the page. Refines D1's binding loop; no locked decision changed.

## Open limitation

Real `gtag`/collect emission to GA4 and live-container acceptance are excluded (chart `click-acceptance-live`); refusal covers only selectors `validateClickSelector` refuses (unparsable, empty branches, dangling combinators), not full browser validity.
