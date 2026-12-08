# Report: cut-heavy-emdash

Reviewed head: `4d52ebbd539dba56b9652517440e4fb1c6df9168`. Current base: `cc5e416bf2a96ded1fd7b2559888bc9ea3f73729`. Branch: `cut-heavy-emdash`. Nomination tree: `b7a05dd315b7bc43bbf438f284f68a254d2379e9`. The artifact-only F4 repair changes no branch file, product code or test.

## Nomination and removal, criteria 1–3 and 6

`nominate-heavy.ts` produces `heavy-cases.json` from the pre-cut tree and `heavy-cases-postcut.json` from the current worktree. The source is merge run `fd76d3cc-4900-4114-becb-e047d0fa584f`, sha `396c2a3b`, in verify-area-lanes' `check-verify-1796593982300-3904682.log`, selected by plan D1. The source contains 280 light and 329 serial executions. Seven executions omit a displayed duration and contribute zero at that display precision. The repeated failure-summary row is excluded. Each of the 609 rows retains its actual file, title, source line and milliseconds.

Pre-cut output lists 58 owned files, 31 with heavy evidence and five without land timing: e2e.spec.ts and four live runner/report files. The separately recorded Playwright timing supplies its three cases to counts.json without pretending they ran in the land log. Post-cut output lists all 34 surviving files with zero build, boot or browser hits and zero uncovered paths. The scanner follows imported helpers and spawned scripts. Its five explicit exclusions identify a git argv, fake wrangler shims/interception and a package-version literal. Each exclusion retains file:line evidence.

`check repair-b-f4-nominations: 0 implementation/check-repair-b-f4-nominations-1796609857655-2449768.log` regenerates both outputs and validates every listed path and evidence line, including excluded hits. Final saved-data replay: `check repair-b-f4-final-replay: 0 implementation/check-repair-b-f4-final-replay-1796610067731-2705581.log`; a fresh base worktree and current worktree reproduce the saved data after the land-log metadata clarification. `check repair-b-f4-accounting-sweep: 0 implementation/check-repair-b-f4-accounting-sweep-1796609924059-2700932.log` independently reconciles all 609 source executions, the 34 surviving paths and duration totals.

Twenty test files are deleted. The removed spine includes test/spine.test.ts, scripts/spine.ts and the spine:emdash implementation. The Playwright spec, config and its unused preload are gone. Three live runners and their report module are gone. The emptied spine:emdash and test:e2e:emdash-conversion script lines remain set to true. No distinct product caller of spine.ts exists. The quickref pointer is updated, and conversion-dist-root.test.ts now owns the argv derivation for which it was spine.ts's only remaining importer.

The reduced files are listed below. Six first-boot polling cases, two served-page polling cases and the route-cli first-boot case cross the five-second threshold and are removed. Slow boot/build/browser stages are removed regardless of duration. Per-case timeout overrides above 10000 are stripped. The fast AC3 preflight case is restored verbatim. It cost 21.35 ms in the source log and never ran a conversion. launch-preflight's remaining write-profile spawn refuses the unfit fixture during scanning, before conversion.

Current lane command, after the last test change:

```sh
akrogon run-check --name review-b-current-area-lanes -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun run test:emdash-conversion && bun run test:emdash-conversion:serial'
```

`check review-b-current-area-lanes: 0 implementation/check-review-b-current-area-lanes-1796609075524-2399207.log`: light 194 pass in 1.57 s, serial 143 pass in 6.33 s, zero failures, maximum case 4003.43 ms, no case at least 5000 ms. No test inputs changed afterward.

The three surviving on-demand files retain their existing wiring: add-offer-publish, end-offer and launch-sequence. They are also exercised without skips or filters by:

```sh
akrogon run-check --name repair-b-f4-on-demand -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts ./.claude/skills/dev-build-emdash/test/end-offer.test.ts ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts'
```

`check repair-b-f4-on-demand: 0 implementation/check-repair-b-f4-on-demand-1796609537956-2439413.log`: 57 pass, zero failures, 226 assertions, 2.56 s, maximum case 965.85 ms. Together the captures cover all 394 surviving cases in 34 files.

