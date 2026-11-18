# Implementation report: keyword-intent-geo

## Refresh

- 2026-11-16 implement start: fetched origin, rebase onto origin/main 69d408c764 was a no-op. Base 69d408c764, head 184f81cf39, no movement.

## Wave 1

- U2 (brief-2.md): worker commit 81a5d10017, picked as 393b9e61e7. check u2-scan: 0, check u2-blueprints: 0. A's own commit 089ad9dd8f fixed two more stale "town" lines in the local blueprint (lines 346, 754) the worker left by its brief's "only that line" scope. check u2-pick-blueprints: 0 implementation/check-u2-pick-blueprints-1794844973447-1024626.log.
- U1 (brief-1.md): worker commit ab5f4bfa3e, picked as 54bffd8944. check kig-hand-picked: 1 implementation/check-kig-hand-picked-1794845318237-1543053.log, 6 pass (all hand-written and plan-only cases), 11 fail, each on stale recordings ("recorded plan is current", ia-spine.test.ts:520) or c9's grep hitting the old recorded transcripts.

## Grant count lines

Prior use read from plan.md "Grants and count lines": grants[0] DataForSEO $0.18 and 2 requests (readiness HP1); grants[1] recorded skill runs 0. Planning and wave 1 made no paid call.

- L1 grants[1] recorded skill runs, bound 6, count so far 0, unit launch; grants[0] DataForSEO, bound $5.00 / 80 requests, so far $0.18 / 2. Launch: capture-phrases.ts --case buffalo (U3 worker, brief-3.md). Outcome: exit 0, check u3-buffalo: 0 implementation/check-u3-buffalo-1794845902442-1773991.log, run adc79098-daee-4918-adcd-63efc7715694, session 32ae55a9-c53d-454c-99b0-006f119703fe, wall 538 s, DataForSEO $2.43 / 32 requests (27 paid search-volume tasks, 5 free 40202 rate-limit failures), model $1.1754. Fixture commit df0684a91f, picked as 2e716d20c6 (52 Test-Change trailers). grants[0] after: $2.61 / 34. grants[1] after: 1.
- L2 grants[1], bound 6, count so far 1 (after L1), unit launch; grants[0] so far $0.18 + L1 cost. Launch: --case national (A, foreground, after operator recovery). Outcome: exit 0, check u3-national: 0 implementation/check-u3-national-1794846609656-3485934.log, session 576a135e-afdd-4070-ab06-fd0baec3a0c4, wall 130 s, DataForSEO $0 / 0 requests (one keyword-ideas task reused; meta.json $0.09 / 1 counts an older committed manifest), model $0.7820. Commit d5727b70be (18 Test-Change trailers). grants[1] after: 2.
- L3 grants[1], bound 6, count so far 2 (after L2), unit launch; grants[0] so far $0.18 + L1 + L2 cost. Launch: --case ecommerce (A, foreground). Outcome: exit 0, check u3-ecommerce: 0 implementation/check-u3-ecommerce-1794846780275-3498347.log, session 0fa1ecd3-3e62-4c56-b53a-95519e6bdfbe, wall 146 s, DataForSEO $0 / 0 (manifest spent 0, reused), model $0.7747. Commit ba0a9dd098 (18 trailers). grants[1] after: 3.

## Condition mutation reds (plan Red evidence gap, run by A on head 54bffd8944)

Each row: one temporary edit to keyword-research.ts, run through run-check on the named case, file restored after. Every red is an assertion failure in the named case (logs read).

