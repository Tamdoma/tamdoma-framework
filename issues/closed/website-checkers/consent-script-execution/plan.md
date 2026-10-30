# Plan: consent-script-execution

Scope: the `script-execution` runtime gate grants consent through the declared path on deny-first sites right after `navigate`, then runs today's provider polls. Source: `brief.md` + locked `design.md` (Q3 corrections). Where the brief and design disagreed (pre-grant network check vs grant-first), the design wins; noted for review under N1.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` — gate + self-test (`runFixture`, `assertArtifact`, `selfTest`).
- `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs` — stub adapter; models navigate/eval/network/stop with a JSON state file.
- `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/*/analytics-config.yaml`, `dist/index.html`, `src/data/analytics.public.json`, `dist/.build-origin.json` — fixture shape.
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` lines ~280-320 — the required `config.privacy.consent` read this gate mirrors.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` section 3 — dispatch-mode closure table the bridge contract lands in.
- `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts` — wrapper: probe then `--base-url` live run.
- `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts`, `script-dist-binding.test.ts` — EmDash proof tests.
- `.claude/skills/dev-build-astro/verification-gates.json` gate entry `script-execution` — user/agent-facing gate description.
- `readiness.yaml` `proofs` — recorded real blepsis probe (click eval + network listing behave as the stub models).

## Analytics config inventory (design's "Open for the plan")

Every config the gate reads in tests and fixtures, and its consent disposition:

| Config | privacy.consent today | Action |
|---|---|---|
| `fixtures/script-execution-gate/gtm-pass` | absent | add `mode: none / default: granted / regions: [us]` |
| `fixtures/script-execution-gate/ga4-pass` | absent | same |
| `fixtures/script-execution-gate/gtm-missing-fail` | absent | add `mode: none / default: denied` — keeps the container-missing failure reachable instead of tripping CONSENT_MISSING |
| `fixtures/script-execution-gate/no-config-noop` | n/a (no container) | unchanged |
| `fixtures/script-execution-gate/missing-config-path` | n/a (absent path, exit-0 noop) | unchanged |
| `script-execution-base-url.test.ts` written config | absent | add `mode: none / default: granted` |
| `dev-build-emdash/test/fixture-simple-banner/inputs/analytics-config.yaml` | `simple_banner / denied` | already carries consent; site loads GTM on first paint — grant click harmless |
| `dev-build-emdash/test/fixture/inputs/analytics-config.yaml` | `external_cmp / denied` | already carries consent; site loads GTM on first paint — dispatch eval harmless |
| `dev-build-astro/test/mpa-navigation/analytics-config.yaml` | `none / granted` | already carries consent; unchanged path |
| `gate-route-binding` recordings | recorded historical run | recordings, not a live run; unchanged |

No new config loses coverage. Gate-route-binding `commands.json`/`proof.json` are recordings of a past run; they stay byte-identical under the recorded-output rule.

## Decisions