Surviving in-process port-0 doubles include unit/capture (six cases, 18.10 ms summed, maximum 8.23 ms), unit/compare (34 cases, 68.38 ms summed, maximum 14.66 ms) and unit/emdash-api (13 cases, 5.74 ms summed, maximum 1.66 ms). The add-offer receipt doubles cost 14.53, 2.77 and 1.58 ms. Import's nonempty-target double costs 2.98 ms and its successful CLI credential proof 35.54 ms. The two end-offer HTTP capture cases cost 965.85 and 625.97 ms. These are tiny local responses, with no site/server toolchain or browser launch. Other first-boot and route-cli scripted HTTP responses are named and timed per case in the same captures.

## Only-catchers and replacements, criteria 4–5

Nine new cases are added in three existing wired files. No new test file is added and no product code changes. Current greens are in the lane capture above. The causal plants remain valid because their product, tests and helpers are unchanged.

| Failure formerly caught | Current catcher | Deliberate-break evidence |
|---|---|---|
| P11 noindex lost during conversion or canonical retained | Two tiny-input convert-fit cases: noindex static page joins the route list; retained route rewrites robots noindex and drops canonical | check-plant-robots-1796602762133-1937037.log: both red |
| Import writes to a nonempty target | import-validators TARGET_NOT_EMPTY before any write | check-plant-import-guard-1796602786405-1938351.log: guard removed, refusal red |
| Missing receipt entry/media recreated, or unrecorded hub entry overwritten | Three add-offer receipt data-loss cases using a port-0 EmDash double | check-plant-receipts-1796602826410-1992553.log: all three red |
| Conflicting entry-ID file overwritten | add-offer writeOfferEntryId conflicting-file no-write case, current 0.72 ms | check-repair-b-f2-plant-1796606808990-934662.log: 14 pass, only this case red |
| Successful import leaks credentials in its written receipt or CLI output | import-validators successful import CLI token-and-header exclusion, current 35.54 ms | check-repair-b-f3-receipt-plant-1796606922342-1111812.log and check-repair-b-f3-output-plant-1796606926873-1117718.log: each 3 pass, only this case red |

The ninth added case is the early-error import secret check. The successful-import proof covers the output boundary it does not reach. Greens for the repaired proofs: check-repair-b-f2-green-1796606740926-843653.log (15 pass) and check-repair-b-f3-final-green-1796606966367-1169634.log (four pass). Scratch worktrees and fixtures are removed after the plants.

Surviving catchers answer the other design items: gates/sitemap-emdash rejects SITEMAP_NOINDEX_LISTED and accepts an omitted noindex offer. unit/emdash-api tests listEntries nextCursor pagination. First-boot's in-process rollback cases retain media/menu/setting/draft undo and concurrent editor saves. unit/step-record covers writeRemovedPaths merge semantics. convert-fit and unit conversion cases cover tiny JSON/template conversion and route mapping. Booted export and whole-spine delivery are one-time L1 proofs when those tools change, rather than recurring suite cases. The scope does not change those tools.

## Wiring, fixtures and commits, criteria 7, 9–10

The fixture/helper sweep accounts for all 413 original tracked test-tree files: 110 deleted and 303 surviving. Of 54 test files, 20 are deleted and 34 survive. Test-only content-fixture and offer-hub helpers, unused simple-banner/build-seed/import fixtures and orphaned runner assets are removed. Fixtures still read by convert-fit, contrast, launch-sequence and add-offer remain. dev-boot's detachRm and helpers/index remain for their surviving importers. The full-reader sweep and structural scan are recorded in check-postcut-scan-1796605284354-447236.log and the earlier review records.

Deleted paths leave the owned light ignore list, serial command and verify-on-demand list in the same diff. No framework:verify, rest-* or core-* lane line changes. The serial lane retains nine files. The three surviving on-demand entries stay as required by the leaf's wiring scope. Ownership/serial pins and hook typecheck pass in check-run-1796608738673-2356436.log; the exact-head cheap receipt also passes. Existing expectation changes are limited to timeout strips and restoration of the wrongly removed AC3 case. Test-Change trailers are script-generated for the cut paths and reviewed in review-B.md.

