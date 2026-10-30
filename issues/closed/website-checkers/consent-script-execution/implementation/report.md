# Report: consent-script-execution

Serial-solo implement (plan D12). Base at pass start `bacdbf1eb5` (post-refresh AKROGON_BASE); head `a0f2d13265`.

## Branch

- `f1390d8f35` test: red-first criterion cases (fixtures, stub consent model + ops log, report assertions, consent blocks).
- `f9e113f2c4` test: Test-Change citations for the three edited fixture configs.
- `a0f2d13265` feat: gate grants consent on deny-first sites; contract doc + gate description.

## Changed files

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` — required `privacy.consent` read after provider lookup (absent → `SCRIPT_EXECUTION_CONSENT_MISSING`, exit 1, no browser); deny-first grant eval right after `navigate` and before the poll deadline (`[data-consent-accept]` click for `simple_banner`, `window` `consent_update` dispatch for `external_cmp`); `SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING` on `'missing'`; deadline fail names the consent step; report carries `consent {mode, default, grant?, coverage?}` on every post-read report.
- `scripts/fixtures/script-execution-gate/bin/blepsis.mjs` — stub derives consent state from served HTML (`data-consent-accept`, `data-consent-loader`, `consent_update` text, `data-bridge-loader`), executes deferred/bridge loaders on grant evals, logs ops to `SCRIPT_EXECUTION_STUB_OPS`.
- New fixtures `banner-deferred-pass`, `banner-firstpaint-pass`, `banner-accept-missing-fail`, `external-cmp-pass`, `external-cmp-bridge-fail`, `consent-missing-fail` (each with `.build-published.json` + `.build-origin.json` pair as `assertDistRoot` requires).
- `gtm-pass`, `ga4-pass` configs: `mode: none / default: granted`; `gtm-missing-fail`: `mode: none / default: denied` (keeps the container-missing failure reachable).
- `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` — written config gains `privacy.consent`.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — section 3 declares the `window` `consent_update` bridge contract (`event.detail` keys) and the gate's grant paths.
- `.claude/skills/dev-build-astro/verification-gates.json` — `script-execution` description names the consent requirement and grant path.

## Proof results

| Criterion | Command | Commit | Result | Log |
|---|---|---|---|---|
| 1, 2, 3 (gate cases) | `node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` | a0f2d13265 | exit 0, all 15 cases pass | `check selftest-green: 0 implementation/check-selftest-green-1793270703142-1760936.log` |
| 3 (EmDash wrapper) | `bun test --isolate ./.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts ./.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` | a0f2d13265 | 3 pass 0 fail | `check emdash-gate-tests: 0 implementation/check-emdash-gate-tests-1793270707380-1778307.log` |
| 3 (live rerun trigger fired: eval expressions changed) | `bun test --isolate ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts` | a0f2d13265 | 1 pass, wall 58.6s | `check simple-banner-live: 0 implementation/check-simple-banner-live-1793270776904-1816662.log` |
| 4 | doc edit + `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test` | a0f2d13265 | exit 0 | `check consent-lifecycle-selftest: 0 implementation/check-consent-lifecycle-selftest-1793270709810-1787942.log` |

Base-red evidence for criterion 1 (#485 reproduction): `check selftest-base-red: 1 implementation/check-selftest-base-red-1793270554816-1644118.log` — `banner-deferred-pass` exits 1 with `containerGlobal=false loaderRequest=false` on the ungranted gate.

`akrogon verify` on head a0f2d13265: `verify leaf a0f2d13265c1b54ccf35bd25531e7c60d67ec1b9: green` (receipt for check.review).

## Implementation notes vs plan

- `report()` wrapper added next to `finish` so every post-read report carries `consent` without repeating the key per call; pre-read exits emit `consent: null`.
- `consent.coverage: 'bridge'` recorded for `external_cmp` deny-first runs only (a granted `external_cmp` has no bridge grant to cover).
- Grant adapter failure on `external_cmp` (non-zero exit) → `SCRIPT_EXECUTION_ADAPTER_FAILED` naming the grant step, matching the `simple_banner` non-`clicked` path.
- Deadline-fail stderr/report reason appends `(consent step: <step>)` on deny-first runs so a bridge that never loads names the consent step (plan D6); pass reports are unchanged apart from `consent`.

## Known limitations

- The `external_cmp` dispatch is proven as expression and op order through the stub; the recorded real-blepsis probe (readiness.yaml, 2026-10-29) covers the `simple_banner` click + network listing only. The window-level bridge listener contract is declared in `consent-lifecycle.md`; sites listening on `document` still receive window dispatches (non-bubbling dispatch reaches document listeners via capture).
- `simple_banner` with `default: granted` or `external_cmp` with `default: granted` runs with no grant step (`grant` key absent) — no criterion covers those mode/default mixes; consent-lifecycle already enforces deny-first where required.
- Framework consent guidance contradiction (`consent-patterns.md` vs provider instructions) stays recorded in the chart Off route; this leaf proves both loading patterns pass.