- c1-bees-alphabetical: red implementation/check-mut-c1-bees-alphabetical-1794845388240-1868451.log
- c1-double-city: red implementation/check-mut-c1-double-city-1794845389301-1869377.log
- c1-old-rule-on-local: red implementation/check-mut-c1-old-rule-on-local-1794845389062-1869247.log
- c1-provider-outside-group: red implementation/check-mut-c1-provider-outside-group-1794845389574-1869487.log
- c1-ticks-no-city-only: red implementation/check-mut-c1-ticks-no-city-only-1794845388789-1869010.log
- c1-tie-compareText: red implementation/check-mut-c1-tie-compareText-1794845387965-1868168.log
- c1-wasps-record-ignored: red implementation/check-mut-c1-wasps-record-ignored-1794845388515-1868628.log
- c2-null-as-zero: red implementation/check-mut-c2-null-as-zero-1794845389849-1869618.log
- c2-offices-unsorted: red implementation/check-mut-c2-offices-unsorted-1794845390414-1869953.log
- c2-ties-by-head-term: red implementation/check-mut-c2-ties-by-head-term-1794845390128-1869802.log
- c3-drop-cpc: red implementation/check-mut-c3-drop-cpc-1794845390975-1870354.log
- c3-drop-high_top_of_page_bid: red implementation/check-mut-c3-drop-high_top_of_page_bid-1794845391503-1870618.log
- c3-drop-low_top_of_page_bid: red implementation/check-mut-c3-drop-low_top_of_page_bid-1794845391239-1870488.log
- c3-drop-monthly_searches: red implementation/check-mut-c3-drop-monthly_searches-1794845390707-1870199.log
- c3-drop-search_volume: GREEN implementation/check-mut-c3-drop-search_volume-1794845391786-1870747.log
- c4-floor-exclusive: red implementation/check-mut-c4-floor-exclusive-1794845392316-1871005.log
- c4-neighborhood-ignored: red implementation/check-mut-c4-neighborhood-ignored-1794845392051-1870875.log
- c4-ties-alphabetical: red implementation/check-mut-c4-ties-alphabetical-1794845392589-1871165.log

- c3 search_volume: dropping search_volume from the row identity stays green. The c3 test's differing cases cover monthly_searches, cpc and both bids only; no hand case has two rows that differ in search_volume alone. Gap recorded for review; not added (tests are locked after planning).
- Pending until U3 recordings land: c4 North Buffalo stdout, c5 chunking/unique codes/file named, c7 pinned-term-in-task, merge recompute, replace-mode pin loss.

## Leaf failed during U3 (2026-11-16)

- akrogon moved the leaf to `failed` (cause attempts, phase implement, slot A): A ended three turns while waiting on the background U3 worker. Matching akrogon lesson "background wait fails the leaf"; case appended to its history file.
- U3 worker's Buffalo replay run-check was refused ("the leaf is failed ... Stop work on this leaf"), so no replay and no further paid launch ran.
- meta.json `dataforseo` for Buffalo reads $2.79 / 36 because the driver's `dataforseoSpend` sums every manifest in `answers/`, including 6 committed from earlier runs ($0.36 / 4). This launch's own spend is $2.43 / 32.
- Kept for resume: worker worktree /home/ivan/.akrogon/worktrees/framework/keyword-intent-geo-u3 at df0684a91f (Buffalo fixtures), leaf branch at 54bffd8944.
- Operator action: `akrogon phase keyword-intent-geo implement`. The resumed pass picks df0684a91f, runs the Buffalo replay, launches national and ecommerce in the foreground (L2, L3), runs the c4/c5/c7 mutations, the c1-c10 proofs and `akrogon verify`, then moves to check.review.
- Known deviation for review: D11 asks the `unresolved geo area:` line to keep the record text; U1 prints the stripped area name (equal for North Buffalo, the only unresolved Buffalo row).

## Resume after recovery (2026-11-16)

