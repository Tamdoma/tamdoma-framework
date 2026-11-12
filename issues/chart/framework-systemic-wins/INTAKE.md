# Intake: framework-systemic-wins

## Scope

Find changes to the framework that remove a repeating failure class, or cut run time or tokens, while keeping or improving what the framework does. The whole framework is in scope. The past week's fixes are evidence, not the boundary. Grouping into destinations follows the map.

## Provenance

- Operator: 2026-11-09 door pane t3k, `/chart-issues` note
- Operator: 2026-11-09 door pane t3k, mid-turn scope correction

## Source: operator 2026-11-09 note

I need you to go through the framework, and find me some wins that will resolve the systemic issues from the past week that we've had and had to fix. Check the merges, and see if there's an underlying issue somewhere. Think about the problem as a systems thinker (feedback loops, reinforcing, balancing, stock and flow analysis). Is there something we can change or fix to make the framework more elegant, faster, more efficient (tokens, speed) without removing the core functionality or by making the functionality even better?

## Source: operator 2026-11-09 scope correction

In fact, you don't even have to look at the past weeks merges, look at the entire framework, and check if you can suggest something.

## Agent findings

Observed 2026-11-09 at the registered root, before the map.

- Volume: 562 commits and 77 merged leaves in the 7 days to 2026-11-09 (`git log --since='7 days ago'`, `issues/closed/**/state.yaml` additions). 63 GitHub issues filed since 2026-11-02 (#522 to #584).
- Repeat reports: at least 12 of those 63 titles open with "After #N, still" or name an earlier closed fix (#522, #533, #539, #542, #544, #558, #564, #566, #567, #582, #526, #549).
- Fix-commit hot spots, 60 days, non-issue files (`git log --since='60 days ago'` filtered to `fix` subjects): hook-state-tracking.ts 46, run-formspark-build-wiring-proof.ts 35, verify-network.ts 32, package.json 31, record-homepage-chain.ts 29, page-measure.mjs 29, run-satellite-live-replay.ts 27, deploy-core.ts 27, skill-completion.ts 22, hook-state-core.ts 21, residue-triage.ts 21, checksums.json 21, advance-phase.ts 19, record-fixture-weave.ts 18, recheck-completion.ts 16.
- Most-changed area in 7 days: `.claude/workspaces/seo/satellite-network` 652 file changes, `dev-build-astro/scripts` 312, `dev-render-satellite/test` 207, `write-satellite-content/test` 178.
- Size: 37,254 tracked files. `.claude/skills` 9,451 files and 1,279,218 lines of ts/js. `.claude/hooks` 7,330 files and 188,146 lines of ts/js. Test code 357,528 lines against 1,199,101 other ts/js lines.
- Leaf timing (`akrogon timing --cohort --since 2026-11-02T00:00:00Z`, first 20 rows): the wait for the merge turn is the largest single part of most leaves, for example ranked-list-window 2h25m total with 1h24m merge-turn wait, forked-final-reply 1h38m with 1h07m, discard-audit-stamp 26m with 18m.
- Flaky list (`akrogon flaky`): `verify` failed 12 times with no test name, latest 2026-11-09. Browser capture and font-gate tests account for most named entries.
- Mirrored seeds not imported (the note did not ask for them): #576, #580, #581, #582, #583, #584.