| Commit | Completed scope |
|---|---|
| fe7aeb7e63 | Fast only-catcher replacements |
| c0f24dcf25 | Heavy suite, runner, fixture and wiring deletions |
| 2934865329 | Remaining per-case timeout strips |
| 40ce7750ea | Fixture/helper/runner Test-Change trailers |
| a62ba5e919 | Conflicting entry-ID file proof, F2 |
| 8140ceb61c | Successful import credential proof, F3 |
| 4d52ebbd53 | Fast AC3 preflight restoration, F1 |

## Accounting, criterion 8

counts.json derives the before rows from the nominated land executions plus three separately recorded Playwright executions. Its after captures include every surviving file, including the on-demand files. Matching uses the leaf test name within its file and preserves multiplicity, so removing describe wrappers neither invents deletions nor collapses parameterized cases. All JSON duration fields are milliseconds. This report converts them to seconds.

Deleted: **227 cases, 1839.66485 summed seconds**. This is 162 cases in 20 deleted test files (1369.08266 s) plus 65 cases trimmed from eight surviving files (470.58219 s). The 24 deleted nomination paths also include four live runner/report modules with no measured land cases. Their zeros mean unmeasured, not free. Nine replacements account for 612 observed before cases minus 227 removed plus nine new equals 394 current cases.

| Reduced file | Before cases | Before seconds | Cases removed | After cases | After seconds |
|---|---:|---:|---:|---:|---:|
| add-offer-publish.test.ts | 20 | 53.97348 | 17 | 3 | 0.00141 |
| add-offer.test.ts | 24 | 127.43303 | 13 | 15 | 0.05562 |
| end-offer.test.ts | 44 | 1.53226 | 22 | 22 | 1.60542 |
| first-boot.test.ts | 59 | 124.13503 | 6 | 53 | 6.07316 |
| script-execution-base-url.test.ts | 3 | 31.22425 | 1 | 2 | 0.21332 |
| route-cli.test.ts | 15 | 13.38587 | 1 | 14 | 2.78715 |
| served-page-proof.test.ts | 7 | 22.03296 | 2 | 5 | 6.00545 |
| static-parity.test.ts | 4 | 114.12580 | 3 | 1 | 0.26613 |

Separate runner observations from check-runner-timing-1796601510235-1474669.log: spine:emdash 96 s wall, test:e2e:emdash-conversion 47 s wall (three cases, 26.6 summed case-seconds). The source light lane reports Done in 91.89 s; the serial first leg reports 545.94 s wall. These walls overlap case timings and are not added to the deleted-case sum. The emptied runner lines now execute true, not their former work. Live runners have no claimed measured wall time.

Reproduce the accounting with:

```sh
akrogon run-check --name repair-b-f4-counts -- bun /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/nominate-heavy.ts --counts /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-review-b-current-area-lanes-1796609075524-2399207.log /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-emdash/implementation/check-repair-b-f4-on-demand-1796609537956-2439413.log
```

`check repair-b-f4-counts: 0 implementation/check-repair-b-f4-counts-1796609866979-2696870.log`. The unchanged outcome audit is red on the previous counts (check-repair-b-f4-before-1796609855667-2539553.log, exit 1), green after regeneration (check-repair-b-f4-after-1796609874305-2698996.log, exit 0), and red when summary parsing is deliberately reintroduced in scratch (check-repair-b-f4-plant-1796609904333-2700167.log, exit 1). The plant invents a 228th deletion and the audit catches the surviving API case mislabelled as removed. All cited new logs were read back with akrogon log.

## Verification

`akrogon verify` on committed head 4d52ebbd539dba56b9652517440e4fb1c6df9168 reuses exact-tree green receipt `0dd0355f-5265-4ebc-b0f1-f864f6b30f29`, tree `700808ad2d3a2f1c27fa0a18958b0ad5566315be` (setup 0, cheap 0; check-cheap-1796608795220-2362238.log). No configured merge_checks command is run by this seat. No Nits, Handed to A items or operator actions remain. Timings are observations on this host with Bun 1.4.5, not a future performance guarantee.
