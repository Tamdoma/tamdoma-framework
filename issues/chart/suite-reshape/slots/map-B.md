# Seat B territory map: suite-reshape

Independent inspection, 2026-10-19. Repository paths below are relative to `/home/ivan/Work/infra/tamdoma/framework`. No other suite-reshape slot was read. Inspected HEAD: `78dfe8cc10d90ca0390e9c95b615b48724d798af`.

## Critical path and evidence

- F1. Preserve the intake locks: identical assertions and verdicts, full verify once per leaf at merge, `checks: cheap`, `merge_checks: verify`, `merge_covers: [cheap]`. No speculative merges, sampling, deferred checks, or moving selftest into leaf checks.
- F2. Today `package.json:174-179` runs cheap → selftest → parallel core. Core has ten direct members, including two sequential rest lanes. `.claude/hooks/scripts/run-verify-stages.ts:86-114` awaits each stage, reports its wall/status, and prevents core after a red fast stage. Keep that behavior and the root-state guard.
- F3. I fetched these successful merge logs with `akrogon log <absolute-path>`. Registry rows are `issues/verify-runs.jsonl:666`, `:668`, `:676`. Log line references below refer to the returned log text.

| Source | Fast | Core/rest-b | rest-a | Meta script | Full stages |
| --- | ---: | ---: | ---: | ---: | ---: |
| L1 cadence-ideation, 2026-10-19, SHA `0233801` | 72.9 s | 661.4 s | 192.63 s | 420.74 s | 734.3 s |
| L2 launch-recovery, 2026-10-19, SHA `3b9cd95` | 69.8 s | 662.1 s | 190.21 s | 424.53 s | 731.9 s |
| L3 pool-parity, 2026-10-19, SHA `010aa85` | 77.4 s | 655.6 s | 189.12 s | 420.18 s | 733.0 s |

- L1: `issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-verify-1792372261662-3863855.log`, stage lines 153/3370, lane lines 17027/17613.
- L2: `issues/open/emdash-launch/launch-recovery/launch-recovery/implementation/check-verify-1792373999918-336448.log`, stage lines 153/3370, lane lines 17251/17835.
- L3: `issues/open/satellite-plan-fit/pool-parity/pool-parity/implementation/check-verify-1792378782429-2313376.log`, stage lines 153/3370, lane lines 16985/17567, capture details 17349-17363.
- F4. L3's 77.4 s fast stage is cheap 25.55 s + selftest 51.86 s (3992/13009). Rest-b alone controls core. Other direct members finish within 104.80 s (15765), except rest-a at 189.12 s. Registry start/end includes another 2.91 s beyond stages, so “12 min” is principally suite time.
- F5. L3 storefront-evidence consumes 359.36 s: six default-capture tests take 44.93–45.19 s each, and the default-versus-no-card comparison takes 89.14 s. There are seven identical default CLI invocations plus one no-card invocation, and a separate stub invocation (`.claude/skills/test-verify/test/storefront-evidence.test.ts:31-49`, `:78`, `:114`, `:146`, `:183`, `:238-267`, `:269`, `:284`). Reuse removes six default captures, about 270 s of work, without removing an assertion. Keep the two real capture modes and the stub distinct.
- F6. L3 rest-b excluding meta is 235.41 s. Its larger remaining members include emdash e2e 60.13 s, variant parity 48.99 s, version migration 22.61 s, cf-pages 12.05 s, MPA 12.22 s, and MPA meta 11.70 s. Optimizing unrelated core members cannot shorten today's wall.
- F7. Same-load arithmetic, not a benchmark: sharing alone gives about `77 + 656 − 270 = 463 s` (7.7 min). A separate meta lane alone gives about `77 + max(420,235,189,105) = 497 s` (8.3 min). Both give about `77 + max(150,235,189,105) = 312 s` (5.2 min). These are projections before added contention. The intake's 6–8.5 min is a planning estimate, not a measured combined result.

## Material forks for the destination

