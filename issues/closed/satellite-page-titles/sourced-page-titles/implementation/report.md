# Implementation report: sourced-page-titles

## Result

All five done-criteria proven green on HEAD `eeee5fe89`. `akrogon verify` (checks.cheap) green: `check-cheap-1792587169955-638011.log`, "verify leaf eeee5fe89fdd726d8aaf95ddc9d30cd40e04e9fd: green".

Base: `6e35a47d8` (refreshed onto origin/main at implement start; prior base `51285a0b0`, prior head `1797768eb`, rebased cleanly). Head: `eeee5fe89`.

## Changed files and reasons

Product code (worker commits, cherry-picked):
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`88eab816f`, U1) — `display_title` ternary: provider_review→provider_name, service_city→city, geo_cluster→geo_scope, else the original chain. D1.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`60bac534a`, U2) — planSites retitle: snapshot-carried `display_title` for snapshot-covered slugs, `personaDoc.business_name` for uncovered home, fresh objects via `.map`. D2.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `render-sites.ts`, `modules.json`, `renderers/1.8.8/` (`3a3ba204c`, U3) — `<title>` drops the ` | business` suffix when title equals business name; frozen 1.8.8 bundle. D3.

Docs: `arch-differentiate-satellite-anatomy/SKILL.md`, `kit/quickref.md` (U1 commit) — title-source sentences now name the three sourced kinds. D5.

Re-records through sanctioned writers: `test/fixtures/plumbing-plan-baseline.json` (`75c457037`, U4; 8 of 135 hashes changed — sitemaps, schemas, eligibility binding), `renderer-expectations/1.0.0`–`1.6.3` (`034c64e2`, U5), `1.7.0`–`1.8.8` (`6e7d24c7e`, U6). Byte-freeze `partner_business.sitemap.json` re-record produced identical bytes (fixture city names titleize identically) — no change needed.

A-side test corrections (all committed with Test-Change trailers):
- `network-plan.test.ts` (`d12f8a0fb`) — U2's verified mismatch: the criterion-3 fixture re-rendered old-title schema only for site-2; generalized to all three sites. Reproduced: staged home payload `"Home"` vs snapshot `"Standard Maple Brief"` on site-3.
- `site-draws-preview.test.ts` (`cfc19a912`) — preview-vs-written sitemap now applies the design-D2 retitle rule to the preview side (preview deliberately keeps draw-time titles); other fields still byte-exact.
- `favicon-e2e.test.ts` (`e25150a7a`) — repinned exhausted-upgrade `to_version` 1.8.7→1.8.8 (same pattern as `8832aa5d8`; real output was `VARIANT_SPREAD_EXHAUSTED` on a now-legacy target).
- `dilutor-fit.test.ts` (`45ac0611e`) — shortage page now prefers a non-home slug: the halt's subject is the retitled business_name while `previewFitInput` shows draw-time 'Home'.
- `prepare-briefs-live-plan.test.ts` + `no-test-respawn.test.ts` (`eeee5fe89`) — plan-phase helper extraction fallout: restored the dropped `os` import (real ReferenceError); repointed the prepare-briefs-spawn guard at `test/live-plan-run.ts`.

## Proof results (all through `akrogon run-check` on HEAD `eeee5fe89` unless noted)

- C1 home business_name + schema/anchor: `w1-network-plan: 0` (41 pass incl. the new home test); `w1-link-alloc: 0` (anchor leg).
- C2 sourced titles: `w1-anatomy: 0` (`validateSourcedTitles`), `final-network-plan: 0` (181 pass).
- C3 snapshot carry: inside `final-network-plan` — replan against old-title snapshot completes, titles preserved.
- C4 assemble frontmatter: `c4a-final: 0` — home frontmatter is business_name, provider_review is provider_name, real live-plan chain.
- C5 frozen 1.8.8: `w1-render: 0` / `final-render: 0` (177 pass incl. `render-frozen-titles`); `final-expectations: 0` — all 23 version expectations reproduce + "current source reproduces frozen 1.8.8" + scenarios.
- Other suites: `final-content-2: 0` (308 pass), `final-fixture-network: 0`, `final-drip: 0` (16 pass), `final-network: 0` (95 pass), `hooks:typecheck` clean (u1/u2-typecheck logs + final verify).

