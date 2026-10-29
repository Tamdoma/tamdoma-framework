# Plan: qa-disjoint-draws

## Decisions

- D1 — QA identity exclusion travels one channel: `GenerateInput.excluded_qa`, accumulated by `previewSiteDraws` in config order exactly like `excluded_record_ids`. `GenerateInput` gains `excluded_qa?: { question_slugs: string[]; topic_slugs: string[]; geo_scope_slugs: string[] }`; `buildPages` filters `qaQuestions` by `record.slug`, `qaTopics` by `slugify(topic)` and `qaGeoScopes` by `slugify(scope)` before `assertPoolSize` and before the joint/geo draws. Answers the design's open point implicitly: exclusion is per drawn identity, not per group — leftover questions of a drawn topic remain drawable by a later site, and a topic whose questions were drawn may still be drawn as a topic_cluster by a later site.
- D2 — `peerDrawState` collects QA identities from the peer's recorded sitemap: `slug` for `question_detail`, `topic_slug` for `topic_cluster`, `slugify(geo_scope)` for `geo_cluster`. `previewSiteDraws` seeds the same three exclusion sets from peers and folds each drawn sitemap's identities in after the draw, beside the existing `excludedRecordIds` accumulation. `site-draws.ts` gains a `slugify` import from `pool-paths`.
- D3 — `expectedFiles` in `build-pools.ts` sums QA need per shared pool path the way `page_records` already does: `qa_questions` (`pools/qa-questions.json`) and `qa_topics` (`pools/qa-topics.json`) sum across all sites; `qa_geo_scopes` sums per `pools/qa-geo-scopes/<geoKey>.json` across the sites sharing that geo file. Slug pools and `neighborhoods` keep `put`/max; the geo-file `need ≥ 1` floor stays. Criterion-3 halt shape is the existing `FROZEN_POOLS_INVALID: <label>: size <have> below need <sum>`. Draw-identity cross-file value collisions (the same scope text in two geo files) are covered by the draw preview, not file sizing.
- D4 — Criterion-4 detail wording (the design's `Open for the plan`): `ensureQaJoint` catches `PAGE_RECORD_GROUP_CAPACITY` from `jointSelection` and rethrows `QA_TOPIC_GROUP_CAPACITY` with the same details `{ site_id, page_kind: 'question_detail', need, have }`. `--check` then prints `site-4: QA_TOPIC_GROUP_CAPACITY need <n> have <m>` through the existing `drawReport`/`POOL_DRAWS_FAILED` line — the config `site_id` prefixes the line, `page_kind`/`need`/`have` name the topic-group shortfall. The same-site single-caller capacity case in `question-records.test.ts` updates to the new code (it proves the QA caller's halt shape).
- D5 — `writeSizedPools` sizes QA pools for the network: topics = `t1 + t2 + max(t_i)` groups, each holding `g = max(ceil(q_i / t_i))` questions — uniform `g` makes any `t_i`-topic subset cover `q_i`, and the `max(t_i)` spare groups cover the update-redraw leg where a staged peer holds one site's old draw. `qa_geo_scopes` = `sum + max` entries per geo file, values namespaced by geo key. The "two local_qa sites draw different topic counts" throw is removed. This is proof setup, not a criterion (standing design).
- D6 — Docs: `search-pools-citations.md` states the summed network need for the three QA pools, the per-topic-group capacity (criterion 5) and the shortfall remedy; `arch-differentiate-satellite-anatomy/process.md` gains the `QA_TOPIC_GROUP_CAPACITY` failure-mode row; `arch-plan-satellite-network/SKILL.md:92` "config-order record exclusions" becomes "record and QA identity exclusions".

## Read-first paths

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `GenerateInput`, `buildPages`, `ensureQaJoint`, `assertPoolSize`, `jointSelection`
- `.claude/skills/_shared/scripts/site-draws.ts` — `peerDrawState`, `previewSiteDraws`, `excludedRecordIds` accumulation, `drawReport` need/have plumbing
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `expectedFiles`, `runCheck` file gates, `parityGate`
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — criterion-5 research instructions
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `writeSizedPools`, the staged-peer record test shape (lines ~740-830)
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — check-mode harness (`buildOnce`, `check`, `tempDir`) and fixtures `config-pools.json`, `observations-pools.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` — QA capacity halt expectations
- `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json` — local_qa mix bands: topic_cluster 3-6, geo_cluster 1-3, question_detail 20-40
- `learnings/history/2026-09-28-seed-fed-blacklist-breaks-replan.md` — exclusion sets stay out of seeds; draw under exclusions in config order

## Interfaces

