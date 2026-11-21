# Slot B review

Verdict: `fix`

- Base `c488ed3bf374d9cd3c2853368ef4f5bd2a27b835`
- Reviewed head `8da182840884fd12a386677777c61223c6c290c8`
- Verified product tree `d221b247d8616ef57c557f7058516c879486fa95`, shared with `543f36862`

## Fixes

### F1. The pilot trial halts at its first plan

The command in `.claude/workflow/AREA.md:6` starts the measured and probe trials from the committed pilot snapshot. `.claude/workflow/scripts/run-satellite-live-replay.ts:2203` restores that snapshot and launches at `network-plan` per the trial prompt. The snapshot contains no frozen About titles. The new freeze at line 1304 runs only on the print-plan path, so the trial reaches the planner with four missing titles and no research phase to fill them.

I ran the real snapshot restore and plan preview in a clean temporary root. The planner returned `ABOUT_TITLES_MISSING` for all four sites. See [trial and resume diagnostic](implementation/check-review-b-title-trial-resume-1795122723231-1819484.log). This breaks criterion 4 and D12's requirement that the committed snapshot stay byte-identical while its fresh-plan callers seed the fixture titles. Stage the committed pilot titles on the trial path before planning and verify the restored snapshot can plan.

### F2. The update replay seeds its fixture titles after the research session can freeze different ones

The replay calls `seedFixtureNetwork` at `.claude/workflow/scripts/run-satellite-update-replay.ts:1269`, runs the real `finalize` research route at lines 1373–1391, and supplies the fixture titles at line 1394. The seeder at `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:340` copies only provider and pool observations. The new finalize route asks for About titles before the owned build. When that session follows the route, it authors and freezes titles without the fixture input. The later fixture freeze reports `keep` for those titles, so the first plan can change the fixture's About headings. This breaks criterion 4 and D12's deterministic seeded replay.

I ran the actual seeder and both freeze calls offline. The seeder omitted the available fixture research file and both freezes returned 0. The second freeze kept the supplied example title in place of the fixture title. See [replay seed diagnostic](implementation/check-review-b-replay-title-seed-1795122798251-1844213.log). This exercise covers the ordering and carry-over mechanics. The research text was supplied locally. Stage the recorded research input before the session that owns the freeze.

### F3. The exit 4 remedy retries the same invalid frozen title

Criterion 5 and D14 route `INVALID about-titles.json` to `discovery/about-titles`. Steps 1–3 at `.claude/skills/arch-discover-providers/subroutines/discovery/about-titles.md:23` tell the operator or agent to replace the named title in the research file and rerun the freeze. Step 5 sends a freeze refusal back to the same repair. The verdict reads the frozen file, and `.claude/skills/arch-discover-providers/scripts/build-pools.ts:1344` gives frozen entries precedence. A valid replacement in research therefore cannot change the frozen value. The error even names the research path although the violating title came from the frozen file.

I followed the documented route for the explicit invalid-formula verdict on the restored pilot. The check exited 4, the freeze with corrected research exited 1, and the next check repeated exit 4. See [trial and resume diagnostic](implementation/check-review-b-title-trial-resume-1795122723231-1819484.log). Make the route distinguish an invalid research candidate from an invalid frozen entry and give a truthful disposition that respects the carry-over rule in criterion 3.

## Verification and scope

