# Review B: page-records

Base: `ce0e1b6550c7b1f96a034209234c829cf349d4f5`
Reviewed head: `aff97d4f7e1839c446dc5467aa6650c47f184599`
Verdict: `fix` (1 fix, 2 nits)

## Scope reviewed

Whole diff (47 files) against plan D1-D12, criteria C1-C10, checklist 1-22, design exclusions, and the implementation report. No `AREA.md` in the diff, so the path-existence step is vacuous. No human doc names these surfaces; unchanged pages checked for stale claims: `url-rules.md` (true), plan SKILL.md (no draw-level claims), content SKILL.md (no brief-shape claims), provider `kit/quickref.md` (generic pool lines, true), discover/anatomy examples (still validate per green acceptance).

## Verification evidence

- Independent rerun: `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` → 7 pass, 0 fail, 1686 expects, fresh temp dirs under `/tmp/page-records-e2e-*`.
- Read the generator, pool build, planner, briefs, mapper, lib, smell, schemas, e2e, and every doc hunk; details below.
- Mechanically validated `data/page-records/hvac.json`: 32 records, 4 hubs + 16 articles, 4 topn + 8 comparisons, `record_id === slug`, unique slugs/titles, per-group minimums met (4/4/4/4 articles, 2/2/2/2 comparisons), zero dangling groups, zero archetype tokens.
- Confirmed `partner_business` byte-freeze diff is exactly the two `service_city` reparenting hunks; e2e config orders the read-only peer last; no `slug-pools/`, provider, ranking, link, or appended-page file touched (design exclusions hold).
- Endorsed report M1 (D8 vs D12, O1): the explicit `sha256(seed + slug)` formula plus brief criterion 4 required the `service_city` change; D12's "no record or QA kinds" justification was factually incomplete. Correct call, minimal diff, byte test re-locked.

## Findings

### F1 (Fix): research doc names the wrong halt code for record ban violations

`arch-discover-providers/subroutines/discovery/search-pools-citations.md` step 7 claims a surviving ban violation "halts the build with `POOL_SMELL_FAILED`". For `page_records` values that is false: the lib value check runs during observation validation and maps to `POOLS_SCHEMA_INVALID` (`build-pools.ts` catch → `entryError`), proven by the unit and e2e negatives asserting `POOLS_SCHEMA_INVALID` with `/banned token: delve/`. Only hand-edited frozen files reach `POOL_SMELL_FAILED`. Cites C1 (research instructions must describe record handling accurately) and C2 (halt behavior).

Repair: scope step 7's code sentence, e.g. "...halts the build with `POOL_SMELL_FAILED`, except `page_records` value failures (empty, shape, reserved, or ban) which halt `POOLS_SCHEMA_INVALID` naming the record and rule." Keep the code as is: observation-shape vs frozen-copy codes are a coherent split.

### N1 (Nit): dead exclusion field on `PeerPlanState`

`network-plan.ts:238,286` collects `recordIds` per peer but nothing reads it since the U6f pre-pass (`peerRecordIds`) replaced its purpose. Zero behavior impact, but it misleads about where exclusion comes from. Remove the field, its collection line, and the now-stale comment.

### N2 (Nit): `PAGE_RECORD_POOL_TOO_SMALL` undocumented and unreferenced

`generate-sitemap.ts` `jointSelection` pre-checks halt `PAGE_RECORD_POOL_TOO_SMALL` (raw pool below need, e.g. post-exclusion starvation), but no test names it and `process.md`'s failure table omits it. Behavior and details (`site_id`, `page_kind`, `pool_size`, `required`) are sound. Add one failure-table row so operators hitting the starvation case find it.

## Non-findings (checked, clean)

- Joint selection is exhaustive in PRNG order with the capacity halt carrying need/have; mix order guarantees sections precede children in all three pairs; QA backstop halt retained.
- Exclusion is all-peers pre-pass plus config-order affected accumulation; frozen pools untouched; rerun identity and peer bytes proven by unit and e2e tests.
- Titles, metadata, schemas, brief subject, writer framing, and comparison full ranking all match the plan; provider slugs and ranking logic untouched.
- Tests use the real chain with no mocks of units under test; wording assertions cover only codes, counts, and fixed references.
- Report is complete: temp paths, commands, results, base/head, limitations, and all three mismatches disclosed.