```ts
// generate-sitemap.ts — new optional input beside excluded_record_ids
excluded_qa?: { question_slugs: string[]; topic_slugs: string[]; geo_scope_slugs: string[] }

// site-draws.ts — PeerDrawState gains QA identity sets
qaIdentities: { questionSlugs: string[]; topicSlugs: string[]; geoScopeSlugs: string[] }
// previewSiteDraws seeds three sets from peers and draws, passes
// excluded_qa: { question_slugs: [...], topic_slugs: [...], geo_scope_slugs: [...] }
```

## Criterion-condition tracing

Each condition a decision can reachably break gets a case red-at-planning:

- D1 vs "no slug appears on two sites": violation = filter applied after the draw, or raw (unslugified) keys for geo scopes. Cases: T1 asserts pairwise-disjoint identity sets plus staged-peer exclusion (forced overlap on base); T2 asserts the shared geo scope lands on at most one site; temp-edit red: strip the topic/scope filter and rerun T1/T2. Question-slug filter omission is caught by T1's question intersection assertion.
- D2 vs "including against a read-only peer's recorded sitemap": violation = dropping a kind from peer collection. Case: T1's peer leg stages a full QA sitemap (all three kinds) on site-3 — omitting any kind redraws its values and fails the disjoint assertion. Temp-edit red: drop `geo_cluster` from `qaIdentity`; T1 fails on scope overlap.
- D3 vs "halts naming pool, need and have": violation = `put`/max kept for a QA pool. Case: T3 stages size = per-site max < summed need; the base prints `OK` (red), the fix halts `size <max1> below need <sum>`; assertion pins the exact sum, not a range.
- D3/D1 vs "topic groups carry enough questions": violation = file gate counts raw entries while draws consume filtered entries — trace: exclusions shrink `qaQuestions` before `assertPoolSize`, so a file that passes the summed gate can still fail `QA_QUESTION_POOL_TOO_SMALL` or `QA_TOPIC_GROUP_CAPACITY` at draw. That is correct behavior (the parity gate reports it); no case added — the file gate is a floor, the draw is the check.
- D4 vs "names the site and topic-group need/have": violation = keep `PAGE_RECORD_GROUP_CAPACITY` (indistinguishable from record-pool capacity) or lose need/have. Case: T4 asserts the QA code plus literal `need`/`have` fields and the site prefix; temp-edit red: drop the rethrow, T4 fails on the generic code.
- D5 vs feasibility: violation = leftover-group starvation (peer claims empty the only feasible groups). Traced in D5's sizing arithmetic; T1 exercises the worst leg (peer holds site-1's whole old draw).
- Determinism: exclusions are inputs to pool filtering only, never to `seedDigest`/`personaDrawSeed` — traced: `seedDigest` reads persona_id, niche, geography, seed only. Case: T1's byte-identical reruns.

## File/criterion checklist

### Wave 1 (3 units, disjoint paths)

