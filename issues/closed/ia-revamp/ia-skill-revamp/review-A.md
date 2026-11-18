# Review A: ia-skill-revamp

Slot A, check.review, 2026-11-17. Base `2c4eb98406`, reviewed head `4cfb50cbf2` (tree `3f95b7cb71`).

Verdict: **nits**

## Verification evidence

- `akrogon verify` is green on tree `3f95b7cb71` (receipt `5ad147b7`, reused for the trailer-only heads `8a4ffdc23b` and `4cfb50cbf2`).
- Criterion proofs from `implementation/report.md`, logs in `implementation/`:
  - Stage 4: 19 pass.
  - Full ia-spine: 76 pass. Rerun on cc78c4f76a's tree: `check-lint-fix-spine-1794888791836-1292906.log` 0.
  - keyword-intent: 15 pass, 2 skip. The skips are on base: `keyword-intent.test.ts:161` waits on the schema-spine producer-ecommerce recording, cut by the operator 2026-11-13.
  - map-unit-types, `scan-context-loading.ts --check`, `contracts:verify`, url-depth and tsc: all 0.
- I reran nothing. No code changed after those runs, and I found no concern that needed a new run.

## Grant audit

- 7 count lines, `launch 1/10` through `7/10`, prior use 0.
- 7 `check-u4-<case>-*.log` files.
- 7 start/end pairs in `issues/timings.jsonl` (`u4-buffalo` through `u4-keyword-intent`), all exit 0.
- No overrun. No paid activity outside these lines.

## Checks made

1. Criterion 8 sweep. `grep -rnE "detection/business-scope|detection/business-type|mapping/plb-locations|mapping/sab-service-areas|<name>.md"` over `.claude` (md, yaml, ts), fixtures and transcripts excluded, finds only `ia-spine.test.ts`, which is the test that checks for them. `arch-create-ia` has no step that asks the user: no `AskUserQuestion`, "ask the user/operator" or "confirm with" anywhere in the skill.
2. AREA.md: none is in the diff, and none names `arch-create-ia` or its old output names. No stale `[project]-navigation.md` or `ia/architecture.md` remains in live files. The `ia/architecture.md` hits are explicit scratch paths in `record-mockup-*.ts` and a test.
3. Docs: the `.claude/docs` edits swap removed subroutine names for kept ones (`detection/business-model`, `detection/competitors`), and the claims match the skill. `llm-context.md:54` still describes the IA correctly. No other documented behavior changed.
4. Consumers: `produces` grew from `ia_path` to `ia_path`, `navigation_path`, `page_plan_path` and `competitor_marks_path`. `arch-create-wireframe` already reads `navigation_path`, which now has a producer. No consumer key was removed.
5. Required inputs: `business_info_path` and `output_path` were required on base too, and `output_path` had no producer there either. These are not regressions (see N1).
6. `ia-plan.ts` against D3-D11:
   - The pair fold gives `unread`/`city_phrase`/`keep`/`thin` priority over merge.
   - Geo placement joins area and `location` (D6).
   - The hub check matches the support-hub decision (`/resources`, `/blog`, `footer_support_hub`).
   - The suggestion volume follows D7.
7. A's own test changes, each with a real source:
   - `4463b01d88`: Buffalo `ia.md:139` `### Open`.
   - `dfa4402f1b`: titles `suggestions.yaml` term "bed bug treatment" (210).
   - `a92e38930a`: keyword-intent `log.md:47` on the 2-product catalog.
   - `cc78c4f76a`: lint only.
   - Trailer-only commits `b8bb1a1292`, `8a4ffdc23b` and `4cfb50cbf2`.

## Fixes

None.

## Nits

- **N1. `business_info_path` is required but nothing reads it.**
  - Where: `arch-create-ia/SKILL.md:21`.
  - Concern: a dead required input. The local fixture has no `business/info.md`, so `capture-ia.ts:168-172` passed `facts/gbp-profiles.yaml` in its place.
  - Why deferred: `business/info.md` is still a live record (`write-research-voc`, `dev-build-astro`), so real projects resolve it. Editing SKILL.md would make all 7 recordings stale.
  - Promote when: a real project without `business/info.md` halts IA dispatch on this input.
- **N2. No real run now covers guide versus category keywords.**
  - Concern: after `a92e38930a`, the real keyword-intent recording holds no BUYING-GUIDE row. The guide/category keyword split is still checked on the static schema-spine fixture (`keyword-intent.test.ts:166`), but its description check (`:189`) is skipped on base.
  - Why deferred: plan D21 chose the 2-product e-commerce inputs, and the skill's under-5 rule is correct.
  - Promote when: a guide/category keyword collision shows in a real run. Fix path: an e-commerce case with 5 or more products in one category, then re-record ecommerce and keyword-intent (2 launches; 3 remain).
- **N3. The geo fact count matches on the area name only.**
  - Where: `ia-plan.ts:255`. The count joins `facts/local.md` entries on area name only, while placement (`:254`) joins area and location. `AreaEntry` carries no location, so the file format cannot attribute an entry when two locations share a place name.
  - Why deferred: no real input reaches it. A place under two locations comes from an area under two offices, which `phrases.yaml` refuses (`GEO_AREA_SHARED`, `:250`).
  - Promote when: a real `phrases.yaml` lists the area under one office while `local.md` holds it under two.
- **N4. One-city geo route.**
  - Concern: with one office city, a geo page sits at `/<area>` under the `/` landing page (`local-pages.md:57`, `ia-plan.ts:351`). The brief's literal `/locations/<location-slug>/<area-slug>/` fits the multi-office case. In the one-city case, the brief's own rule that the homepage is the GBP landing page leaves no `/locations/<slug>` page to sit under.
  - Why deferred: plan D13's reading. Criterion 5 (Buffalo, three offices) holds.
  - Promote when: the brief owner states that one-city geo pages must sit under `/locations/`.
- **N5. Stale wireframe description.**
  - Where: `arch-create-wireframe/SKILL.md:77` still describes `ia_path` as "architecture.md". The key resolves the same.
  - Why deferred: wording only, on the wireframing leaf's surface.
  - Promote when: a reader resolves the IA file by that name.

## Operator actions

None.