- Q1. Should the seven default captures share one per-file, per-invocation immutable output directory, or retain fresh captures? Sharing saves about 270 s and browser churn but couples consumers to one capture result, while fresh captures retain the repeated cost. Recommend sharing outputs, with each assertion reading fresh parsed JSON, rather than sharing a live browser/page or persisting results across runs.
- Q2. Should meta become one direct core member, join rest-a, or remain in rest-b? Its own lane preserves both remaining rest orders and minimizes coupling, joining rest-a creates a projected 339 s lane after capture sharing, and leaving it serial costs about 150 s after sharing. Running every rest-b member concurrently invites browser/install contention without further evidence. Recommend one new core member only.
- Q3. How should shared setup failure reach the existing tests: retain the CLI result and let every existing status assertion fail, or throw from a suite setup hook? The first preserves independent test execution and named failures, while a throwing hook can prevent assertion bodies from running. Recommend retaining the result, preserving every status assertion and stderr, and cleaning the shared directory after all consumers.
- Q4. Should this be one leaf containing capture sharing plus the single lane move, or two ordered leaves? One leaf incurs one full merge suite and has a small combined diff, while two allow separate landing but pay two full merge runs and validate an intermediate layout. Recommend one leaf, with targeted checks before its one full merge check.
- Q5. What proves speed and precision: the same cases/assertions with retained failure-reporting tests and measured full merge wall, or counts and estimates alone? Counts cannot prove verdict equivalence, and estimates cannot prove load behavior. Recommend retaining assertions/test identities, exercising a shared-capture failure, retaining alias/failure propagation checks, and recording per-script times, revision, Bun version and host load at the full merge check. Do not add an earlier full verify.

## Why rest-b is sequential, and resources per member

F8. The sequence originates in the earlier “rest” catch-all and preservation of EmDash order, not a demonstrated global resource lock (`issues/chart/verify-speed/forks/verify-shape.md:31`, `:100-105`). Today's alias test explicitly requires unit before e2e in one rest lane (`.claude/hooks/tests/verify-aliases.test.ts:524-545`). Current fixture installation uses fresh copies, so historical install → unit → e2e shared-directory reasoning should not be assumed current. Preserve the existing order anyway. I found no shared resource requiring **meta** to follow the other members.

In this table, “none found” means no cross-member mutable resource found in the inspected entry/test paths, not proof against all imported behavior. All process-level lanes still share CPU, memory, disk, and dependency download caches. Names omit the common `test:` prefix. `A` = `.claude/skills/dev-build-astro`, `V` = `.claude/skills/test-verify`, `B` = `.claude/skills/test-audit-backlink-portfolio`.

