# Sub-brief 2: QA identity exclusions in site-draws preview and peer read (plan D2)

Worktree: /home/ivan/.akrogon/worktrees/framework/qa-disjoint-draws-u2 (created after U1 lands; A will confirm the path exists)

## 1. Goal

Make `previewSiteDraws` exclude QA identities already drawn by earlier sites or recorded on read-only peers, exactly like `excluded_record_ids`, so no two `local_qa` sites in a network share a question slug, topic slug or slugified geo-scope value. Plan decision: D2 (consumes D1's `GenerateInput.excluded_qa`).

## 2. Acceptance criteria

1. `PeerDrawState` in `.claude/skills/_shared/scripts/site-draws.ts` gains `qaIdentities: { questionSlugs: string[]; topicSlugs: string[]; geoScopeSlugs: string[] }`.
2. `peerDrawState` collects, for `local_qa` peers, from the recorded sitemap: `slug` of each `question_detail` page, `topic_slug` of each `topic_cluster`, and `slugify(geo_scope)` of each `geo_cluster` — `geo_scope` holds a display string so it must be slugified to compare with pool keys.
3. In `previewSiteDraws` (`computePreview`): three exclusion sets are seeded from `peerState.qaIdentities` (all peers) beside `excludedRecordIds`; each site's `generateSitemap` call receives `excluded_qa: { question_slugs: [...excludedQaQuestionSlugs], topic_slugs: [...excludedQaTopicSlugs], geo_scope_slugs: [...excludedQaGeoScopeSlugs] }`; after each `local_qa` draw, its sitemap's `question_detail` slugs, `topic_cluster` topic_slugs and `slugify`d `geo_cluster` geo_scopes are folded into the three sets — mirroring the `excludedRecordIds` accumulation at ~line 155.
4. `site-draws.ts` gains `slugify` in the existing `pool-paths` import.
5. The planned tests `two local_qa sites draw disjoint QA identities against each other and a staged peer` and `a geo-scope value in two geography files is drawn by at most one site` in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` go green (the second also needs U3's `expectedFiles` sum, already landed on your base); `site-draws-preview.test.ts` stays green.

## 3. Read-first list

- `.claude/skills/_shared/scripts/site-draws.ts` — `PeerDrawState` ~line 50, `peerDrawState` ~line 100 (sitemap identity collection), `computePreview`/`previewSiteDraws` ~lines 130-170 (`excludedRecordIds` seed + accumulation, `generateSitemap` call)
- `.claude/skills/_shared/scripts/pool-smell.ts` — `geoKey` usage precedent (~line 330)
- `.claude/skills/_shared/scripts/pool-paths.ts` — `slugify`
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — the committed `two local_qa sites ... staged peer` test (shows `qaIdentities` assertion shape; do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `site-draws.ts`: extend `PeerDrawState`; collect QA identities in `peerDrawState` (local_qa pattern only); three sets in `computePreview`; pass `excluded_qa` into every `generateSitemap` call (empty sets for non-local_qa callers are fine — `buildPages` reads `excluded_qa` only for `local_qa` inputs); fold drawn QA identities in after each successful preview site build.
- Consumed interface (already on base, from U1): `GenerateInput.excluded_qa?: { question_slugs: string[]; topic_slugs: string[]; geo_scope_slugs: string[] }`.
- The `PreviewSite` type gains nothing — exclusion is internal to the preview.
- `drawReport`, `renderReport` and `writeSitemap` are unchanged.

## 5. Do-not, reasons and exceptions

- Do not record drawn QA slugs into seeds or the draw report — exclusion sets stay out of seeds (lesson 2026-09-28) and the report's need/have lines already come from `generateSitemap` errors.
- Do not filter `recordPool`/`excludedRecordIds` logic — QA exclusion is a parallel channel.
- Do not touch `generate-sitemap.ts` — U1 owns it; if `excluded_qa` is absent from your base, return a mismatch, do not implement it yourself.
- Do not edit tests — locked; a red planned test is a mismatch returned to A.
- Mismatch path: return a mismatch with evidence to A; the exception is a revised brief from A.

## 6. Ordered steps

1. Add `qaIdentities` to `PeerDrawState` and collect it in `peerDrawState` (criteria 1-2).
2. Seed three sets in `computePreview`, pass `excluded_qa`, fold after each draw (criterion 3).
3. Add the `slugify` import (criterion 4).
4. Run the targeted tests (section 7).

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile
akrogon run-check --name u2-disjoint -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'disjoint QA identities'
akrogon run-check --name u2-geo-shared -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'drawn by at most one site'
akrogon run-check --name u2-site-draws -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts
akrogon run-check --name u2-network-plan -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
```

## 8. Done-when, evidence and report

All four check labels exit 0 with cited `check <label>: <exit> <path>` lines. Commit only your chunk (`feat(qa-disjoint-draws): QA identity exclusions in site draw preview`), return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
