# Review B: theme-owned-research-plan (check.review, initial)

- Base: f3bd730ecc. Reviewed head: b0d54ebbe6 (16 commits, 49 files). `git diff a2b76dfbaa b0d54ebbe6` is empty: the last two commits are trailer-only.
- Verdict: **nits**

## Verification

- Criteria 1, 2, 3, 5, 6 on head b0d54ebbe6: `akrogon run-check --name review-b-criteria -- bun test <topic-ownership-plan, topic-ownership-check, topic-ownership-fixtures, three-theme-network, record-topic-ownership>` gives 23 pass, 1 skip, 0 fail. `check review-b-criteria: 0 implementation/check-review-b-criteria-1794611617176-589920.log`.
- Configured `checks`: A's `akrogon verify` green on a2b76dfbaa (report). Content is unchanged to b0d54ebbe6. The merge move runs verify again on its head. No rerun here.
- Criterion tests run through the commands `plan.md` names. They were added in 8d5fdc5865 and are the frozen files in `state.yaml`. All match HEAD blobs except `three-theme-network.test.ts` (see C4).

## Criteria

| C | Result | Basis |
|---|---|---|
| 1 | proven | MISSING with research invocation, STALE, UNREADABLE, INVALID, recorded-plan remedy, deployed site and pending deploy halt as before (PLAN_NETWORK_LIVE), live preview draws without the record. The throw in `previewSiteDraws` precedes every plan write in `runPlan`. |
| 2 | proven | `parityGate` catches `TopicOwnershipStop` only in check mode and returns 4 with MISSING/STALE/INVALID plus the binding line. Live case unchanged. |
| 3 | proven | Main fixture network keeps the D8 selected-pages pin. Snapshot restores through its hash check and plans. |
| 4 | cut, recorded | Replay case `test.skip` in a2b76dfbaa. See below. |
| 5 | proven | Committed receipt holds the `buildArgv` argv (`--model claude-opus-5-5 --effort medium --max-budget-usd 4`, allowedTools, no skip-permissions), subtype `success`, cost 0.7775, both absence flags true. Mocked process cases cover usage exit 2, setup failure and budget stop cleanup with other trust entries kept. |
| 6 | proven | Reorder case byte-identical. The binder normalizes order and the generator filters by Set membership. |

### Criterion 4 disposition

This is a planned test disabled after planning. I accept it, and it is not a Fix, for three reasons:

1. The design's standing-design paragraph says: "If neither of the two invocations yields a recording that meets criterion 4, the criterion is cut and reported, never retried past the bound (signpost 5a)." Invocation 1 is stale on `/binding/config_sha256` after the fixture fix 5bfa68a400. Invocation 2 refused at `site-3 article need 10 have 9` after its one top-up, which is C4's required stop. So neither yields a replayable recording.
2. The operator decided on 2026-11-14 (hc t6, plan Implementation notes): no new grant, skip the replay, record criterion 4 as unverified. The `Test-Change` trailer on a2b76dfbaa cites that decision.
3. The report's criteria table records criterion 4 as UNVERIFIED. The setup (planting) case and the theme-blind break case still run and pass.

No operator action is open. The operator has already ruled on the grant.

### Found records read for meaning (design D, recording invocation 1)

`recording/accepted-records.json` lists 10 records, all accepted for site-3 (leak detection). They form two groups. "Slab Leak Repair" has 1 hub and 4 articles: locating, rerouting, epoxy lining, jackhammering a slab. "Leaks Behind Walls" has 1 hub and 4 articles: water stains, bubbling paint, pipe vs roof leak, musty smell. Each one is inside the leak-detection area read broadly (C1: same problem area). Repair records sit in the same leak problem family. None belongs to the water-heater or drain/sewer area. The `either` records `spotting-a-leaking-water-heater-tank` (site-3) and `finding-a-leak-in-a-sewer-line` (site-2) are on allowed sites. The filler candidate `choosing-a-low-flow-showerhead` is unowned. I accept them as data. They are not replayed while C4 is cut.

## Grant and count audit