- D1. Consent is read when a container is declared, after the `PROVIDERS` lookup and before ID resolution. `config.privacy.consent` absent → report `reason: SCRIPT_EXECUTION_CONSENT_MISSING`, exit 1, no tab opened. Mirrors `verify-consent-lifecycle.js`'s required read; no implicit default.
- D2. Deny-first = `consent.mode` in `simple_banner` | `external_cmp` AND `consent.default === 'denied'`. Only then a grant eval runs: right after `navigate` returns (navigate already waits for page load), before the deadline is set.
- D3. `simple_banner` grant eval (single expression): `(()=>{const b=document.querySelector('[data-consent-accept]'); if(!b) return 'missing'; b.click(); return 'clicked'})()`. stdout `'missing'` → report `reason: SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING`, exit 1, `checks` stay `{containerGlobal: false, loaderRequest: false}`; `finally` still runs `stop`. Any other non-'clicked' value or adapter exit != 0 → `SCRIPT_EXECUTION_ADAPTER_FAILED` naming the grant eval.
- D4. `external_cmp` grant eval (single expression): `window.dispatchEvent(new CustomEvent('consent_update', {detail: {analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'}}))`. Adapter exit != 0 → `SCRIPT_EXECUTION_ADAPTER_FAILED` naming the grant eval. A bridge that does not load the provider falls through to the polls: `SCRIPT_EXECUTION_FAILED` with the reason naming the consent step (e.g. `checks did not hold within deadline (consent step: consent_update dispatch)`).
- D5. Report additions, all existing keys kept: `consent: {mode, default}` recorded for every container config run; `consent.grant: {step: 'click [data-consent-accept]' | 'consent_update dispatch', result}` recorded on deny-first runs; `consent.coverage: 'bridge'` recorded for `external_cmp`. For `none`/`granted` runs `consent` carries `{mode, default}` and no `grant` key.
- D6. Report naming for the bridge fail: `reason` names the consent step rather than adding a new reason code — keeps `gtm-missing-fail`-style reason strings untouched for the unchanged paths.
- D7. Stub adapter extension (`bin/blepsis.mjs`): after `navigate`, the stub stores the entry origin and derives consent state from the served HTML — `accept` = presence of `data-consent-accept`, `bannerLoader` = `data-consent-loader` attribute URL, `bridge` = presence of `consent_update` in the HTML, `bridgeLoader` = `data-bridge-loader` attribute URL. `eval` containing `data-consent-accept` prints `missing`/`clicked` (clicked also fetches `bannerLoader`, pushes it to `resources`, sets `gtmReady`/`gtagReady`); `eval` containing `consent_update` and `dispatchEvent` prints `true` and fetches `bridgeLoader` the same way when a bridge exists. Every op appends a line to `SCRIPT_EXECUTION_STUB_OPS` (JSONL) so the self-test asserts grant-before-polls order independent of the poll eval expressions.
- D8. `assertArtifact` extension: `expectations.consent` = `{mode, grant:{step, result}?, coverage?}`; `expectations.reason` = a string means exact match, `true` keeps today's presence-only check. `runFixture` gains `expectations.ops` = ordered op names asserted from the stub ops log.
- D9. New fixtures under `fixtures/script-execution-gate/`: `banner-deferred-pass` (simple_banner/denied, `data-consent-accept data-consent-loader="/gtag/js?id=G-STUB456"` on the button, gtag stub loader under `dist/gtag/js`), `banner-firstpaint-pass` (simple_banner/denied, `/gtm.js?id=` first-paint script plus a markerless accept button), `banner-accept-missing-fail` (simple_banner/denied, first-paint loader, no marker), `external-cmp-pass` (external_cmp/denied, `consent_update` bridge in HTML with `data-bridge-loader="/gtm.js?id=GTM-STUB123"`), `external-cmp-bridge-fail` (external_cmp/denied, no `consent_update` in HTML, no loader), `consent-missing-fail` (container declared, no `privacy.consent`, no `src/data` needed). Fixture consent blocks match the config vocabulary already used by `fixture-simple-banner` and `fixture` inputs.
- D10. `consent-lifecycle.md` section 3 `external_cmp` row states the bridge contract: listens on `window` for `consent_update`, reads Consent Mode keys from `event.detail`; plus one sentence that the runtime gate grants through `[data-consent-accept]` on deny-first `simple_banner` sites. `verification-gates.json` `script-execution` description gains the grant path so gate consumers see the new contract.
- D11. `verify-consent-lifecycle.js` is untouched; its accept-marker finding stays review-only and `post-build-gate.md`'s description of it is unchanged (the runtime gate's marker failure is a separate gate).
- D12. Serial-solo run: one wave, one unit — every product change lands in `verify-script-execution.js` and its fixture tree, so one implementer keeps the change coherent; no worker worktrees.

## Interfaces

- `verifyScriptExecution(projectPath, analyticsConfigPath, baseUrl, distRoot)` — same signature; adds consent read + grant eval between `navigate` and deadline.
- Report: `baseReport` gains `consent: null`; populated per D5.
- Stub adapter ops: `open_tab`, `navigate`, `eval`, `network`, `stop` — no new adapter op (standing design).
- New env knobs (self-test only): `SCRIPT_EXECUTION_STUB_OPS` (ops JSONL path).

## Criterion → observation map

C1 (deferred-loader deny-first passes; report records mode, grant step, both checks; fails at base):
- Observation: `banner-deferred-pass` self-test case — exit 0, `checks={containerGlobal:true, loaderRequest:true}`, `consent.mode='simple_banner'`, `consent.grant={step:'click [data-consent-accept]', result:'clicked'}`, ops order `grant_click` before `poll_eval`/`poll_net`.
- Boundary: `verify-script-execution.js --self-test` fixture run (gate CLI → stub blepsis). State before: loader absent from `resources` at navigate; after: fetched on grant click.
- Failure caught: #485 — gate polls a deferred loader without granting → deadline fail on every round.
- Command: `bun run test:script-execution-gate`. Size: seconds. Rerun trigger: any change to the gate, stub, or fixture tree.
- Base-red: this case is the red-first reproduction of #485; at the base commit the fixture fails `checks did not hold within deadline` (recorded red below).

