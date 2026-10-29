# Plan: verify-lane-balance

Source: brief.md + design.md. Base = worktree HEAD `9adce2ce5` (chain-recorded-audit merged). Numbers below come from that sha's green merge-verify log `issues/open/merge-verify-time/chain-recorded-audit/implementation/check-verify-1793196617900-357989.log` (run `7f22165c`, 2026-10-28T14:04Z, per-script `Done in` lines).

## Measurements at base

| lane | sum of `Done in` | setter |
|---|---|---|
| cheap stage wall | 15.0s | — |
| core stage wall | 319.5s | rest-d |
| rest-a | 227.8s | test:emdash-kit 89.1, test:e2e:emdash-kit 60.3, test:lead-trigger 27.8, test:satellite-update-discard 24.0 |
| rest-b | 263.7s | test:version-migration 111.7, test:sb-hero-first-paint 45.6, test:audit-design-impeccable 28.5, test:committed-site-env 24.8 |
| rest-c | 199.6s | test:factory-update 84.3, test:offer-tracking 42.0, test:satellite-network-plan 29.3 |
| rest-d | 319.5s | test:satellite-network 168.6, test:variant-parity 56.0, test:lighthouse-floor 41.6, test:renderer-expectations 19.1 |
| core direct | wall = member | test:cf-workers-deploy 122.8, test:motion-probe 105.8, test:audit-satellite-network 96.0, hooks:selftest 77.6, test:meta-content-coverage 65.1 |

Total cheap+core = 334.5s. Budget = 240.6s (4.01 min). Core must land ≲ 225s.

## Decisions

- D1: move `test:satellite-network` (168.6s) and `test:variant-parity` (56.0s) out of `rest-d` into `framework:verify:core`'s direct `bun run --parallel` set. No lane can go under ≈228s while satellite-network sits inside a sequential lane (rest-d's non-network remainder alone is ~150s, other lanes' own floors push any lane holding it past 228s), which leaves <13s of margin for cheap+contention. As a direct member its 168.6s runs in parallel instead of summing into a lane. `test:variant-parity` moves too: leaving it in a lane keeps one lane ≈205–228s and shaves only a few seconds; joining the direct set caps each lane at ~196s. New core members appended after `test:meta-content-coverage`, satellite-network first.
- D2: redistribute the remaining lane members with LPT so all four lanes sit at ~196.5s; membership lists in D7. Lane order within a lane is arbitrary otherwise; `test:emdash-kit` stays immediately before `test:e2e:emdash-kit` in rest-a (pinned pair).
- D3: no script moves into `framework:verify:cheap`. Cheap's wall is already the smaller stage; a heavy script there raises cheap's wall to its own duration and loses more than it gains.
- D4: measurement method — run `bun run framework:verify` in this worktree at base (before the package.json edit) for this leaf's own before/after evidence, re-parse `Done in` lines for per-script and per-lane times, then repeat after the edit. The 2026-10-28 merge log supplies the planning table; the leaf's recorded before/after uses its own runs per the brief's wording.
- D5: contention check — compare each moved script's `Done in` in the head run vs the base run; flag in the report if `test:satellite-network` or `test:variant-parity` grows >15% under the new parallel set. Open question from design ("does CPU contention change") is answered by these measurements, not assumed.
- D6: criterion 3 fallback — if the head verify total is not <240.6s, keep the best measured arrangement only if it also fails, then report the measured floor and the setting script/lane and stop without claiming done.
- D7: new package.json membership (D1+D2 applied):
  - core direct set: `hooks:selftest test:render-satellite test:variant-review test:cf-workers-deploy test:recording-replay test:audit-satellite-network test:motion-probe framework:verify:rest-a framework:verify:rest-b framework:verify:rest-c framework:verify:rest-d test:playback-probe test:port-parallel test:meta-content-coverage test:satellite-network test:variant-parity`
  - rest-a (≈196.5s): `test:emdash-kit test:e2e:emdash-kit test:drip-cadence test:satellite-fixture-network test:satellite-anatomy test:check-extracted-entries test:section-required-fields test:gtm-import-gate test:satellite-shutdown-proof test:script-execution-gate test:technical-page-inventory test:sb-bootstrap-image-slots test:backlink-coverage test:backlink-pull-rebuild test:backlink-pack-selection test:canonical-section-coherence test:sb-consent-lifecycle test:site-url test:sb-route-source test:analytics-apply-gate test:sb-pitch-selftests test:sb-h1-meta test:sb-archetype-intent test:backlink-single-cohort-benchmark test:ahrefs-client test:sb-markdown-leak test:sb-offer-privacy test:sb-offer-reservation test:stem-sampling test:markdown-field-coverage test:report-coverage`
  - rest-b (≈196.5s): `test:version-migration test:audit-design-impeccable test:satellite-update-discard test:sb-mpa-meta test:homepage-design test:motion-coverage test:e2e:action-activation test:e2e:hero-small-h1 test:section-content-purity test:n1-content-source test:canonical-data-sources test:sb-lens-meta test:sb-arch-selftests test:satellite-network-paths validators:verify-render-coverage-fixtures test:cf-domain-purchase test:section-traceability test:offer-import-gate test:href-gate test:schema-conformance test:backlink-validation-fixtures test:network-link-plan test:hero-check test:satellite-vocabulary-enums test:sb-cf-domain-meta test:journey-diffusion test:file-route test:consent-jurisdiction test:ecommerce-coverage test:invariant-adherence`
  - rest-c (≈196.5s): `test:factory-update test:lighthouse-floor test:committed-site-env test:cf-pages-deploy test:satellite-content test:ahrefs-env-runner test:extract-template-family test:lens-connector test:provider-discovery test:entity-identity test:integrations test:redirect-continuity test:data-led-pr-campaign test:cf-workers-setup validators:verify-motion-vocabulary-fixtures test:sb-offer-reporting test:backlink-analysis-completion test:token-contrast validators:verify-mockup-coverage-fixtures hooks:verify-mojibake integrations:verify test:local-business-coverage validators:verify-image-slot-coverage-fixtures test:mockup-refine test:approved-page-data test:sb-offer-scoping test:nonindexable-archetypes test:landing-census test:proper-noun-consistency test:sb-pattern-page-url test:verify-spec-contracts`
  - rest-d (≈196.5s): `test:sb-hero-first-paint test:offer-tracking test:satellite-network-plan test:lead-trigger test:renderer-expectations test:mpa-navigation test:satellite-network-decommission test:cast-satellite-status-report test:remote-image test:image-prop-wiring test:migrate-deploy-workers:typecheck test:cast-draft-changelog test:action-check test:satellite-tokens test:satellite-network-blueprint test:mockup-prefix hooks:verify-libraries test:variant-plan test:sitemap-finalizer test:composition-rules test:font-delivery test:sitemap-shape validators:verify-fixtures test:nav-closure test:sb-404-gate test:analytics-id-gate test:backlink-kit-smoke test:page-map test:index-urls-runner validators:rule-consistency validators:verify-repo-paths-fixtures test:font-inputs`
  - `test:version-migration` (111.7s) keeps the rest-b name on the lane it lands in; the pin only forbids `test:variant-parity` in rest-b — variant-parity is in core direct, so it holds.