- **C1 and C2.** Read the base failures and the current plan and pool runs. The base plan used the catalog title and reached `PLAN_FIT_STALE` with missing titles. The current plan run passed both cases. The combined pool command ran both planned files (52 pass), including the explicit `--pages plan` verdict and unchanged recorded citation checks and builds. Grouping both files retains both Bun selections. [Base plan](implementation/check-about-titles-plan-red-1795120558636-665887.log), [base pool](implementation/check-about-titles-pools-red-1795120576004-671979.log), [current plan](implementation/check-c1-c2-plan-1795122221535-1528932.log), [current pools](implementation/check-c2-c3-pools-1795122222857-1529036.log).
- **C3.** The current pool suite covers the planned freeze, byte-for-byte carry-over, invalid input refusals and the live held-title set. The required deliberate removal of peer titles made that test fail. Dropping kept titles, overwriting frozen titles and calling preview also turned their tests red. The extra V3 mutation stayed green because the case uses the same titles on both passes. The brief requires the peer break, and the current code excludes fresh on-disk personas from the held set. [Peer break](implementation/check-c3-v1-no-peers-1795121813725-1295402.log), [V3](implementation/check-c3-v3-disk-held-1795121837346-1334425.log).
- **C4.** The `cheap` check exited 0 and matches the current tree. The fixture hash suites passed all 15 tests, and the 81-file regression run and typechecks exited 0. These runs follow the latest test, fixture and helper changes. The plumbing baseline only added the title file. The diff under recordings, tracked ledgers and the pilot snapshot is empty. F1 and F2 cover entry points outside those green runs. [Cheap](implementation/check-cheap-1795122536163-1581338.log), [hash suites](implementation/check-c4-hash-1795122225123-1529190.log), [regression](implementation/check-regression-2-1795122507641-1530158.log), [typechecks](implementation/check-typecheck-1795122237992-1529447.log).
- **C5 and docs.** Read the default and finalize routes, the subroutine catalog, the quickref, About titles, topic ownership and the pool freezer. The stock-freeze step calls the title subroutine before judgment and owned build. The title verdict precedes fit and facts in the live code and routes back to discovery, with F3 in that recovery path. The persona handoff docs name the optional input, and the anatomy docs still match how the sitemap uses it. Followed the fixture index, workflow area pointer and the trial snapshot README. No `AREA.md` changed and all referenced skill, schema and script files exist.
- **Model choice and grants.** The stage asks the model to write the title. The code applies the named schema, coverage, formula, equality and carry-over rules. The fixture titles are hand-written inputs that preserve the base output. Actual title wording remains unproven. Readiness lists no grant, and the checks and timing rows show deterministic runs. This review launched no paid or live operations.
- The first replay diagnostic omitted required stdout/stderr callbacks and exited in the diagnostic harness. The corrected run above supplies both. [Discarded diagnostic](implementation/check-review-b-replay-title-seed-1795122785779-1838806.log).

## Test-Change trailers

Audited `c488ed3bf..8da182840` with the path rule in `src/test-files.ts`. All 25 modified test paths and five of eight added paths have trailers. The remaining three are the newly planned criterion tests and their stage helper. They require no cite for an old expectation.

- `8da182840` cites C4 for the additive helper and three new seed inputs. The catalog fixture contains the original 20 titles, consistent with the brief's catalog removal. These citations support the additions. F1 and F2 concern the wiring of the fixtures.
- `543f36862` updates the expected finalize route to the real declared route under D14. The old expectation omitted the new stage, as shown by the [red route test](implementation/check-u3b-live-replay-cases-1795121983785-1426347.log) and the [corrected run](implementation/check-live-replay-cases-1795122201800-1526058.log).
- `64440326b` retargets the catalog test because the brief removes titles from that catalog. It retains the formula and distinctness assertions. Its remaining trailers cite the C4 seeding requirement. The setup changes supply that input, and the baseline's one added key matches the new file. The original persona and sitemap hash expectations hold.

```text
8da182840 test(about-titles): cite the added seeding helper and research files
Test-Change: .claude/skills/arch-discover-providers/test/about-titles-helpers.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; plan D11 seeding helper
Test-Change: .claude/skills/arch-discover-providers/test/fixtures/catalog-about-titles.json brief line "editorial-identities.json loses about_title"; the 20 titles copied verbatim from the catalog at 970d0715a
Test-Change: .claude/workflow/scripts/fixtures/pilot-trials/about-titles-research.json brief criterion 4; plan D12, the pilot sites' titles drawn on main
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/00-network/about-titles-research.json brief criterion 4; plan D12, fixture-network titles drawn on main
Test-Change: .claude/workspaces/seo/satellite-network/test/three-theme-network/00-network/about-titles-research.json brief criterion 4; plan D12, three-theme titles drawn on main

543f36862 test(live-replay): finalize route lists discovery/about-titles
Test-Change: .claude/hooks/tests/satellite-live-replay-cases.test.ts brief/plan D14 "SKILL.md routes default and finalize list discovery/about-titles immediately before discovery/topic-ownership"; real output of routeEntries after 35dbe25d2 carries the entry, the old expectation omits it

64440326b test(about-titles): seed test networks with their drawn About titles
Test-Change: .claude/skills/arch-define-entity/test/about-title-catalog.test.ts brief line "editorial-identities.json loses about_title"; the catalog check reads the 20 titles of record from test/fixtures/catalog-about-titles.json and a case asserts the catalog carries none
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/topic-facts.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/topic-ownership-check.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/topic-ownership.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json brief criterion 4; recaptured by its _note recipe, only 00-network/pools/about-titles.json joined the set, no key moved
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/topic-ownership-plan.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/three-theme-network.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/topic-ownership-fixtures.test.ts brief criterion 4 "every fixture and test network seeded with today's drawn titles"; seeds pools/about-titles.json, no existing expectation changed

cec55d22c feat(about-titles): replay and recorder drivers freeze About titles before fresh draws

ff1e94bcc docs(about-titles): route discovery/about-titles and document the title freeze

34a867a0f feat(about-titles): fresh sites take About titles from the network file

d34a2ddb8 test(about-titles): criterion tests for network About titles
```