C2 (five sub-cases):
- `banner-firstpaint-pass`: exit 0, both checks true, `grant.result='clicked'` — first-paint loader unaffected by the extra click.
- `banner-accept-missing-fail`: exit 1, `reason==='SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING'`, `consent.grant.result='missing'`.
- `external-cmp-pass`: exit 0, `coverage='bridge'`, `grant.step='consent_update dispatch'` — ops order `grant_dispatch` before polls.
- `external-cmp-bridge-fail`: exit 1, `coverage='bridge'`, reason names the consent step, `checks={false,false}`.
- `consent-missing-fail`: exit 1, `reason==='SCRIPT_EXECUTION_CONSENT_MISSING'`.
- Boundary/state/failure: same stub boundary; catches silent pass on a site whose declared grant path is dead or undeclared.
- Command: `bun run test:script-execution-gate`. Size: seconds. Rerun: same trigger as C1.
- Limit stated (per design): the `external_cmp` dispatch is proven as expression and order through the stub; the recorded probe in `readiness.yaml` covers only the `simple_banner` click + network listing on real blepsis.

C3 (unchanged verdicts):
- Existing cases `gtm-pass`, `ga4-pass`, `gtm-missing-fail`, `no-config-noop`, `missing-config-path`, the three `open-tab-*` retry cases, and the adapter-op allowlist check: same exit/verdict expectations as base, plus config consent blocks per the inventory. `gtm-pass`/`ga4-pass` also assert `consent.mode='none'` and no `grant` key (guards D2's deny-first-only condition).
- Boundary: same stub. Failure caught: consent read/grant leaking into granted, noop, or retry paths.
- Command: `bun run test:script-execution-gate`. Size: seconds.
- EmDash wrapper part: `bun test --isolate ./.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts ./.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` (bun:test boundary; catches consent read breaking the probe/wrapper flow; the `./` prefix is required — a bare path is a name filter that runs zero tests). Size: seconds.
- Live rerun trigger (model/outside stage): `simple-banner.test.ts` runs the real blepsis browser against a deny-first `simple_banner` EmDash build — the real consumer replaying the stubbed contract. Inputs that force a rerun: gate eval expressions, the accept-marker convention, fixture banner HTML. It is not a configured `checks`/`merge_checks` stage; run it before merge evidence when those inputs change: `bun test --isolate ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts` (minutes, real Chrome via mintBrowserRuntime; its own browser-launch retry stays).

C4 (contract text):
- `consent-lifecycle.md` section 3 declares the `external_cmp` window bridge (`consent_update`, keys from `event.detail`) and the `simple_banner` runtime grant through `[data-consent-accept]`.
- Command: file content review at merge; nearest runner `bun run test:sb-consent-lifecycle` proves the verifier still matches the declared listener shape (its `addEventListener('consent_update'` regex is target-agnostic, so the window contract needs no verifier change). Size: seconds. Rerun: when section 3 or the verifier matcher changes.

## Condition tracing (decisions vs done-criteria)

- "Grant only on deny-first" (D2): traced through `pollContainerGlobal`/`pollLoaderRequest` — they never read `consent`; the only consumer is the grant branch. Violation (grant on `none`/`granted`) is observable: `gtm-pass`/`ga4-pass` assertions `consent.mode='none'` + absent `grant` fail if the branch widens; ops log shows `grant_*` lines. Case: existing pass fixtures.
- "Grant runs before polls" (D2): the stub ops log (`SCRIPT_EXECUTION_STUB_OPS`) is the kept state; `banner-deferred-pass`/`external-cmp-pass` assert `grant_*` before `poll_*`. A reorder (grant after deadline start, or after polls) fails the ops assertion and, for deferred/bridge fixtures, the verdict itself.
- "accept-missing is a named fail, not a poll" (D3): traced — `'missing'` returns before deadline/polls; ops log has `grant_click` and zero `poll_*` lines; asserted by `banner-accept-missing-fail`.
- "consent missing never reaches the browser" (D1): `consent-missing-fail` asserts ops log is empty (no `open_tab`), the traced state where the decision lives.
- "bridge absence falls to polls naming the consent step" (D4/D6): `external-cmp-bridge-fail` asserts `poll_*` ops ran and the recorded reason names the step.
- "noops/unreachable paths untouched" (D1 placement): `no-config-noop`/`missing-config-path`/`gtm-missing-fail` expectations unchanged; the consent read sits after the noop/container/provider branches, so a config-less path cannot reach it.
- "dispatch detail carries the declared Consent Mode keys" (D4): the stub does not evaluate `event.detail`; the fixture HTML declares the bridge and the design pins the exact expression — the proof is expression + order, limit recorded under C2.
- "report keeps existing keys" (D5): every existing `assertArtifact` expectation still asserts `verdict`/`checks`/`reason`; new keys are additive.

No new credential is named anywhere in the design; `akrogon status` shows no `Missing:` lines. No operator blocker.

## Waves (serial-solo: wave 1 holds the only unit)

- U1 (wave 1): everything.
  - Owns: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js`; `fixtures/script-execution-gate/bin/blepsis.mjs` + new fixture dirs + `gtm-pass`/`ga4-pass`/`gtm-missing-fail` config blocks; `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` config block; `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`; `.claude/skills/dev-build-astro/verification-gates.json` gate description.
  - Shared test resource: none (stub state/ops files are per-process temp files).
  - Land-first: none.

## Affected docs

- Agent docs: `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` (D10 contract text); `.claude/skills/dev-build-astro/verification-gates.json` script-execution description (D10).
- Human docs: none — `docs/reference-index.md` links whole skills, not this gate; `post-build-gate.md` describes `consent-lifecycle`, not `script-execution`; `gtm.md:332` stays accurate.

## Notes for review

- N1. Brief criterion 1 implies a pre-grant loader check could exist; the design's later correction replaces it with grant-first. Plan follows the design (grant first, no pre-grant network read).
- N2. Framework consent guidance contradiction (`consent-patterns.md` "no analytics requests before consent" vs provider instructions loading the loader pre-consent) is recorded in the chart's Off route; this leaf proves both loading patterns pass rather than resolving the guidance.
- N3. EmDash `fixture` writes `document.addEventListener('consent_update', …)`; `verify-consent-lifecycle` accepts any listener target. The declared contract (window listener) and the gate's window dispatch cover the generated-site shape; listener-target variance inside converted markup stays with the consent-lifecycle verifier, not this gate.

## Planning red record

Run: `akrogon run-check --name 'selftest-base-red' -- node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` on the test-side commit content before product code. `check selftest-base-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/consent-script-execution/implementation/check-selftest-base-red-1793270554816-1644118.log` (out/err captures sit beside it under `implementation/`).

Red lines recorded (each names the missing feature, i.e. the intended red):

- `fixture gtm-pass: expected consent.mode none, got undefined` — report lacks `consent` (D5).
- `fixture ga4-pass: expected consent.mode none, got undefined` — same.
- `fixture banner-deferred-pass: expected exit 0, got 1` — `SCRIPT_EXECUTION_FAILED ... containerGlobal=false loaderRequest=false` = #485 reproduced: no grant step, deadline expires.
- `fixture banner-firstpaint-pass: expected consent.mode simple_banner, got undefined` — passes at base (first-paint loader), red only on the new report keys.
- `fixture banner-accept-missing-fail: expected exit 1, got 0` — no marker check at base; the site passes silently.
- `fixture external-cmp-pass: expected exit 0, got 1` — no dispatch at base, deferred loader never loads.
- `fixture external-cmp-bridge-fail: expected reason checks did not hold within deadline (consent step: consent_update dispatch), got checks did not hold within deadline` — fails at base too, but without naming the consent step (D6).
- `fixture consent-missing-fail: expected exit 1, got 0` — no consent read at base; `privacy.consent` absence is silently ignored.

Green at base, unchanged-path cases that must stay green: `open-tab-retry-pass`, `open-tab-retry-exhausted`, `open-tab-nonretryable-fail`, `gtm-missing-fail`, `no-config-noop`, `missing-config-path` (`reason` presence-only checks kept as `reason: true`).

Green at base, EmDash criterion run: `check emdash-gate-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/consent-script-execution/implementation/check-emdash-gate-tests-1793270561810-1650615.log` — `bun test --isolate ./.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts ./.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts`, 3 pass 0 fail with the new consent block in the written config.

Planning note: the first red attempt ran before `bun install` (no `node_modules` in the worktree) and the new fixtures initially missed `.build-published.json` (required by `assertDistRoot`'s build binding); both fixed before the recorded run above.

## Checklist

- [ ] Gate: consent read + grant evals + report keys in `verify-script-execution.js` (D1-D6).
- [ ] Self-test green end to end: `bun run test:script-execution-gate` — all 15 cases pass including the new consent cases.
- [ ] EmDash gate tests green: `bun test --isolate ./.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts ./.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts`.
- [ ] `consent-lifecycle.md` section 3 declares the window `consent_update` bridge contract and the `[data-consent-accept]` runtime grant (D10).
- [ ] `verification-gates.json` script-execution description names the grant path (D10).
- [ ] `test:sb-consent-lifecycle` still green (verifier untouched).
- [ ] Live rerun of `simple-banner.test.ts` before merge evidence (real blepsis, deny-first banner build).
