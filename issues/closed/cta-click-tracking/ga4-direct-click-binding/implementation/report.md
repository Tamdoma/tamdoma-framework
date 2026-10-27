# Implementation report: ga4-direct-click-binding

Delegated run (`implement: subagents`), wave 1 with 2 units. Both workers returned green on first pass.

## Changed files and reasons

- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` — section 2 rewritten: `customEvents` read from `analytics_config_path` and passed through `define:vars`; one delegated click listener binds each `on: click` entry via `target.closest(event.selector)`, emits `gtag('event', name, params)` with `<param>_attr` params read on the matched element, keeps `cta_location`/`cta_text` for `cta_click`, and skips a click on a label whose control sits inside the matched element (U1, worker sa-1; A added `customEvents || []` / `params || {}` guards in 44912ede2 — `params` is optional, `custom_events` may be absent).
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` — `validateClickSelector` added to the `click-selector.js` import; new `ga4DirectClickSelectorFindings` runs each `on: click` entry through it on the declined+ga4-direct path of `resolveApplicability` and returns `GA4_DIRECT_CLICK_SELECTOR_INVALID` findings naming event and selector before the pass message (U2, worker sa-2).
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — `custom_events.params` description documents the `<param>_attr` mapping (D8).
- `package.json` — `test:e2e:ga4-click-binding` script (D6).
- Test commit (red-first, before product code): `.claude/skills/dev-build-astro/test/ga4-click-binding/` (run.js, binding.spec.ts, playwright.config.ts, site/index.html, events.json, package.json), `fixtures/gtm-import/declined-ga4-direct-click-selector-fail/`, `declined-ga4-direct-pass/analytics-config.yaml` custom_events addition, `verify-gtm-import.js` self-test registrations — all cited with `Test-Change:` trailers.

## Commands run

- `akrogon run-check --name u1-e2e -- node .claude/skills/dev-build-astro/test/ga4-click-binding/run.js` (worker worktree, pre-pick) → `check u1-e2e: 0` — 9/9 spec cases, trace listed.
- `akrogon run-check --name u2-gate -- node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test` (worker worktree, pre-pick) → `check u2-gate: 0` — `[PASS] GTM import structural and fidelity fixtures verified`.
- After cherry-picks on lane head 97cc83073: `e2e-ga4-click-binding` → `check e2e-ga4-click-binding: 0 .../check-e2e-ga4-click-binding-1792920446138-1340969.log`; `gtm-import-gate` → `check gtm-import-gate: 0 .../check-gtm-import-gate-1792920457866-1341506.log`.
- After second rebase (head 44912ede2): `gtm-import-gate` → `check gtm-import-gate: 0 .../check-gtm-import-gate-1792920466072-1342830.log`; `e2e-ga4-click-binding` → `check e2e-ga4-click-binding: 0 .../check-e2e-ga4-click-binding-1792920469172-1343381.log` (9/9, trace.zip recorded, ~2 min wall including fixture install).
- `akrogon verify` on head 44912ede2 → `verify cheap: 0 .../check-cheap-1792920504701-1343683.log`; `verify leaf 44912ede22d3806f2eb89e53cc8d15466cf4602c: green`.

## Proofs vs done-criteria

1. Configured click events bound, one call per activation, params from matched element, label-skip, overlap, neighbour, non-click — proven by the e2e run above on committed head 44912ede2: the page runs the verbatim handler body extracted from `ga4-direct.md`, `gtag` recorded at the page boundary, trace on. All 9 cases pass.
2. Gate refuses an invalid click selector on the declined+ga4-direct branch naming event and selector — proven by `gtm-import-gate` self-test above on the same head: fail fixture exits 1, stderr carries `GA4_DIRECT_CLICK_SELECTOR_INVALID`, `broken_click`, `a[`; pass fixture with valid `custom_events` still passes.

## Refreshes

- Pass start: base 5bdd9c4f4 → head rebased (test commit 36e453bb1). `blocked-by` click-selector-expansion already merged.
- Implement end: fetched, rebased onto 3c7afa8d0; new head 44912ede2; all proofs rerun on it.

## Known limitations

- Real gtag/collect emission and live-container acceptance stay in chart `click-acceptance-live` (locked out of this leaf).
- Refusal covers only what `validateClickSelector` refuses (unparsable, empty branches, dangling combinators).
- `cta_click` emits `location` alongside `cta_location` when the config declares `location_attr` (design's literal reading, flagged D2 for review).

## Unverified criteria

None.