- U1 `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` + `.claude/skills/arch-differentiate-satellite-anatomy/process.md` — D1, D4. Owns the `excluded_qa` input and `QA_TOPIC_GROUP_CAPACITY`.
- U3 `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — D3. `expectedFiles` sums for `qa_questions`, `qa_topics`, `qa_geo_scopes`.
- U4 `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` + `.claude/skills/arch-plan-satellite-network/SKILL.md` — D6.

### Wave 2 (1 unit)

- U2 `.claude/skills/_shared/scripts/site-draws.ts` — D2. Depends on U1's `excluded_qa` input to compile.

### Test file touched by implementation (expectation change)

- `.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` — same-site QA capacity expectation → `QA_TOPIC_GROUP_CAPACITY` (D4). Done with U1; record-pool cases unchanged.

### New tests committed ahead of product code (this pass)

- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `writeSizedPools` rework (D5) + `qaIdentities`/`qaNeeds` helpers + test `two local_qa sites draw disjoint QA identities against each other and a staged peer` (criteria 1, 6) + test `a geo-scope value in two geography files is drawn by at most one site` (criterion 2).
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — `qaNeeds`/`padQaObs` helpers + test `a QA pool below the network need halts --check naming pool, size and need` (criterion 3) + test `sufficient totals with thin topic groups halt --check naming site, need and have` (criterion 4) + doc-statement test (criterion 5).

## Verification

| criterion | proof | command | size | rerun trigger |
|---|---|---|---|---|
| 1 | `network-plan.test.ts` QA test: 3-site config (site-1, site-2 `local_qa` Chicago/Evanston; site-3 `local_qa` Naperville), QA pools rewritten post-setup to `Q = q1 + q2 + q3` (base forced overlap), `runPlan`, then stage site-1's sitemap on site-3 + cycle {site-1, site-2} + `runPlan`; assert pairwise-disjoint question-slug/topic-slug/slugified-scope sets across all three sitemaps. Base red: staged peer's values are redrawn verbatim. | `akrogon run-check --name c1-qa-disjoint -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'disjoint QA identities'` | minutes | generate-sitemap, site-draws, writeSizedPools, test |
| 2 | same file: overwrite `qa-geo-scopes/chicago-il.json` = `{'Fixture Shared County'} + c1−1 unique fillers`, `evanston-il.json` = `{'Fixture Shared County'} + c2` unique fillers; `runPlan`; assert slugified shared value drawn by exactly one site and Evanston draws all `c2` fillers. | `akrogon run-check --name c2-geo-scope-shared -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'geo-scope value in two geography files'` | minutes | same |
| 6 | folded into the c1 test: byte-identical rerun assertions after the fresh plan and after the update plan (existing suite's `artifactBytes` pattern). | (same command as c1) | — | same |
| 3 | `build-pools.test.ts` check-mode: 4-site config (append site-4 `local_qa` Phoenix), `padQaObs` pads QA observations to the summed network need, `runBuild` must pass, then truncate `qa-questions.json` to `X = max(q3, q4)`; `--check` → exit 1, `FROZEN_POOLS_INVALID`, `qa-questions.json: size <X> below need <q3+q4>`; guard `X >= each single-site need` and `X < sum`. Base red: max-sizing prints `OK`. | `akrogon run-check --name c3-check-summed-need -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts -t 'below the network need'` | seconds | build-pools, test |
| 4 | same describe: 2-site `local_qa` config, iterate site-2 cities until `max(ceil(q1/t1), ceil((q1+q2)/(t1+t2))) <= floor((q2-1)/t2)`; build succeeds on padded obs, then rewrite `qa-topics.json` = `t1+t2` topics and `qa-questions.json` = `g` questions per group; `--check` → exit 1, `HALT: POOL_DRAWS_FAILED`, `site-2: QA_TOPIC_GROUP_CAPACITY` + `need q2` + `have t2*g`; site-1 not marked failed. Base red: code mismatch `PAGE_RECORD_GROUP_CAPACITY`. | `akrogon run-check --name c4-topic-group-capacity -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts -t 'thin topic groups'` | seconds | generate-sitemap (code), site-draws, build-pools, test |
| 5 | doc test: `search-pools-citations.md` names `qa_questions`, `qa_topics`, `qa_geo_scopes`, `local_qa`, `POOL_COUNT_INSUFFICIENT`, `POOL_DRAWS_FAILED`. | `akrogon run-check --name c5-research-instructions -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts -t 'research instructions'` | seconds | doc or test |

Recorded reds on base (run via `akrogon run-check`, logs under `implementation/`):

- c1: `error: site-3 repeats a questions identity drawn earlier: disjoint-q-l-d` — sites draw from the same pool with no exclusions.
- c2: `site-2 must not redraw the shared scope` — both sites drew `fixture-shared-county` from their own geo files.
- c3: `expect(result.code).toBe(1)` received `4` — the under-network-need file passes the base's per-site-max gate and the check proceeds to the evidence verdict instead of halting.
- c4: `HALT: POOL_DRAWS_FAILED: site-2: PAGE_RECORD_GROUP_CAPACITY need 32 have 21` — construction works on base; the code is the generic one.
- c5: `search-pools-citations.md should name local_qa` (also missing `POOL_DRAWS_FAILED`).
- updated expectation: `question-records.test.ts` 'no drawable cluster' receives `PAGE_RECORD_GROUP_CAPACITY`, expected `QA_TOPIC_GROUP_CAPACITY` (D4).

Existing-suite proofs to keep green: `question-records.test.ts` (`test:satellite-anatomy`, D4 expectation), `network-plan.test.ts` whole file (writeSizedPools consumers), `build-pools.test.ts` whole file, `pool-parity.test.ts` and `site-draws-preview.test.ts` (no changes — draw channel preserved). Cheap check covers `framework:verify:cheap` at merge.

## Notes

- No `Open for the plan` items remain: the criterion-4 detail wording is D4.
- No env vars named by the design; `akrogon status` shows no `Missing:` lines.
- Update-cycle appended pages need no QA exclusion (design exclusion, B-verified): `new_article` ideas are article/blog_post kinds carrying `record_id`, already reserved.
- The derived `site_id` inside `QA_TOPIC_GROUP_CAPACITY` details (`hvac-phoenix-az-persona-01`) is unchanged from `jointSelection`; the config `site_id` names the site via the `drawReport` line prefix — same split as `PAGE_RECORD_GROUP_CAPACITY` today.