- Two recorder launches. The report has count lines 0→1 and 1→2, USD 1.57 of 8 spent. Two `check-record-topic-ownership*` logs exist. `issues/timings.jsonl` has two matching check_start/check_end pairs (runs 79da7c0c…, 73ef12e0…). No overrun and no unexplained paid activity.
- Consumer and trust entry absence is recorded on both receipts. The recording-1 transcript stays only in the leaf folder because it holds the operator's email. It is not in the repo.

## Test-Change trailers (f3bd730ecc..HEAD)

- 45497b1b4c, 1261fc13a7, bf634469f8, 8b0b5b6a54: setup upkeep under brief What bullet 3 (not-live setups get explicit ownership). Expectations changed only where brief criterion 1 contradicts the old one: `topic-ownership.test.ts` and `topic-ownership-absent.test.ts` move the theme-blind draw to the live path. `pool-parity` runs the gate on the `--ownership` build, because a not-live gate cannot draw without ownership (criterion 1). `plumbing-plan-baseline.json` adds one key with other hashes unchanged. `satellite-live-replay-cases` route pin adds the new step (brief What bullet 1). Accepted.
- 5bfa68a400: fixture input fix from real `runInit` output. Accepted.
- a2b76dfbaa: skip of the frozen criterion 4 replay, cited operator decision. Accepted as above.
- 7c27b22e34, b0d54ebbe6: cite new fixture, README, manifest and recording files. Not changed old tests. Accepted.

## Docs

- No `AREA.md` is in the diff.
- The SKILL.md route table, Dispatch exit-4 routing, outputs list, quickref and `build-pools-file.md` all match the code: plain build is the stock freeze and prints `ownership binding:`, `--ownership` gates and writes, and `--check` exit 4 has ownership verdicts. The new subroutine states B1/C1–C3, B5, B8/C4–C5 and B9. `search-pools-citations.md` is unchanged.

## Fixes

None.

## Nits

- N1. The three-theme README says site-3's draw "needs 2 topic hubs and 9 articles". It was written in e9f889970c, before the config fix 5bfa68a400 moved the seed hash. Invocation 2 on the fixed config reports `article need 10`, and leaf logs also show `topic_hub need 4 have 3`. The README's own rule ("If you edit control config, check the counts again") was not followed. Deferred because I have not shown the count on HEAD from the planted stock alone, and the planting test checks only that site-3 is short. Promote with the planting-check owned build's stderr on HEAD showing a need other than 2 hubs and 9 articles. Recorded as a lesson case.
- N2. Plan D3 says "No second binding computation exists". `bindStagedOwnership` still hashes staged bodies with `sha256(stableJsonForHash(body))`, while `frozenStockBinding` hashes the written bytes. They agree today because the build writes exactly `stableJsonForHash(body)`, and the criteria 1–3 runs pass on that. If they drift, the plan refuses loudly with STALE. Deferred because there is no consequence today. Promote with a write-path change that makes the two differ.
- N3. The live `runPlan` reads a present record schema-only (74fb488978). It is covered indirectly by the network-plan.test update cases that went green. No test isolates "live update with a present record draws owned, absent draws theme-blind". Deferred because the existing cases fail if the branch breaks (R1 evidence). Promote with a branch break that leaves the suite green.
- N4. The committed `recording/` is invocation 1 and is stale for replay. Only criterion 5 reads it (the receipt). Deferred because the next paid re-record replaces it. No evidence would promote this. It is the recorded C4 cut.

## Lesson

- One judgment lesson written to akrogon `learnings/LESSONS.md` plus `learnings/history/2026-11-14-paid-recording-fixture-dry-run.md` (covers N1 and the spent grant). Uncommitted, for the operator. N2 to N4 are leaf-specific and not reusable.

# Merge (attempt 66479dad-3096-4abf-bc50-9757de3153e0, wake=red)