| Members | Resource evidence and required ordering |
| --- | --- |
| T1 sb-offer-privacy; sb-offer-reservation; sb-offer-scoping | Separate per-case mkdtemp roots, no cross-member mutable resource found. `A/test/offer-privacy/run-fixtures.ts:236`, `offer-reservation/run-fixtures.ts:111`, `offer-scoping/run-fixtures.ts:526`. |
| T2 sb-pattern-page-url; sb-pitch-selftests | Pure URL cases and read-only pitch fixtures, none found. `A/kit/pattern-page-url.test.ts:1`; `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js:39`, `verify-pitch-motion-mount.js:117`. Keep the nested two-command pitch script intact. |
| T3 sb-mpa-meta | Copies into mkdtemp, corrupts its own files, launches MPA there with explicit helper env. Shares source node_modules read-only. `A/test/mpa-navigation/run-meta.test.mjs:14-43`. |
| T4 sb-bootstrap-image-slots | Read-only goldens; missing-version case writes a timestamp-named temp root, a possible collision across simultaneous copies of this same test, not a meta dependency. `.claude/skills/design-bootstrap-image-slots/test/helpers/golden-file.mjs:3`, `test/missing-version-json.test.js:10-14`. |
| T5 emdash-kit; e2e:emdash-kit | Unit cache/worker tests use fresh copies; e2e uses its own copy, local DB, build and server. Ephemeral port reservation has a release-before-bind race. Unique e2e evidence root from `package.json:22`; `A/test/emdash-kit/cache-response.test.ts:13`, `e2e.spec.ts:74-90`; order enforced by the alias test, not a found shared DB. |
| T6 hero-check; action-check | Read-only fixture runners, plus action regression mkdtemp. None found. `.claude/skills/design-create-compositions/test/verify-hero-check-fixtures.js:10`, `verify-action-check-fixtures.js:14`, `action-function-regressions.test.ts:23`. |
| T7 e2e:hero-small-h1; e2e:action-activation | Separate fresh fixture copies/builds/node_modules and browser runners. `A/test/hero-small-h1/run.js:15`, `action-activation/run.js:11`. No shared fixture output found. |
| T8 mpa-navigation; lead-trigger; remote-image; version-migration | Each uses a fresh fixture copy. Lead HTTP and remote proxy bind port 0. Source paths: `A/test/mpa-navigation/run.js:22`, `lead-trigger/run.js:11,164`, `remote-image/run.js:31,60`, `version-migration/run.js:14,145`; proxy-control has its own mkdtemp (`proxy-control.js:9`). None requiring meta ordering found. |
| T9 variant-parity | One owned browser, fresh contexts, port-0 HTTP, mkdtemp output. `A/scripts/verify-variant-parity.ts:87,208,288,297`. Shared host browser load, no shared profile/output found. |
| T10 cf-pages-deploy | Tests replace process.env/global fetch and PATH within their Bun process, so do not introduce concurrent cases. Temp work copies and a port-0 smoke server. `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts:26-63`, `shutdown-core.test.ts:12-55`, `url-smoke.test.ts:41,189`. Separate process from meta avoids those globals. |
| T11 cf-workers-setup; cf-domain-purchase | Setup mkdtemp; purchase temp fixtures and process-local test-spec env. `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts:41`; `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts:51`, `purchase-approval.test.ts:410-420`. No shared live account transaction found in these fixture commands. |
| T12 migrate-deploy-workers:typecheck | `tsc --noEmit`, no runtime server or write resource. `package.json:191` identifies the command; no meta ordering need found. |
| T13 sb-offer-reporting; sb-cf-domain-meta; sb-lens-meta | Reporting corrupts scratch copies, meta runners use separate mkdtemp trees. `A/test/offer-forms/reporting.test.ts:23`; `.claude/skills/dev-cf-domain-purchase/test/run-fixtures-meta.test.mjs:15`; `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures-meta.test.mjs:16`. |
| T14 backlink-coverage; backlink-pull-rebuild; backlink-pack-selection; backlink-analysis-completion | Separate scratch workspaces, none found. `B/test/coverage-unavailable.test.ts:42`, `coverage-inventory.test.ts:103`, `pull-rebuild.test.ts:21`, `pack-selection.test.ts:52`; `B/scripts/verify-analysis-completion.ts:43`. |
| T15 backlink-single-cohort-benchmark; backlink-validation-fixtures; backlink-promotion-map; backlink-kit-smoke | Read-only benchmark/validation/kit fixtures, none found. `B/scripts/verify-single-cohort-benchmark-fixture.py:8`, `verify-validation-fixtures.py:100`, `kit-smoke-check.py:7`; `B/test/promotion-map.test.ts:17`. Keep today's promotion-map invocations, including the cheap-stage invocation. |
| T16 meta-content-coverage | mkdtemp output, committed dist/project read-only, stub env copied to children. `V/test/storefront-evidence.test.ts:37-64`; repair cases copy dist into their own scratch (`storefront-capture-repairs.test.ts:35-54`). Static server binds port 0 (`.claude/skills/_shared/libraries/static-http.mjs:79`), Chrome CDP uses port 0 and owned runtime/profile (`page-measure.mjs:414-429,513-532`). Spaced-checkout cases clone/install into separate roots (`V/test/spaced-checkout.test.ts:55-70`). No cross-member resource requiring serialization found. |
| T17 ecommerce-coverage; stem-sampling | E-commerce reads fixtures; stem uses its own scratch for synthetic input. `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts:94`, `verify-stem-sampling.ts:214`. None found. |
| T18 offer-import-gate; offer-tracking | Import selftest uses mkdtemp; tracking has its own output root, browser/context, and port-0 HTTP. `.claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js:413`, `verify-offer-tracking.ts:132-134,345,408`. None requiring meta ordering found. |
| T19 data-led-pr-campaign; journey-diffusion | PR script tests use scratch roots; diffusion scorer's CLI case has its own temp input/output. `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs:28`, `press-release-scripts.test.mjs:28`; `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts:235`. None found. |
| T20 proper-noun-consistency; cast-draft-changelog; verify-spec-contracts; invariant-adherence; technical-page-inventory | Proper-noun/invariant/spec checks read fixtures/specs. Changelog and page-inventory writes are in scratch roots. `V/scripts/verify-proper-noun-consistency-fixtures.ts:24`, `verify-invariant-adherence-fixtures.ts:37`, `verify-spec-contracts.ts:196-200`; `.claude/skills/cast-draft-changelog/test/run-fixtures.ts:15`; `.claude/skills/test-audit-technical-seo/test/page-inventory.test.ts:112`. None requiring meta ordering found. |