- D8: membership counts may shift ±1–2 scripts if the implement run's per-script times differ from the planning table; the binding invariants are lane sum ≤ ~210s and every pin in `verify-aliases.test.ts` green. Record the final lists in the report.

## Read-first

- `package.json` lines 178–183, 223 (the five edited script bodies)
- `.claude/hooks/tests/verify-aliases.test.ts` — closure preservation, duplicate-reach, lane pins (rest-b ≠ variant-parity, emdash pair order, namespace, disjoint lanes)
- `.claude/workflow/scripts/contracts-verify.ts` — `reachableScriptNames`, `collectFrameworkVerifyEvidence`
- `.claude/hooks/scripts/run-verify-stages.ts` — stage `wall_time=` output
- `issues/verify-runs.jsonl` — run records; 4.01 min bound source
- `issues/timings.jsonl` — check durations

## Interfaces / constraints

- `bun run --sequential --no-exit-on-error` lane bodies; `bun run --parallel --no-exit-on-error` core body. Only membership tokens move.
- `verify-stage <stage> wall_time=<s> exit_code=<n>` lines in the verify log are the timing observation.
- Per-script evidence: `<member>|<script>|<output>` prefixed lines ending `Done in <X>s` (bun run's per-script timing).
- Ports are ephemeral (`127.0.0.1:0` env-allocated) and browser-owner is built for concurrent runs; no fixed-port or single-browser-owner pair exists, so no placement forbids concurrency. `test:port-parallel` and `test:browser-owner` cover that class already.
- Env: `akrogon status` shows no `Missing:` lines; env_names is empty.

## Waves

Serial-solo: one unit, A implements inline (no workers).

- U1 — paths owned: `package.json`; leaf artifacts under `implementation/`. Steps:
  1. `akrogon run-check --name verify-base -- bun run framework:verify` at base tree (uncommitted), save log path.
  2. Edit the four rest lists and core membership per D7.
  3. `akrogon run-check --name verify-head -- bun run framework:verify`, save log path.
  4. Parse both logs: stage `wall_time=` sums, per-lane `Done in` sums, per-script pass/fail; write `implementation/report.md` with before/after tables per stage and lane.
  5. `akrogon run-check --name aliases -- bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` (closure + pins green).
- No agent or human doc is affected.

## Criterion map

- C1 (<4.01 min total, < base total, before/after per stage and lane): observed by `verify-stage framework:verify:cheap/core wall_time=` lines in the two run logs; sum <240.6s and < base sum. Command: `bun run framework:verify` (existing script, one direct product invocation; per-stage `bun run framework:verify:cheap` / `:core` equivalence holds since the wrapper adds no work). Size: minutes. Rerun trigger: any change to lane membership, member durations, or verify runner; inputs are package.json + the checkout; consumers replaying it are merge verify runs recorded in `verify-runs.jsonl`. Checked conditions: total <240.6 AND < base (both halves observed, not one); per-stage and per-lane before/after numbers appear in the report.
- C2 (same scripts, same count, same results): observed two ways — (a) `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` proves every base script name and test file stays in the framework:verify closure and nothing is reached twice across cheap+core (size: seconds; rerun on any package.json script edit); (b) report compares the per-script `Done in` / pass-fail sets parsed from base vs head run logs, which must match exactly. No new test file needed: the alias suite already proves structural parity and the run logs are the empirical proof; a test asserting timing or log parity would need new machinery or re-run the 4-minute verify inside a test, rejected by the smallest-real-boundary rule.
- C3 (fallback floor report): only if C1 unreachable; report names measured floor and the setting script/lane, leaf stops via `akrogon phase ... failed`.

## Risks

- R1: contention on the two moved scripts under the direct set inflates them (D5 threshold 15%); if a moved script balloons past ~190s it re-becomes the wall and arrangement must be re-tuned (move variant-parity back into a lane first, re-measure).
- R2: run-to-run variance on this host; margin target is ≥15s under 240.6s. If the first head run lands 225–240s, re-tune once before concluding (heaviest lane member out, repeat).
- R3: `akrogon verify` merge_check re-runs the whole suite; the new arrangement must also hold under that invocation — it is the same `framework:verify` script, so covered.
