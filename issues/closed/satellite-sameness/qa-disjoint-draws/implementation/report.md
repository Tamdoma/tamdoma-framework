# Implementation report: qa-disjoint-draws

Base: `708d934771de4c3ecf67003891ab6d65d2d59f6d` (origin/main after final refresh; earlier base `40c05265913148e5ca1def5cd860993eb31f0d47`)
Head: `f5ed6b82b3c07a2e4035b59968827de95d847397`

Refreshes: two, both clean rebases with no conflicts. First `40c052659` → tests rebase (564770f2c); second `40c052659` → `708d9347` replaying 5 leaf commits cleanly.

## Waves and units

- W1/U1 (worker, commit `af48cca45`): `generate-sitemap.ts` gained `GenerateInput.excluded_qa`, three exclusion Sets filtered `qaQuestions`/`qaTopics`/`qaGeoScopes` before `assertPoolSize` and the draws (D1), and `ensureQaJoint` rethrows `jointSelection`'s `PAGE_RECORD_GROUP_CAPACITY` as `QA_TOPIC_GROUP_CAPACITY` with the same details (D4). `process.md` gained the `QA_TOPIC_GROUP_CAPACITY` row (D6 half). `check u1-question-records: 0`, `check u1-anatomy: 0`, typecheck clean.
- W1/U3 (worker, commit `ab80fabf0`): `expectedFiles` in `build-pools.ts` sums `qa_questions`, `qa_topics` and per-geo-file `qa_geo_scopes` needs, mirroring `page_records` (D3). `check u3-check-summed: 0`; `check u3-build-pools: 1` on the two then-expected reds (c4, c5).
- W1/U4 (worker, commit `c923b0cfd`): `search-pools-citations.md` states the summed QA network need, per-group `qa_topics` capacity and the `POOL_COUNT_INSUFFICIENT`/`POOL_DRAWS_FAILED` remedy; `SKILL.md:92` "config-order record exclusions" → "record and QA identity exclusions" (D6). `check u4-doc-test: 0`.
- W2/U2 (worker, commit `312ebf3f4`): `site-draws.ts` `PeerDrawState.qaIdentities`, `peerDrawState` collects QA identities for `local_qa` peers (question `slug`, `topic_slug`, `slugify(geo_scope)`); `computePreview` seeds three sets from peers, passes `excluded_qa` to `generateSitemap` and folds each drawn sitemap's QA identities in beside `excludedRecordIds` (D2). All four u2 labels 0.

Worker worktrees `qa-disjoint-draws-u1`, `-u2`, `-u3`, `-u4` all removed; commits cherry-picked serially, changed tests rerun after each pick (`pick-u1-anatomy` 0, `pick-u3-pools` 1 with only the then-expected doc red, `pick-u4-pools` 0, `lane-network-plan` 0).

## Criterion proof (final head, after last rebase)

- c1: `check c1-qa-disjoint: 0` — `implementation/check-c1-qa-disjoint-1793226741878-893505.log` (3-site disjoint identities incl. staged peer, reruns byte-identical)
- c2: `check c2-geo-scope-shared: 0` — `implementation/check-c2-geo-scope-shared-1793226742419-893790.log`
- c3: `check c3-check-summed-need: 0` — `implementation/check-c3-check-summed-need-1793226742663-893955.log` (`FROZEN_POOLS_INVALID`, `size 32 below need 64`)
- c4: `check c4-topic-group-capacity: 0` — `implementation/check-c4-topic-group-capacity-1793226742929-894097.log` (`POOL_DRAWS_FAILED: site-2: QA_TOPIC_GROUP_CAPACITY`)
- c5: `check c5-research-instructions: 0` — `implementation/check-c5-research-instructions-1793226743149-894177.log`

## Full verification

`akrogon verify` on `f5ed6b82b3c07a2e4035b59968827de95d847397`: `verify leaf f5ed6b82b3c07a2e4035b59968827de95d847397: green` — all configured `checks` commands pass (wall time ~10 min; run foreground, exit observed).

`merge_checks` not run — merge turn only.

## Changed files and reasons

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — D1 exclusion input + D4 QA capacity code
- `.claude/skills/arch-differentiate-satellite-anatomy/process.md` — D4/D6 failure-mode row
- `.claude/skills/_shared/scripts/site-draws.ts` — D2 peer/preview QA identity exclusions
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — D3 summed need
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — D6 research instruction
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — D6 wording
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`, `.claude/skills/arch-discover-providers/test/build-pools.test.ts`, `.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` — planned red-first criterion tests (committed at planning, `Test-Change` trailer on `564770f2c`)

## Known limitations

- `search-pools-citations.md` says "`--check`/`--verify` pass" while `build-pools.ts` accepts only `--check`; the second command is `network-plan.ts --verify`, which reaches the same pools. Deliberate wording per brief.
- No new lessons found.

## Unverified criteria

None.

## check.fix — merge red repair (attempt 6e134938-3ebe-499b-9bc2-d8d3543c06ca)

- Recorded command: `bun run framework:verify` (merge `akrogon verify --attempt 6e134938`), red run `b38d1a48-4f3c-4b0b-a268-38e7ef0585f1`; failing output: `test:entity-identity` → `BUILD_POOLS_FAILED: HALT: POOL_COUNT_INSUFFICIENT: qa-topics.json: have 6 need 7`. Rejected run's base `a61f027e07314309da5a2f4254ea571cad140dcc`, head `67d8a74f3f5e45025aefc6508f37bfb5da314a0c`.
- Reproducing command (red on rejected head): `akrogon run-check --name fix-repro -- bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts -t 'real generator, planner, prep and repeat check over a mixed peer network'` → `check fix-repro: 1`, `implementation/check-fix-repro-1793228357478-2070840.log`.
- Finding (F2, review-B Handed to A): the e2e fixture copies the recorded observations sized for the old QA reuse contract; the leaf's summed preflight now needs 7 topics against 6. Repair: `buildNetworkInputs` in `editorial-identity-e2e.fixtures.ts` clones the QA supply once like `page_records` (12 topics, 156 questions, cloned `group` = cloned topic `value`, unique `CLONE_WORDS` lead tokens; +85 words). Geo files already disjoint — untouched. No gate weakened.
- Repair commit: `944b2a81a3` cherry-picked as `e0373a6d5` (with `Test-Change` trailer citing F2).
- Rerun (green): same reproducing command on resolved head — `check fix-repro-rerun: 0`, `implementation/check-fix-repro-rerun-1793228620878-2342485.log`; base `1c483c89806ed0b929cc5531ff8d4d6df0d5cfba` (post-repair refresh), head `e0373a6d5a02c3262b5720a75e2b63bf08420e0b`.
- Criterion proofs rerun on this head (fixture not a direct input, but head moved): c1–c5 all `check <name>: 0`, logs `implementation/check-c*-17932286*-.log`.
- `akrogon verify` on `e0373a6d5`: `verify leaf e0373a6d5a02c3262b5720a75e2b63bf08420e0b: green`.
