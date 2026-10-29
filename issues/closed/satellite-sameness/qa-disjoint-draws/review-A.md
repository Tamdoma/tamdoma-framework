# Review A: qa-disjoint-draws

Base: `708d934771de4c3ecf67003891ab6d65d2d59f6d` — reviewed head: `f5ed6b82b3c07a2e4035b59968827de95d847397`

## Verification evidence

- `akrogon verify` on `f5ed6b82`: `verify leaf f5ed6b82b3c07a2e4035b59968827de95d847397: green` (all `checks` commands pass; receipt for merge).
- All five planned criterion proofs green on this head via `akrogon run-check` (c1 `disjoint QA identities`, c2 `geo-scope value in two geography files`, c3 `below the network need`, c4 `thin topic groups`, c5 `research instructions`) — logs under `implementation/check-c*-*.log`, recorded in `implementation/report.md`.

## Diff review against plan/design

- D1: `GenerateInput.excluded_qa` filters `qaQuestions` by `record.slug`, `qaTopics` by `slugify(topic)`, `qaGeoScopes` by `slugify(scope)` before `assertPoolSize` and both draws; non-`local_qa` sites skip QA loads entirely so the always-passed empty sets are inert. Slug-side identity confirmed: `question_detail` page slug is `questionRecord.slug`, `topic_slug` is `slugify(topicName)`, `geo_scope` page field is the raw scope slugified on collection — collection and exclusion use the same `slugify` over the same strings.
- D2: `peerDrawState` collects the three identity sets for `local_qa` peers only; `computePreview` seeds sets from all peers beside `excludedRecordIds`, passes `excluded_qa` to every `generateSitemap` call, and folds drawn identities in after each `local_qa` build. Peer seeds are excluded as required (exclusion sets never enter seeds — 2026-09-28 lesson upheld).
- D3: `expectedFiles` sums `qa_questions`/`qa_topics` per path and `qa_geo_scopes` per geoKey path (the path itself carries the geo key, so per-file sums are correct); `put` semantics for slug/name-topics/citations and the geo `need ≥ 1` floor unchanged. Only `expectedFiles` touched; pool write path unchanged as design excluded.
- D4: `ensureQaJoint` rethrows only `PAGE_RECORD_GROUP_CAPACITY` from `jointSelection` as `QA_TOPIC_GROUP_CAPACITY` with the same `details` (constructor signature verified: `SitemapGenerationError(code, details)`); record joints keep the generic code. `process.md` row added in the existing table format.
- D5/D6: `writeSizedPools` reworked to summed sizing (test-side proof setup); `search-pools-citations.md` states summed need + per-group capacity + remedy; `SKILL.md:92` updated.
- Both `generateSitemap` callers covered: preview passes `excluded_qa`; the CLI handoff leaves it undefined → empty sets → unchanged single-site behavior (the `pool-parity` / handoff tests stayed green).
- No `AREA.md` files in the diff. No lessons applied or removed. Design exclusions hold (no per-site pools, no field renames, no seed changes).

## Doc surface

`process.md` QA capacity row correct; `search-pools-citations.md` new bullet consistent with implemented behavior (summed sizing, per-`geo_key` geo sums, `POOL_DRAWS_FAILED` site need/have); `SKILL.md` wording accurate. No documented behavior left mis-described.

## Findings

None.

## Verdict

`ready`