- Operator recovered the leaf (failed -> implement at 16:27Z). Fetch: origin/main still 69d408c764, no refresh movement.
- A picked the Buffalo commit and ran the rest of U3 itself in the foreground (deviation from brief-3's worker delegation, to avoid a second background-wait failure). U3 worktree removed.
- Replays: check u3-replay-buffalo: 0 (11 pass) implementation/check-u3-replay-buffalo-1794846470811-3484872.log; check u3-replay-national: 0 (8 pass) implementation/check-u3-replay-national-1794846627378-3497623.log; check u3-replay-ecommerce: 0 (5 pass) implementation/check-u3-replay-ecommerce-1794846790076-3505420.log.
- Grant totals: grants[0] DataForSEO $2.61 / 34 requests of $5.00 / 80. grants[1] 3 recorded skill runs of 6, no retry. Model spend on the three runs $2.73.

## Recording-based condition mutations (head ba0a9dd098)

- c4-unresolved-silent: red implementation/check-mut-c4-unresolved-silent-1794846823520-3507773.log
- c5-one-geo-file: red implementation/check-mut-c5-one-geo-file-1794846823957-3507924.log
- c5-halt-names-file-1: red implementation/check-mut-c5-halt-names-file-1-1794846824979-3508256.log
- c5-codes-not-unique: GREEN implementation/check-mut-c5-codes-not-unique-1794846824475-3508083.log. Traced reason: the 24 resolved Buffalo geo rows hold 24 distinct codes, so no case can show it; a duplicate task is refused loudly by the integration's duplicate-task check (integrations/dataforseo/shared.ts) before any spend.
- c7-pinned-term-in-task: red (the fetch stub fails the changed task fingerprint, http 500) implementation/check-mut-c7-pinned-term-in-task-1794846825520-3508428.log
- c7-pinned-mode-replaces: red implementation/check-mut-c7-pinned-mode-replaces-1794846827004-3508924.log
- c7-replace-drops-base-pins: red implementation/check-mut-c7-replace-drops-base-pins-1794846827404-3509150.log
- c7-merge-reorders-offices: red implementation/check-mut-c7-merge-reorders-offices-1794846828041-3509297.log
- c7-totals-not-logged: red implementation/check-mut-c7-totals-not-logged-1794846828691-3509531.log
- c7-pin-in-grouped-volume: GREEN implementation/check-mut-c7-pin-in-grouped-volume-1794846826360-3508621.log. Pinned-mode merge copies only head fields, so the merged phrases.yaml keeps base grouped_volume even if the targeted build counted the pin; the c7 consumer result holds, but no case asserts D5's "pinned term never enters grouped_volume" on the targeted build output itself. Gap for review.

## Final proofs

Head 3301e67644, base 69d408c764.

| Criterion | Command | Commit | Result |
|---|---|---|---|
| c1 | run-check kig-c1 (-t 'kig-c1]') | ba0a9dd098 | 0, 4 pass, implementation/check-kig-c1-1794846846646-3510430.log |
| c2 | kig-c2 | ba0a9dd098 | 0, 2 pass, implementation/check-kig-c2-1794846847118-3510786.log |
| c3 | kig-c3 | ba0a9dd098 | 0, 1 pass, implementation/check-kig-c3-1794846847382-3510964.log |
| c4 | kig-c4 | ba0a9dd098 | 0, 2 pass, implementation/check-kig-c4-1794846847852-3511095.log |
| c5 | kig-c5 | ba0a9dd098 | 0, 1 pass, implementation/check-kig-c5-1794846848357-3511276.log |
| c6 | kig-c6 | ba0a9dd098 | 0, 1 pass, implementation/check-kig-c6-1794846848742-3511448.log |
| c7 | kig-c7 | ba0a9dd098 | 0, 2 pass, implementation/check-kig-c7-1794846849814-3511643.log |
| c8 | kig-c8 | ba0a9dd098 | 0, 3 pass, implementation/check-kig-c8-1794846850461-3512150.log |
| c9 | kig-c9 | ba0a9dd098 | 0, 1 pass, implementation/check-kig-c9-1794846850710-3512521.log |
| c10 | whole ia-spine.test.ts | 3301e67644 | 0, 41 pass, implementation/check-kig-c10-final-1794846951508-3542500.log (wall about 5 s) |

The whole-file run on the final head contains every c1-c9 case, so the only change after ba0a9dd098 (skill-dependencies.yaml) is covered.

- akrogon verify on ba0a9dd098: red, wall 22 s. contracts:verify: "skill-dependencies.yaml is stale" (caused by the leaf's SKILL.md produces line; plan wrongly judged that file unaffected). Fixed by `bun run generate:deps` (check gen-deps: 0), commit 3301e67644.
- akrogon verify on 3301e67644: green, wall 24 s. verify setup: 0 implementation/check-setup-1794846918231-3530327.log; verify cheap: 0 implementation/check-cheap-1794846938523-3530327.log.

## Changed files

- `.claude/skills/arch-research-keywords/scripts/{keyword-research,plan-keywords,cut-ideas,check-groups,build-phrases,merge-office}.ts`, `data/settings.yaml`: D1-D17 (U1).
- `SKILL.md`, six subroutines, local blueprint, ia-spine README stage 2: new contract docs (U2, plus A's blueprint fix).
- `.claude/hooks/tests/fixtures/ia-spine/phrases/{buffalo,national,ecommerce}/**`: re-recorded runs (U3).
- `.claude/workflow/skill-dependencies.yaml`: regenerated from the SKILL.md produces line.

## Known limitations

- L1-L3 from plan.md stand (read cap applied by competition-read-skill; pinned city page query when an office does not own its city's pages).
- D11 deviation: `unresolved geo area:` prints the stripped area name, not the record text.
- `select-office.md` copies saved answers with `cp -n`; GNU coreutils 9.2 alone exits non-zero on a skipped file (local 9.12 exits 0).
- Mutation gaps above: c3 search_volume, c5 duplicate codes (traced reason), c7 pin in targeted grouped_volume.

## Unverified criteria

None.

## Handoff

- Phase move first refused: ia-spine README (a src/test-files.ts path) lacked a Test-Change trailer. Trailer-only commit 8b4e93bed5 (same tree as 3301e67644, which verify judged green). `akrogon phase keyword-intent-geo check.review --slot A` printed "moved check.review". Final head 8b4e93bed5, base 69d408c764.

## check.fix round 1 (2026-11-16)

Prior reviewed base 69d408c764, head 00b8ad7368. `git fetch` showed origin/main still at 69d408c764, so no refresh moved the branch.

### Grant count lines (round 1)

- L4 grants[1] recorded skill runs, bound 6, count so far 3, unit launch; grants[0] DataForSEO, bound $5.00 / 80, so far $2.61 / 34. Planned for the implement pass, not launched in plan.synthesis: capture-phrases.ts --case buffalo (A, foreground, after the free dry run r3-dryrun). Expected DataForSEO $0: every planned task answer is saved, and the geo answers were removed in 90898eb477. Outcome: exit 0, check u3-buffalo-r2: 0 implementation/check-u3-buffalo-r2-1794849047178-3890136.log, session e65eaa1d-1891-4fc5-9f8d-cf611c239d98, wall 134 s, DataForSEO $0 / 0 attempts (2 new manifests, spent 0; meta.json $0.63 / 7 counts the older committed manifests), model $0.8633. Commit e1b3e37fa4. grants[0] after: $2.61 / 34. grants[1] after: 4.
- L5 grants[1], bound 6, count so far 4 (after L4), unit launch; grants[0] so far $2.61 / 34. Launch: --case national (A, foreground via nohup + tail --pid). Expected DataForSEO $0. Outcome: exit 0, check u3-national-r2: 0 implementation/check-u3-national-r2-1794849194507-3895907.log, session 5bc0c5f5-179d-4b29-97e2-d006ae868d2b, wall 109 s, DataForSEO $0 / 0 attempts (meta.json $0.09 / 1 counts an older manifest), model $0.7029. Commit 2eba49a6f9. grants[1] after: 5.
- L6 grants[1], bound 6, count so far 5 (after L5), unit launch; grants[0] so far $2.61 / 34. Launch: --case ecommerce (A, foreground via nohup + tail --pid). Expected DataForSEO $0. This is the last grant run; a failure is not retried. Outcome: exit 0, check u3-ecommerce-r2: 0 implementation/check-u3-ecommerce-r2-1794849347762-3899876.log, session 209a446a-4907-421d-a7dc-e8969040e157, wall 113 s, DataForSEO $0 / 0 attempts (meta.json $0.09 / 1 counts an older manifest), model $0.6834. Commit cb8e33fd8a. grants[1] after: 6 of 6.

- Round 1 totals: grants[0] DataForSEO $2.61 / 34 of $5.00 / 80, unchanged by this round. grants[1] 6 of 6, no run left. Model spend this round $2.25. Spend per run is read from manifests created after launch, because meta.json sums every manifest in the answers folder.

### Commits (base 69d408c764, prior reviewed head 00b8ad7368, handed-off head 6e21e72faf)

- 0d1e70d4e4 and 5cd4337392: tests for the amended contract (A, with Test-Change trailers citing brief criteria 4, 5, 7, 9, 11 and 12 and review-B H1-H3).
- 59ed03ba4a: scripts and settings, worker R1 (`brief-r1.md`, worker output `worker-r1-out.json`).
- 960cc2d229: skill, subroutine, blueprint and fixture README docs, worker R2 (`brief-r2.md`, `worker-r2-out.json`).
- 90898eb477: 24 old geo answers and 6 geo manifests removed from the Buffalo recording, one trailer per path, citing criterion 4.
- a525ea2a13: `skill-dependencies.yaml` regenerated for the produces line.
- e1b3e37fa4, 2eba49a6f9, cb8e33fd8a: Buffalo, national and e-commerce re-records, one trailer per path.
- 6e21e72faf: trailer-only commit citing 3 deleted pretool captures that rename detection hid from the re-record trailers. Verify reused the receipt for the same tree.

### Changed files and reasons

- `scripts/keyword-research.ts` and the 5 CLIs implement E1-E8:
  - geo rows `{office, area}` in file order, with no Ads lookup, task file or volume;
  - the `service` key;
  - `--overrides` and `OVERRIDE_STALE`, with every check before any write;
  - pins per office, and `terms [{term, volume}]`;
  - `merge-office.ts --head-terms`, with no base-pin carry;
  - strict keys with `; rerun keyword research`, and open answer shapes.
- `data/settings.yaml`: `geo_min_volume` and `geo_tasks_per_call` removed.
- `SKILL.md`, the 6 subroutines, local blueprint line 765 and the ia-spine README stage 2 state the new contract (E9).
- The test file has stage 2 rewritten (see the plan "Proof mapping changes").
- The three recordings are re-recorded (E10).

### Proof results (all on cb8e33fd8a unless noted)

| Criterion | Command (`akrogon run-check ... bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t ...`) | Result |
|---|---|---|
| 1 | `kig-c1]` | check kig-c1-r2: 0 (4 pass) |
| 2 | `kig-c2]` | check kig-c2-r2: 0 (2 pass) |
| 3 | `kig-c3]` | check kig-c3-r2: 0; break red: check r-c3-break: 1 (on 960cc2d229) |
| 4, 5 | `kig-c4]` | check kig-c4-r2: 0 (2 pass) |
| 6 | `kig-c6]` | check kig-c6-r2: 0 |
| 7 | `kig-c7]` | check kig-c7-r2: 0 (3 pass); condition reds: plan-e4-checks-before-writes: 1, plan-e4-pins-from-file: 1 |
| 8 | `kig-c8]` | check kig-c8-r2: 0 (3 pass) |
| 9 | `kig-c9]` | check kig-c9-r2: 0 |
| 10 | whole file | check kig-c10-r2: 0 (43 pass, 0 fail) |
| 11 | `kig-c11]` | check kig-c11-r2: 0 |
| 12 | `kig-c12]` | check kig-c12-r2: 0 |

- `akrogon verify` on cb8e33fd8a: green (22 s).
- Replay filters after each capture: u3-replay-buffalo-r2 had 21 pass. Its 4 reds were the then-unrecorded national and e-commerce cases and the c9 old transcripts. u3-replay-national-r2: 0, with 8 pass.

### Known limitations

- `merge-office.ts --head-terms` reads only the service names from the head-terms file. The term values come from the run entries, which `plan-keywords.ts` built from the same file.
- design J6 names only the Buffalo re-record. National and e-commerce were also re-recorded (plan E10), because the new `plan.yaml` shape fails their replay check. That used grants[1] to 6 of 6.

### Unverified criteria

None.

## check.fix round 2 (2026-11-16, red merge)

The refresh found origin/main still at 69d408c764, so the branch did not move. Rejected run: merge attempt af839ab1-c653-46a7-bed9-c9ea851657de, verify run 86c23309, command `bun run framework:verify`, base 69d408c764, head 6e21e72faf (tree c4fc1fb0). Failing output is in review-B.md "2026-11-16 merge wake=red" (5289 pass, 9 skip, 2 fail).

### M1 (leaf cause): `arch-research-keywords:head_terms` is an uncatalogued `type: object` input

- Reproducing command: `akrogon run-check --name merge-object-input -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'live manifests carry no unlisted type: object inputs'`.
  - Red on the rejected head 6e21e72faf: `check merge-object-input: 1 implementation/check-merge-object-input-1794850408591-50167.log` ("New type: object manifest inputs ... arch-research-keywords:head_terms").
- Repair d35f2003ad: adds `arch-research-keywords:head_terms` to `KNOWN_OBJECT_INPUT_DEFECTS`, with a comment citing the design. The trailer cites design.md:371, which locks `head_terms` as an optional inline mapping of service to term, so retyping it to a path would break the locked design. No other expectation changed.
- Rerun on base 69d408c764, head d35f2003ad: `check merge-object-input-rerun: 0 implementation/check-merge-object-input-rerun-1794850501499-53222.log`. Whole file: `check merge-handoff-schema-file: 0 implementation/check-merge-handoff-schema-file-1794850449943-51030.log` (298 pass).

### M2 (no leaf cause): skills-typecheck-switch lesson-retirement test

- The leaf diff touches no `learnings/` file and not this test.
- Command: `akrogon run-check --name merge-lesson-retirement -- bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts -t 'the fixed-list lesson is retired and its history records Applied'`.
  - Head 6e21e72faf: `check merge-lesson-retirement: 1 implementation/check-merge-lesson-retirement-1794850408719-50249.log`.
  - Retry, same command and head: `check merge-lesson-retirement-retry: 1 implementation/check-merge-lesson-retirement-retry-1794850456220-51536.log`.
  - Same command on a temporary base worktree at 69d408c764 (removed after): `check merge-lesson-retirement-base: 1 implementation/check-merge-lesson-retirement-base-1794850465917-52185.log`, the same test and the same error.
- Cause read from files: `learnings/LESSONS.md:291` still names `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`, and that history file already has its `Applied 2026-11-14` line.
- This is a command outside `checks` that is red on base with the same test, so it was filed through seed-issue Lifecycle filing. The lookup found the open covering report https://github.com/Tamdoma/tamdoma-framework/issues/640 (same test, same error, same LESSONS.md line), so nothing was posted.
  - Last operation: found report https://github.com/Tamdoma/tamdoma-framework/issues/640
  - Next: none existing report found
- Filing changes no verification status. The merge seat's known-red judgment still owns this red at merge.

### Proof after repair

- `akrogon verify` on d35f2003ad: green.
- Done-criteria proofs kig-c1 to kig-c12 and the whole spine file (kig-c10) were green on cb8e33fd8a. No file they exercise, nor any helper, fixture or config they use, changed since, so they stand.
- Repair commits: before 6e21e72faf, after d35f2003ad.
