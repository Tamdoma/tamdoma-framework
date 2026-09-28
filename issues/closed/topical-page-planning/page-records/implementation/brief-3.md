# Brief U3: sitemap records, joint selection, titles, metadata

## 1. Goal

Make the sitemap consume page records with joint section/page selection: plan D2, D5 (needs side), D6 (validation side), D7, D8, D9, D12 (checklist 7-10, 21, byte-freeze part of 19).

## 2. Numbered acceptance criteria

1. `requiredPoolCounts` emits `page_records` needs for the four record kinds (no slug needs for them) and unchanged needs otherwise; missing `page_records_path` halts `POOL_PATH_MISSING`.
2. Joint selection finds a feasible section set whenever one exists (order-independent) and halts `PAGE_RECORD_GROUP_CAPACITY` naming site, kind, need, have otherwise; every record child's parent group matches; exclusion ids are never drawn.
3. Record pages use record titles, QA pages use question/topic text, all other kinds keep byte-identical `titleize(slug)`; `provider_review`/`service_city` parent in seeded-hash round-robin order.
4. Record pages persist `record_id,subject,group`; `topic_cluster` persists `group`; schema plus TS type carry the three optional fields; pre-leaf sitemaps still validate.
5. `partner_business` bytes stay identical; the other byte-freeze fixtures match the new intended output; `question-records.test.ts` asserts bytes for `partner_business` only; acceptance plus question-records suites are green.

## 3. Read-first list

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
- `.claude/workspaces/seo/satellite-network/lib/page-records.ts` (landed by U1; if absent, stop and return a mismatch)
- Copy pattern: `resolveQuestionParentUrl` plus `drawWithoutReplacement` in the generator
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, `data/sitemap.schema.json`, `data/parent-child-rules.json`, `data/page-records/hvac.json` (new), `test/fixtures/byte-freeze/*` (regen), `test/acceptance.test.ts`, `test/question-records.test.ts`, `test/fixture-network/phases/boundary-test.ts` (needs assertions only). Prerequisites: U1 landed (`page-records.ts`, `page_records_path`, schemas). Consumes: `PageRecord`, `RESERVED_SLUGS`, `assertValidPageRecord` (for stub self-check, not per-draw).

Binding behavior:

- Import `RESERVED_SLUGS` from lib; delete the local set.
- `GenerateInput` gains `excluded_record_ids?: string[]`; treat missing as empty.
- `needsFromCounts`: for `article,topic_hub,topn_list,comparison` push `{pool:'page_records',page_kind,route_key:null,count}`; all other branches unchanged.
- `validateInput`: add `pool_paths.page_records_path` to `requiredPaths`.
- Load records from `page_records_path` once; drop excluded ids; partition by `page_kind` (no `route_key` filtering).
- Joint search per site: shuffle section candidates with the site PRNG; iterate combinations of the drawn section count in that order; first set whose exact-group-matching children (outside exclusion) cover the drawn child count wins; draw children in shuffled order. Same shape for hubs/articles, topn/comparisons, and clusters/questions via `slugify(group)` versus cluster slug. Exhaust all combos before halting `PAGE_RECORD_GROUP_CAPACITY {site_id,page_kind,need,have}`.
- Parents: record children to the selected section with equal group (first in selected order on ties); questions keep `resolveQuestionParentUrl` as backstop; `provider_review`/`service_city` sort rule-named parents by `sha256(seed+slug)` hex ascending then `parents[i%len]`.
- Titles: record/QA text as decided; every other call site still calls `titleize`.
- Metadata: set the three fields per D9; schema adds three optional `minLength:1` strings, no conditionals; `_selection` object in rules JSON plus optional field on both `ParentChildRules` readers (the plan-network reader lives in another unit's file: add the field there too ONLY if typecheck of your file needs it; otherwise leave it and say so).
- Stub `hvac.json`: `{_schema_version:'1.0.0',records:[...],sources:['https://example.com/seed']}` with at least 4 hub groups x 3 articles, 2 topn groups x 2 comparisons, unique slugs/titles, valid slugs, no banned tokens, no archetype token (`family-owned,clinical,editorial,local-expert,luxury,eco,pragmatic,disruptor,master-practitioner,patient-teacher,field-veteran,methodical-diagnostician`) in any slug.

## 5. Do-not, reasons and exceptions

- Do not touch `build-pools.ts`, `network-plan.ts`, `prepare-briefs.ts`, provider schemas, or docs: other units own them.
- Do not filter draws by `route_key` and do not suffix slugs to dedupe: the plan forbids both.
- Do not add metadata to frozen entries or change `partner_business` output: criterion 8.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay out because waves share the lane; route filtering and slug suffixing stay out because the plan forbids them; frozen bytes stay intact because criterion 8 demands it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Add the needs plus validation plus reserved-import hunks; extend `question-records.test.ts` style coverage with one joint-selection test (feasible pool with an adversarial draw order passes) and watch it fail (criteria 1-2).
2. Implement joint search, exclusion, parenting, titles, metadata (criteria 2-4).
3. Add schema fields, `_selection` note, and the stub; self-check the stub against the lib check in a scratch run, not in the generator (criteria 3-4).
4. Regen byte-freeze fixtures by running the generator and reviewing each diff hunk as record-intended; narrow the cross-type assertion to `partner_business`; fix `acceptance.test.ts` and `boundary-test.ts` assertions the interface change breaks, minimally (criterion 5).
5. Run section 7 commands; repair only this unit's files. About 8 files, under 30 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts
bun test ./claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted results, including the byte-freeze diff summary (which fixtures changed and why each hunk is record-intended) and proof `partner_business` bytes are identical.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