## 2026-11-19 check.repair

Base `c488ed3bf374d9cd3c2853368ef4f5bd2a27b835`. Repaired `8da182840884fd12a386677777c61223c6c290c8` through `72544e988af814ea6cc6aed145c2a5fa059a4434`. Slot A recorded no Fixes or operator actions.

- **F1.** `dc8ba35b9` reproduces the first plan halt through the restored trial setup and real planner. `cceaef1a6` runs the consumer's title freezer on the companion pilot research before trial state read-back. Revisions predating the title schema still restore the original snapshot inputs. The planner went from `ABOUT_TITLES_MISSING` for four sites to a successful preview. [Red, exit 1](implementation/check-repair-b-f1-red-1795123014555-1924807.log) · [Green, exit 0](implementation/check-repair-b-f1-green-1795123032795-1942271.log).
- **F2.** `a96557bdd` reproduces the missing title research in the replay consumer. `abda1642e` stages it alongside the other recorded inputs and removes the update driver's post-research freeze. `32be0850e` proves the same seeder supplied extra site keys to the one-site configuration used by `stageLive`. `72544e988` projects the recorded titles onto the config's site IDs whenever the caller provides a transformed config. The standard replay still copies recorded research byte-for-byte. [Missing input, exit 1](implementation/check-repair-b-f2-red-1795123044290-1944090.log) · [Staged input, exit 0](implementation/check-repair-b-f2-green-1795123062754-1946354.log) · [Extra keys, exit 1](implementation/check-repair-b-f2-subset-red-1795123256246-1986999.log) · [Projected input, exit 0](implementation/check-repair-b-f2-subset-green-1795123271878-1992508.log).
- **F3.** `b89265044` reproduces the wrong error path. `9f8cadc6c` validates frozen entries before the merge, then reports the research path for candidate errors. The subroutine now reports a frozen-file refusal without editing the research file. The reviewer checked that the exit 4 route still enters the title subroutine, valid research resumes the freeze, and the invalid frozen-file test preserves the original bytes. [Red, exit 1](implementation/check-repair-b-f3-red-1795123078457-1947324.log) · [Green, exit 0](implementation/check-repair-b-f3-green-1795123101424-1948362.log).

### Repair verification

- C1–C3 and the fixture hash checks passed on `9f8cadc6c`. Neither subsequent F2 commit changes those tests or their inputs. The results are 2 plan tests, 53 pools tests and 15 hash/preview tests. [Plan](implementation/check-repair-b-plan-proof-1795123145592-1953263.log) · [Pools](implementation/check-repair-b-pools-proof-1795123146521-1953264.log) · [Hash and preview](implementation/check-repair-b-hash-proof-1795123148906-1953266.log).
- All 38 planned D13 suite invocations exited 0. The pre-existing three-theme recorded replay case remains skipped. The final six driver suites passed 91 tests on `72544e988`, including the restored plan and both fixture-seed forms. [D13](implementation/check-repair-b-d13-1795123284647-1966351.log) · [Driver suites](implementation/check-repair-b-replay-final-1795123296842-1995801.log).
- `akrogon verify` was green on `72544e988`. The configured `cheap` check includes both typechecks and the fixture network. The diff under recordings, tracked ledgers and the pilot snapshot is empty. [Configured check](implementation/check-cheap-1795123308059-1995985.log).
- Verification used local fixtures. Actual model-written title wording remains unproven under the brief.

No Fixes are handed to A.

## 2026-11-19 merge attempt

Attempt `f61bfd96-a684-4fc2-98a7-62a1ccfa20bb`. Rebased the prior reviewed head `72544e988af814ea6cc6aed145c2a5fa059a4434` from `c488ed3bf374d9cd3c2853368ef4f5bd2a27b835` onto `origin/main` at `d12017a6a2338823ab464252dc2db6df9c8d68fe`. Resolved head `b68bc3273a6cd728c07544183bbe7a40f0dd6324`.

The conflicts were confined to `arch-discover-providers/SKILL.md` and its quickref. The resolution keeps the city top-up and ranking-evidence flow from main, then routes the About title verdict before eligibility and facts. The referenced top-up section and title subroutine exist. The other 14 commits retain the same patches. The lesson re-removal found no retired lines. [Range diff](implementation/check-merge-b-range-diff-1795127000998-3776418.log).

`akrogon verify --attempt f61bfd96-a684-4fc2-98a7-62a1ccfa20bb` passed on `b68bc3273a6cd728c07544183bbe7a40f0dd6324`. The configured full suite exited 0. There were no configured advisory checks. [Merge verification](implementation/check-verify-1795127712017-3776836.log).