## Practitioner evidence, fetched 2026-10-19

- S1. Steve Bell, Buildkite, [Beyond basic test splitting](https://buildkite.com/resources/blog/beyond-basic-test-splitting-buildkite-s-approach-to-test-suite-parallelization/), published 2024-12-18, updated 2025-10-24. Warns that splitting below file level repeats startup overhead, stale duration history misbalances lanes, and flaky failures erase speed gains. Applied here: eliminate repeated setup first, retain coarse commands, measure the resulting longest lane. Its retry/muting features are not proposed.
- S2. Microsoft Playwright maintainers, [Sharding](https://playwright.dev/docs/test-sharding) and [Parallelism](https://playwright.dev/docs/test-parallel), undated living docs, fetched on the date above. File granularity limits balance; parallel processes cannot share ordinary globals, repeat setup, and must use unique output paths. Applied here as scheduling/isolation guidance, not a proposal to migrate Bun tests to Playwright.
- S3. Microsoft Playwright maintainers, [Fixtures](https://playwright.dev/docs/test-fixtures), undated living docs, fetched on the date above. Shared browsers are distinct from isolated contexts, worker fixtures run once per worker rather than once across all shards, and fixture setup has its own timeout. Share finished immutable capture artifacts within this Bun file, not a cross-worker browser or mutable context.
- S4. Martin Fowler, [Eradicating Non-Determinism in Tests](https://martinfowler.com/articles/nonDeterminism.html), 2011-04-14, fetched on the date above. Building an immutable fixture once can save expensive setup, but mutation and failed teardown make reuse more error-prone. His resource-leak and isolation warnings apply here. Quarantine/deferred checks are outside the intake locks.

## Lifetime pitfalls

- R1. Parallel load can change screenshot/timing behavior, browser startup deadlines and disk/install latency. L1–L3 playback-probe already ranges 44.96–104.98 s. Retain actual failures and measure host load, do not turn a load-induced red into a pass with retries or relaxed assertions.
- R2. Hidden state includes fixture writes, inherited env, browser ownership tags, local DBs and free-port reservation races. Fixture installation now uses mkdtemp and `--backend=copyfile` (`.claude/skills/_shared/libraries/fixture-install/index.mjs:28-60`), but still shares dependency cache/network capacity. Sharing a live page would introduce state the artifact-only design avoids.
- R3. Lane drift returns when new commands accumulate in rest-b. Existing alias tests check duplicate reachability and baseline coverage (`.claude/hooks/tests/verify-aliases.test.ts:477-494` and `:288`), but neither proves balanced durations nor catches every duplicated nested test execution. Inspect recorded slowest-lane timings when adding heavy tests, without introducing a second executable inventory.
- R4. Reuse can silently go stale if future tests vary CLI flags, fixture inputs, viewport or env. Default capture currently includes widths 360 and 1440 (`.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:28`), despite the test header emphasizing 360. Preserve defaults, all routes, the no-card comparison, the stub case and separate mutated-dist repair cases. Never persist the shared capture beyond this invocation.

## Measurement and recommendation

- A1. No further pre-fork full run is needed. I ran the small overlap probe below at inspected HEAD with Bun 1.4.3: real capture timing test passed (1 test, 9 assertions, 47.25 s), variant-parity exited 0, and both completed within 48.95 s. One probe supports browser/resource independence, not full-load equivalence or a measured 5.2-minute suite. No paid model calls or repository code changes were made.

```bash
cd /home/ivan/Work/infra/tamdoma/framework
python - <<'PY'
import subprocess,time,json
commands=[['bun','test','./.claude/skills/test-verify/test/storefront-evidence.test.ts','--test-name-pattern','per-route timings'],['bun','run','test:variant-parity']]
runs=[(cmd,time.monotonic(),subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)) for cmd in commands]
for cmd,start,proc in runs:
 output=proc.communicate()[0]
 print(json.dumps({'command':cmd,'exit':proc.returncode,'wall_s':round(time.monotonic()-start,2),'output':output[-2200:]}))
PY
```

- A2. Recommend one leaf: share only the seven identical default capture outputs, retain every existing assertion and distinct capture mode, move the complete meta command from rest-b to direct core exactly once, preserve the remaining lane order and failure contracts, and use its single full merge run to establish the actual gain. Sharing reduces total work and browser churn; the extra lane reduces elapsed time. Neither requires a new service, persistent cache, sharder or broader suite refactor.