- Rebase target: 15b0555a5b4239ebfcec10d687005f8b145dcadd (origin/main). Prior reviewed head b0d54ebbe6. Tested head (applied top): 25146be7e782b4f3d2e7a056820f445e81ec2b52.
- Red run 7cdb26ac-78e2-4fce-a005-11a205656ae1 (the command's land verify). It failed on `bun run framework:verify` (the `merge_checks` `verify` command, exit 1), log `implementation/check-verify-1794612574523-700951.log`.

## Failing tests and judged cause

| Test | Script | Output excerpt |
|---|---|---|
| `page-records end-to-end (plan C9) > real chain: pools, init, plan, briefs, peer exclusion, rerun identity` (`.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`) | `test:satellite-anatomy` | `TopicOwnershipStop: HALT: TOPIC_OWNERSHIP_MISSING: .../page-records-e2e-2026-q1/00-network/pools/topic-ownership.json: file is absent; run arch-discover-providers on the finalize route ...` |
| `editorial identity end-to-end > real generator, planner, prep and repeat check over a mixed peer network` (`.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`) | `test:entity-identity` | `TopicOwnershipStop: HALT: TOPIC_OWNERSHIP_MISSING: .../editorial-identity-e2e-2026-q1/00-network/pools/topic-ownership.json: file is absent; ...` |
| `(script) test:drip-cadence` (`.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts:394` via `fit-helpers.ts:108 writeAllEligible`) | `test:drip-cadence` | `TopicOwnershipStop: HALT: TOPIC_OWNERSHIP_STALE: .../cadence-real-inputs-.../fixture-network-2026-q1/00-network/pools/topic-ownership.json: config` |

Cause: the leaf's diff. The new not-live ownership requirement in `previewSiteDraws` (7e2787b740) is reached by not-live test setups the diff never updated. `git diff 15b0555a5b..HEAD --stat` touches none of these three files. The plan's U4 list names all three (editorial-identity-e2e, page-records-e2e, write-satellite-publish-cadence run-real-inputs). In run-real-inputs, the fixture network's frozen ownership is bound to a config the script edits before `writeAllEligible`, which gives STALE. A's verify ran only the `checks` set (`cheap`), not `merge_checks`, so these did not show before merge. I ran no retry or known-red because the cause is in the diff.

This is not a mechanical repair (generator output, lint, schema bump or re-record). It is test setup upkeep under brief What bullet 3, which is implementation work. It goes to A via check.fix. A reproduces each red with its narrowest command (`bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`, `bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`, `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts`), never the whole merge suite.

# Re-check after check.fix (2026-11-14)

- Scope: repair diff 25146be7e7 (rejected rebased head) to b49ac6d4fb. Base 15b0555a5b. origin/main has not moved (report Refresh), so there is no range-diff. Worktree is clean.
- Verdict: **nits** (N1–N4 from the initial review stand, no new finding)

## Repair diff

- fdf98fc2e0: `page-records-e2e.test.ts` and `editorial-identity-e2e.fixtures.ts` call `writeBoundOwnership` after init and before the first plan. `run-real-inputs.ts` rebinds the snapshot's whole-kind ownership after `patchConfig`. Setup only, no expectation changed, and the `Test-Change` trailers cite brief What bullet 3. Accepted.
- b49ac6d4fb: before the live replan in page-records-e2e, the peer site-5 owns the groups its fixture sitemap holds, and site-1 and site-2 alternate over the rest. Setup only, trailer present. Accepted. No defect is introduced: the live `runPlan` reads the present record schema-only, as reviewed in N3.

## Red-merge evidence (report `check.fix after red merge`)

- Recorded command and failing output, rejected run 7cdb26ac with base 15b0555a5b and head 25146be7e7: present.
- Narrow reproductions red on 25146be7e7: repro-page-records exit 1 (1 fail), repro-editorial exit 1 (1 fail), repro-cadence exit 1 (`timings.jsonl` check_end).
- Reruns green on b49ac6d4fb: rerun-page-records 7 pass 0 fail, rerun-editorial 2 pass 0 fail, rerun-cadence exit 0. criteria-fix gives 23 pass, 1 skip (C4, operator decision), 0 fail. `akrogon verify` green on b49ac6d4fb.
- The rejected run listed exactly these three failures, so no other merge-suite failure is pending. The merge verify reruns the full `merge_checks` on the new top.