Wave notes: U2 returned a verified test mismatch (fixed by A's `d12f8a0fb`); U4 reported the `dilutor-fit` red which was caused by the leaf's own retitle (fixed by A's `45ac0611e`, not pre-existing — verified by the failing expectation's provenance: `previewFitInput` vs retitled sitemap subject).

## Known limitations

- D7: `dilutor-eligibility.json` artifacts recorded before this change in not-yet-deployed networks will halt `PLAN_FIT_STALE` on their next plan; remedy is the existing dilutor-fit rerun. Accepted by design.
- The `1.8.8.json` expectations file recorded inside U3's freeze reflects pre-title seed bytes and was superseded by U6's re-record on final code.
- `framework:verify` (merge_checks) not run — reserved for merge per protocol.

## Unverified criteria

None.

## check.fix repair — merge attempt 50f45298 rejection

Red merge ending routed to A. Rejected run: `akrogon verify --attempt 50f45298-d1d0-4897-abcc-2b20405cabcc` exit 1 on base `70541b90a` / head `4ce7466e6` (recorded in review-B.md). Failing output's leaf-caused unit: `test:renderer-expectations` — `expectations 1.9.0 reproduce` and `current source reproduces frozen 1.9.0` both mismatched on site-2.

Cause: main shipped frozen renderer 1.9.0 (variant-pool release) while this leaf froze 1.8.8; B's rebase correctly kept main's current-version declarations, leaving current source (1.9.0 + the equal-title suffix rule) drifted from frozen 1.9.0, and the upstream 1.9.0 expectation recorded against pre-title fixture seeds.

### Reproducing command (narrowest red on the rejected head)

`bun .claude/skills/dev-render-satellite/test/record-expectations.ts` — red on `4ce7466e6` (`check fix-repro-red: 1`), same two failures as the rejected run.

### Repair commits (on top of `4ce7466e6`)

- `192e5a702` — integrate the suffix rule as frozen **1.9.1**: `RENDERER_VERSION`/`modules.json` → 1.9.1, `freeze-renderer.ts` produced `renderers/1.9.1/` + `1.9.1.json`, `1.9.0.json` re-recorded through `record-expectations --record` for the new seed bytes, `favicon-e2e` repinned `to_version` 1.9.1, `render-frozen-titles` repinned to the shipped 1.9.1 bundle. All test files carry `Test-Change:` trailers.
- `5a947e5c1` — test steering fix: `variant-assignment.test.ts` occupancy test's planted `file@1.7.0` must parse on its own renderer; the CURRENT-bump re-seeded s-4's draw onto `hero-band` (absent on 1.7.0). Same fragility class main fixed in `022900d66`; the test now picks a seeded network id whose s-4 draw is valid on both tables. Red at 1.9.1 proven, green at 1.9.0 in a detached worktree (`check fix-va-at-190-rerun: 0`), green after the steer (`check fix-va-test: 0`, 33 pass).

### Proof on repaired head `5a947e5c1` (base `70541b90a`)

- Reproducing-command rerun: `check fix-repro-rerun: 0` — all 24 versions reproduce, `current source reproduces frozen 1.9.1`, scenarios green.
- Full render suite: `check fix-render-suite-3: 0` (the earlier `fix-render-suite: 1` red was this leaf's own seed change in variant-assignment — fixed by `5a947e5c1`, one retry `fix-render-suite-retry: 1` kept it red until the fix).
- `akrogon verify` (checks.cheap): green receipt on `5a947e5c1` (`check-cheap-1792589547356-3114079.log`).

### Non-causal reds from the rejected run — retry/base dispositions

- `test:offer-tracking` (F3): **inconsistent** — green retry on head (`check fix-f3-offer: 0`), green on base `70541b90a` (`check fix-base-f3-offer: 0`). Both logs kept.
- `hooks:selftest` (F2): red retry on head — `bun runtime pin` (`Bun.revision` not the pinned prefix; environment bun, code untouched by the diff) plus two load-dependent `phase-capture` hook timeouts that did not recur on base. On base `70541b90a` the same command is red on `bun runtime pin` only (`check fix-base-f2-selftest: 1`), a named test failing identically on head and base → known-red; the timeouts are flaky-inconsistent.
- `test:remote-image` (F4): deterministic `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` on head, identical on base (`check fix-base-f4-remote-image: 0`, `check fix-f4-remote-image: 0`, `fix-f4-remote-image-r2: 0`) → known-red; note the script exits 0 despite the failed assertion, so both runs log the failing output.

`verify --attempt`/`--known-red` merge-scope runs are unreachable from check.fix (scope resolves merge only for merge-phase callers); base runs above supply the equivalent known-red evidence for the next merge attempt.

## check.fix pass 2 — merge attempt d3feb86d rejection

Second red merge ending routed to A. Rejected run: `akrogon verify --attempt d3feb86d-f3eb-48d1-ba71-44c7d3940d74` exit 1, unchanged-head retry exit 1, and `verify --attempt ... --known-red` exit 1 (causal-fit fail: the base ran the hook suite clean while the head timed out). Rejected base `70541b90a`, rejected head `5a947e5c1` — still the checked-out head, unchanged this pass.

Rejected-run failing units and this pass's evidence on head `5a947e5c1`:

- `hooks:selftest` (the rejection's only exit-causing red unit): two beforeEach/afterEach timeouts — `phase-capture captureStage` (unnamed) and `a failing second prepareRun still removes the first scratch root` (120s timeout; also a wrong error string downstream of the timeout). Narrowest reproducing command `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests` run on this head: `check fix2-selftest-repro: 1` — but the only fail is `bun runtime pin`, proven on base in pass 1 (`check fix-base-f2-selftest: 1`); the timeouts did not recur. The two timed-out tests also pass alone (`check fix2-repro-red: 0`, 6 pass). Inside the full recorded command the entire hooks:selftest suite ran green (4488 pass, `check-verify-1792591719303-861692.log` L17804).
- Recorded command rerun 1: `check verify: 1` (`check-verify-1792591719303-861692.log`) — red only on `test:meta-content-coverage` (one unnamed beforeEach/afterEach timeout, `test-verify` browser suite under load).
- `test:meta-content-coverage` narrowest command `sh -c 'bun test ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts'`: **inconsistent** — green retry `check fix2-meta-coverage: 0` (69 pass).
- `test:offer-tracking`: pass-1 inconsistent (`check fix-f3-offer: 0` on head, `check fix-base-f3-offer: 0` on base); its negative-fixture FAIL lines in gate output are expected-failure assertions, not exits.
- `test:remote-image`: deterministic `CONNECT cdn.shopify.com:443` diagnostic on head and base (pass 1 evidence); the base gate run's exit-causing signature was a different one (`GET /`) outside this leaf.
- `test:audit-design-impeccable` (F5 from the automatic run): passed on the rejected run's own retry per review-B — inconsistent without further action.

Rerun command and result: `akrogon run-check --name 'verify-rerun2' -- sh -c 'akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''` (the recorded command with install skipped — node_modules already installed) → `check verify-rerun2: 0` (`check-verify-rerun2-1792592132319-1230254.log`). Base `70541b90a`, head `5a947e5c1`.

No product repair this round: the leaf-caused red from attempt 50f45298 stayed repaired (renderer expectations + current-source/frozen-1.9.1 parity passed on both rejected-run head runs and on `fix2-*` runs), and every remaining red is flaky load-dependent or outside the diff with matching base evidence. No commits added in this pass; `akrogon verify` (checks.cheap) re-confirmed green on `5a947e5c1` this pass.

Post-pass note: `git fetch` at pass end shows origin/main advanced `70541b90a` -> `4c9edc7a6` during this pass; all runs above are on head `5a947e5c1` over base `70541b90a`. The next merge attempt's rebase picks up the new tip.
