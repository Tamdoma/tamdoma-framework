---
slug: seo-planning-narrow
phase: plan.synthesis
slot: A
base: 5de547004ae11e9d9c14f08fffc2536994e33b2a
---

# Plan: seo-planning-narrow

## Decisions

- D1 Planning inputs. Every planning subroutine and `phases/whole-skill-planning.md` require `page_plan_path`, `wireframes_path` and `business_data_path` (keys that already exist in `.claude/workflow/skill-dependencies.yaml`) and drop `ia_path`. The scope comes from the route (`planning-local`, `planning-national`, `planning-ecommerce`). Local PLB/SAB comes from the page plan's `offices[].office_type`, never from IA `business-type`. `business_schema_type` stays a local input. Section ids come only through the shared reader (`joinRoute(readWireframes(W), route).sections`).
- D2 Pages. The page set is the page plan's `routes[]`. Planning writes no page the plan lacks and never writes sections or slugs.
- D3 meta-mapping H1. The Quick Reference Table becomes `| Page URL | Title Tag | Meta Description | H1 |`, and each detail block gains an `**H1**` row. `parseMetaMapping` returns `{route, title, description, h1, primary_keyword}`. The H1 cell is read by header name, so column order is not assumed.
- D4 Open question answered: an older meta-mapping whose Quick Reference Table has no H1 column is refused. `parseMetaMapping` throws `MetaMappingError` with code `META_MAPPING_H1_MISSING` and the hint "rerun seo-planning" (S16). `meta-plan-summary.js` reports it as its existing exit 2 `META_PLAN_UNREADABLE` with the message.
- D5 Target Keyword. The detail field stays. Its value is the page brief's `evidence.read.query` when the route has a page brief with a read, else `-`. Planning no longer reads the IA, so the IA keyword is no longer its source.
- D6 Schema sources. `schema-plan:v1` refuses unknown keys and feeds the injector, so links go in a second marked block in `schema-recommendations.md`: `<!-- schema-sources:v1 -->` then a fenced json `{ "routes": { "<route>": { "<entity @id as written in the template graph>": { "section": "<section id>" } | { "fact": "<business-relative file>[#key.path]" } } } }`. Every top-level graph entity of a route's bound template needs one entry. The fact form follows the wireframe precedent `facts/trust.yaml#disclosures`. Which section or fact an entity cites is the model's choice.
- D7 Planning check. New `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts`, run as `bun <script> --plan <page-plan.yaml> --wireframes <W> --business <B> --deliverables <dir>`. It reads `<dir>/meta-mapping.md` through `parseMetaMapping`, `<dir>/schema-recommendations.md` through `parseSchemaPlan` plus the sources block, the page plan and the wireframes through the shared reader. It reports every fault, one stdout line each, `<CODE> <route> <detail>`, and exits 1. A clean plan prints `SEO_PLAN_OK pages=<n>` and exits 0. Unreadable input (missing file, parse error, `WireframeError`) throws a typed error and exits 2. Codes:
  - `SEO_PLAN_PAGE_MISSING`: a page-plan route has no meta-mapping row.
  - `SEO_PLAN_TITLE_MISSING`, `SEO_PLAN_META_MISSING`, `SEO_PLAN_H1_MISSING`: a blank cell on a page-plan route.
  - `SEO_PLAN_SOURCE_MISSING`: a graph entity on a planned route has no sources entry.
  - `SEO_PLAN_SECTION_MISSING`: the cited section id is not in that route's own stem list.
  - `SEO_PLAN_FACT_MISSING`: the cited file is missing under the business folder, or its `#key.path` does not resolve to a non-blank value.
  - `SEO_PLAN_FAQPAGE`: a graph entity whose `@type` includes `FAQPage`, named on every route bound to that template.
  Routes are compared through `normalizeRouteKey`. The skill runs the check at P5 and repairs until it exits 0.
- D8 No FAQPage. Removed from `national-schema-recommendation.md` and `ecommerce-schema-recommendation.md` (FAQ rich results stopped 2026-05). D7 enforces it.
- D9 Content cluster map removed. Delete `planning/content-cluster-mapping.md`. Remove its P2-P5 rows, the `audit-merge.md` Step 4 and its output key, the SKILL.md route and catalog lines, the `national-brand-website.md` lines, the `content-cluster-validation.md` line 112 and its content-hub input. That input now comes from the IA page plan and navigation. Also remove the handoff-schema rows, the schema-spine `capture.ts` objective text and extra-file loop, and regenerate `context-loading-coverage.md`.
- D10 test-verify H1. `assertPlanCorrespondence` in `test-meta-content-coverage-cases.ts` and `verify/meta-content-coverage.md` compare the planned H1 with `h1_first_nonempty_text` and emit `META_PLAN_MISMATCH:<route>:h1`. The comparison is exact on the extractor's whitespace-normalized text. It is strict equality on a value carried literally from meta-mapping (L1 allows this). The doc gains a step, a FAIL code and a repairs row.
- D11 Recordings. New driver `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case <buffalo|national|ecommerce>`. It follows `capture-wireframes.ts` on `client-voice-spine/scripts/capture-shared.ts` and seeds:
  - the page plan the wireframes were built from: Buffalo `wireframes/buffalo/inputs/scope.yaml`, national and e-commerce `evidence/<case>/scope.yaml`
  - the recorded wireframes `wireframes/<case>/run/deliverables/architecture/wireframes/<case>/`
  - the business folder exactly as `replaySet` builds it (Buffalo with the recorded `gbp-profiles.yaml`)
  It runs route `planning-<scope>` and records `seo-planning/<case>/{handoff.json,session.json,meta.json,transcript-child.jsonl,output/{meta-mapping.md,schema-recommendations.md,log.md}}`.
- D12 Schema-spine inputs. Each family gets committed inputs under `family/plan/<scope>/`: `page-plan.yaml`, `wireframes/` (stem list, stem brief and sidecar per stem, no page briefs) and `business/` (`business/info.md`, holding today's inline local info text). The routes stay today's: local `/`, `/services/drain-cleaning/`, `/contact/`, `/thank-you/`; national `/`, `/platform/`, `/about/`, `/contact/`; e-commerce `/`, `/products/trail-pack/`, `/collections/packs/`, `/cart/`. `capture.ts` seeds these and passes the D1 inputs instead of `ia_path`. All four stages re-record: producer-local, producer-national, producer-ecommerce, then the worker on the new local plan.
- D13 Spine stage 7 "SEO planning". Added to `ia-spine.test.ts`, `stages.json` and the ia-spine README. It replays each case's recording against `replayOf(case).set`, which holds the stage 6 replayed wireframes, scope and business. A wireframe change that drops a cited section therefore fails stage 7.
- D14 Consumers.
  - `meta-content-coverage.test.ts`: its `metaMapping` helper gains the H1 column. Its four synthetic parser tests are rebuilt on hand input instead of patching the producer-local recording text, because the re-record replaces that text and the old anchors asserted model-written values.
  - `keyword-intent.test.ts`: the two skipped producer-ecommerce cases go, with `preLeafRecording` and `mapping`. Those cases are "Target Keyword equals the IA keyword" and "descriptions name their own keyword". The re-record would run them, but planning no longer reads the IA (brief What), and the description case matches model-written text (L1). Its fixture-only case stays.
  - `write-review-copy/subroutines/lanes/website.md`: it names the Hero H1 source. It is checked only, because wireframe-readers-move owns that line.
- D15 Grant. 7 paid cases of the 14 bound, with prior use 0 (no earlier count lines exist). The cases are ia-spine buffalo, national and ecommerce, then schema-spine producer-local, producer-national, producer-ecommerce and worker. Each case is one skill dispatch, well under 40 nested invocations. That leaves 7 cases for reruns. All targets are named fixtures. The implement seat writes each count line in its record file before the launch.

## Model-choice readings

- MC1 Titles, meta descriptions, H1 wording, the schema types chosen and which section or fact each entity cites are model choices. No test holds an expected value for them. Checks test function only: the row exists, the cell is not blank, the reference resolves, and no FAQPage appears. The FAQ rule is a provider standard, not a choice.
- MC2 What stays unproven: whether the cited section is the best host, and whether a title is good. The reviewing seat reads `seo-planning/<case>/output/*` and the schema-spine `recordings/producer-*/output/*`.

## Read first

- `.claude/skills/test-audit-technical-seo/SKILL.md`, `subroutines/phases/whole-skill-planning.md`, `subroutines/planning/*.md`, `kit/planning-meta-mapping-template.md`, `kit/schema-recommendations-template.md`, `subroutines/finalize/audit-merge.md`, `subroutines/validation/content-cluster-validation.md`
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (readWireframes, joinRoute), `_shared/libraries/schema-plan/index.js`, `_shared/libraries/meta-slice/{meta-mapping.js,meta-slice.md,index.js}`
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` (readFactsYaml, factsFileExists, isText)
- `.claude/skills/test-verify/scripts/{test-meta-content-coverage-cases.ts,meta-plan-summary.js}`, `test-verify/subroutines/verify/meta-content-coverage.md`, `test-verify/test/{meta-content-coverage.test.ts,meta-discovery-runner.test.ts}` (the runner seeds by text anchors that must stay)
- `.claude/hooks/tests/ia-spine.test.ts` (stage 6, `replayOf`, `WF_CASES`), `fixtures/ia-spine/{stages.json,README.md,scripts/capture-wireframes.ts}`, `fixtures/client-voice-spine/scripts/capture-shared.ts`
- `.claude/hooks/tests/schema-spine.test.ts`, `fixtures/schema-spine/{scripts/capture.ts,recordings/README.md,family/}`
- `.claude/hooks/tests/keyword-intent.test.ts`, `validate-handoff-schema.test.ts:4128-4137`
- `docs/reference-index.md`, `learnings/LESSONS.md` (2026-09-27 self-match: build grep literals so a test cannot match itself)

## Interfaces

```ts
// meta-mapping.js
type MetaMappingRecord = { route: string; title: string; description: string; h1: string; primary_keyword: string };
class MetaMappingError extends Error { code: 'META_MAPPING_H1_MISSING' }
parseMetaMapping(markdown: string): Map<string, MetaMappingRecord>

// check-seo-plan.ts CLI
// --plan <page-plan.yaml> --wireframes <W> --business <B> --deliverables <dir>
// exit 0 "SEO_PLAN_OK pages=<n>" | exit 1 one "<CODE> <route> <detail>" line per fault | exit 2 unreadable input
type SchemaSources = { routes: Record<string, Record<string, { section: string } | { fact: string }>> };
```

## Waves

### Wave 1

- U1 parser and test-verify H1. Owns `_shared/libraries/meta-slice/meta-mapping.js`, `meta-slice.md`, `test-verify/scripts/meta-plan-summary.js`, `test-verify/scripts/test-meta-content-coverage-cases.ts` (`assertPlanCorrespondence` H1 line only), `test-verify/subroutines/verify/meta-content-coverage.md`. No shared resource, no prerequisite. Criterion 3.
- U3 skill docs. Owns `test-audit-technical-seo/SKILL.md`, `subroutines/phases/whole-skill-planning.md`, the six `subroutines/planning/*-generation.md` and `*-recommendation.md` files, deletion of `planning/content-cluster-mapping.md`, `finalize/audit-merge.md`, `validation/content-cluster-validation.md`, `kit/planning-meta-mapping-template.md`, `kit/schema-recommendations-template.md`, and `.claude/workspaces/website/blueprints/national-brand-website.md`. No shared resource, no prerequisite. It states D1-D9 and names the D7 command. Criteria 1, 4.

### Wave 2

- U2 planning check. Owns `test-audit-technical-seo/scripts/check-seo-plan.ts`. Needs U1 (`h1`). Criteria 1, 2, 5.
- U4 recording inputs and drivers. Owns `fixtures/ia-spine/scripts/capture-seo-planning.ts`, `fixtures/schema-spine/scripts/capture.ts`, `fixtures/schema-spine/family/plan/**`, `fixtures/schema-spine/recordings/README.md`, `fixtures/ia-spine/README.md`, and `context-loading-coverage.md` (regenerated). Needs U3 (input names, the deleted subroutine). Every path is test-matched, so each commit carries `Test-Change:` trailers. Criteria 3a, 4.

### Wave 3

- U5 recordings. Owns `fixtures/ia-spine/seo-planning/**` and `fixtures/schema-spine/recordings/**`. Shared test resource: the trusted consumer `.temp/proof-34b/consumer` and the grant. Needs U1-U4 committed (the consumer is built from HEAD). The cases run one at a time: ia-spine buffalo, national, ecommerce, then schema-spine producer-local, producer-national, producer-ecommerce, worker. Trailers cite each case's run-check log. Criteria 1, 3a, 5, 6.

Run mode: waves 1 and 2 hold two units each, so workers apply. Wave 3 is A's serial capture.

## Docs affected

- `test-audit-technical-seo/SKILL.md`: planning inputs, routes, catalog rows without the content cluster map.
- `kit/planning-meta-mapping-template.md`: H1 column and field. `kit/schema-recommendations-template.md`: sources block.
- `_shared/libraries/meta-slice/meta-slice.md`: `h1` in the record and the D4 refusal.
- `test-verify/subroutines/verify/meta-content-coverage.md`: H1 step, FAIL code, repairs row.
- `.claude/workspaces/website/blueprints/national-brand-website.md`: content cluster map lines removed.
- `validation/content-cluster-validation.md`: hub input source.
- `fixtures/ia-spine/README.md` and `stages.json`: stage 7. `fixtures/schema-spine/recordings/README.md`: new inputs and capture order.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated.

## Observations per criterion

Size: replays take seconds. Each capture case takes minutes (a paid model session).

### Criterion 1 (Buffalo) and criterion 5 (national, e-commerce)

- Boundary: the `check-seo-plan.ts` CLI on the recorded output plus `parseMetaMapping` in the test process.
- Before: no recording, no check script. After: each case's recorded output passes the check, every page-plan route has non-blank title, meta and H1, and no FAQPage appears.
- Failure caught: a planning run that skips pages, cites a section the route's stem lacks or a missing fact, or emits FAQPage.
- Test: `ia-spine.test.ts` `[seo-c1] <case> recorded plan passes the planning check on the replayed wireframes`, for each of the 3 cases.
- Command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "seo-c"`.
- Rerun trigger: the recording is re-recorded when its model-facing inputs change. Those inputs are the planning subroutines, the kit templates, SKILL.md planning text, the page plan, the case's recorded wireframes and its business folder. Consumers that replay it: stage 7 of `ia-spine.test.ts` and, later, wireframe-readers-move's write-content prep stage.

### Criterion 2 (on each case, criterion 5)

- Boundary: the check CLI on a temp copy of the case's recorded output with one or more injected faults.
- Before: no script. After: exit 1, with each fault line naming its route.
- Test: `[seo-c2] <case> the planning check refuses a missing section, a missing fact and a missing H1, naming each page`, for each of the 3 cases.
- Command: as criterion 1.
- Rerun trigger: the check script or the recording changes.

### Criterion 3

- Boundary: `parseMetaMapping` in-process, and the cases script CLI.
- Before: no `h1` field and no H1 comparison. After: H1 per route, a missing-column refusal, and `META_PLAN_MISMATCH:<route>:h1` on the bad page.
- Tests:
  - `test-verify/test/meta-content-coverage.test.ts` `meta-mapping parser returns the H1 of each page and refuses a table with no H1 column`
  - cases script `plan h1 match` (known-good) and `plan h1 mismatch` (known-bad)
- Commands: `bun test --isolate ./.claude/skills/test-verify/test/meta-content-coverage.test.ts` and `bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`. Both are part of `test:meta-content-coverage`.
- Rerun trigger: `meta-mapping.js`, `extract-meta-slice.js` or the cases script changes.

### Criterion 3a

- Boundary: schema-spine replay of the three producer recordings and the worker.
- Before: the recordings were made with `ia_path` and have no H1 column. After:
  - each producer `handoff.json` carries the D1 inputs and no `ia_path`
  - each producer output passes `check-seo-plan.ts` on its family inputs, and its meta-mapping parses with a non-blank H1 per route
  - the existing stages 4-10 pass on the new local plan
- Test: `schema-spine.test.ts` `<stage> recorded plan was made from the page plan and wireframes and passes the planning check`.
- Command: `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts`. Consumers also rerun: `bun test --isolate ./.claude/skills/test-verify/test/meta-content-coverage.test.ts ./.claude/hooks/tests/keyword-intent.test.ts`.
- Rerun trigger: the README trigger (kit template, planning subroutine, `schema-graph-rendering.md`, `schema_facts` shape) plus the family plan inputs.

### Criterion 4

- Boundary: the file tree.
- After: no file under `.claude/` or `docs/` names the map. Excluded are `*.jsonl`, `recordings/` folders and `node_modules`, because they hold verbatim run evidence. The planning subroutine file is gone. No recorded planning output (ia-spine `seo-planning/<case>/output`, schema-spine `recordings/producer-*/output`) holds the map file.
- Test: `[seo-c4] planning writes no content cluster map and no live file names it`. The grep literal is built by join so the test cannot match itself.
- Command: as criterion 1.
- Rerun trigger: any edit to a live file.

### Criterion 6

- Boundary: stage 7 of the spine.
- After: `[seo-c1]`, `[seo-c2]` and `[seo-c4]` pass, and `stages.json` lists stage 7 "SEO planning" as real with provenance.
- Test: `[seo-c6] stages.json lists SEO planning as stage 7`, plus the stage table test.
- Command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`. That full run is the brief's spine command.
- Rerun trigger: any earlier stage re-record.

## Condition traces

Each case below is red now because the product it would break is absent. The current state is the violation: no check exists, no H1 is parsed and no H1 is compared. So no extra temporary edit was needed, and the red output is recorded under Red runs.

- T1 (criterion 1, "every page in the page plan"). D7 iterates the page plan's routes, not the mapping's rows. Case: delete one recorded row, and the check names that route `SEO_PLAN_PAGE_MISSING`. It sits inside `[seo-c2]`.
- T2 (criterion 1, section "present in the stem list"). The section must be in the route's own stem, not any stem. Case: cite a section id that exists in another stem of the same case but not in this route's stem (found by the test from the replayed set) → `SEO_PLAN_SECTION_MISSING` naming the route.
- T3 (criterion 1, fact "present in the records"). File presence alone is not enough. Case: an existing file with a missing `#key` → `SEO_PLAN_FACT_MISSING`.
- T4 (criterion 1, "every schema item"). Case: delete one sources entry → `SEO_PLAN_SOURCE_MISSING`.
- T5 (criterion 1, "no FAQPage"). Case: add a FAQPage entity with a valid source to one template → `SEO_PLAN_FAQPAGE`.
- T6 (criterion 2, "each naming the page"). Faults on two different routes in one run, and both routes appear in the output, so the check does not stop at the first fault.
- T7 (criterion 3, "per page"). Two rows with different H1s each map to their own route, and an escaped pipe stays literal. The missing column is refused (D4) so a blank H1 never reaches a comparison.
- T8 (criterion 3, "refuses a page whose H1 differs"). The bad page matches the plan on title and description and differs only in H1, so the H1 comparison alone produces the FAIL.
- Traced, no case: freshness and retry do not apply. The check is a single pure pass over files with no kept state.

## Restart boundaries

Each capture case is its own restart point, and its recording folder is replaced whole. A failed case reruns alone with `--case` / `--stage`, and each rerun counts against D15. The schema-spine worker needs the producer-local recording first. The ia-spine cases need stage 6 recordings, which are already committed.

## Grant count lines

No launch happens at plan.synthesis. Planned: 7 cases on readiness grants[0] (bound 14, prior use 0, unit "recorded capture case"). The implement seat writes one count line per case in its record file before each launch.

## Red runs

All runs are on the worktree at base 5de547004a plus the uncommitted tests, with logs under `implementation/`.

- R1 criteria 1, 2, 4, 5, 6 and traces T1-T6. `check plan-red-ia-spine-stage7: 1 implementation/check-plan-red-ia-spine-stage7-1794926896331-578874.log`. 1 pass (stage table), 8 fail.
  - `[seo-c1]` and `[seo-c2]` × 3 fail with ENOENT on `fixtures/ia-spine/seo-planning/<case>/handoff.json` and `output/meta-mapping.md` (no recording yet).
  - `[seo-c4]` lists the 9 live files that D9 edits: context-loading-coverage.md, schema-spine capture.ts, SKILL.md, audit-merge.md (both spellings), whole-skill-planning.md, content-cluster-mapping.md, content-cluster-validation.md and national-brand-website.md.
  - `[seo-c6]` fails with `buffalo: expected true, received false` (no meta.json).
  - The trace cases T1-T6 sit inside `[seo-c2]`. They are red only because the recording and the check are absent, so each refusal's own violation cannot be shown yet. Limitation for implement: once `check-seo-plan.ts` exists, A shows each T1-T6 case red under a deliberate break of its rule (implement-issue "one deliberate break") and records it in `implementation/report.md`.
- R2 criterion 3a. `check plan-red-schema-spine-3a: 1 implementation/check-plan-red-schema-spine-3a-1794926913849-580535.log`. 0 pass, 3 fail. Each producer `handoff.json` lacks `page_plan_path`, `wireframes_path` and `business_data_path` (the recordings were made with `ia_path`).
- R3 criterion 3, parser. `check plan-red-meta-parser-h1: 1 implementation/check-plan-red-meta-parser-h1-1794926914167-580609.log`. 8 pass, 1 fail: `expected "Home Heading", received undefined`. The four rebuilt synthetic tests pass.
- R4 criterion 3, test-verify. `check plan-red-verify-h1-cases: 1 implementation/check-plan-red-verify-h1-cases-1794926925234-580934.log`. `plan h1 mismatch: expected META_PLAN_MISMATCH:/about/:h1, got ` (empty). `plan h1 match` passes vacuously before D10.
- R5 D1 and D9 interface. `check plan-red-handoff-entries: 1 implementation/check-plan-red-handoff-entries-1794926925612-581068.log`: `whole-skill-planning: variant {"scope":"planning"} required should list page_plan_path`.
- R6 D14 consumer. `check plan-keyword-intent: 0 implementation/check-plan-keyword-intent-1794926925767-581156.log`. 16 pass after removing the two skipped cases.

## Test commit

The tests are committed on `seo-planning-narrow` before product code. `Test-Change:` trailers cover ia-spine.test.ts, stages.json, schema-spine.test.ts, meta-content-coverage.test.ts, keyword-intent.test.ts and validate-handoff-schema.test.ts. `test-meta-content-coverage-cases.ts` is outside the test-file path rule. Implement adds the U4 and U5 test-matched paths (family inputs, drivers, recordings, README, regenerated coverage doc) with their own trailers.

## Implementation notes (2026-11-17)

- IN1 refines D1: every planning subroutine and the whole-skill-planning variant declare `required` in the order `page_plan_path`, `wireframes_path`, `business_data_path`. That order is what `validate-handoff-schema.test.ts` expects.
- IN2 refines D7 and reuses existing readers:
  - Readers: `readPagePlan` (`arch-create-ia/scripts/ia-plan.ts`), `readWireframes`/`joinRoute`, `parseSchemaPlan`, `parseMetaMapping`, `readFactsYaml`/`factsFileExists`.
  - A fact `#key.path` is split on `.`, and a numeric segment indexes a list. Non-blank means a trimmed non-empty string, a number, a boolean, or a non-empty list or mapping. A fact path that leaves the business folder is `SEO_PLAN_FACT_MISSING`.
  - A reader's typed error, a missing deliverable file or an unparsable sources block exits 2 with the message on stderr.
- IN3 refines D7: the skill passes the handoff paths to the check the way `arch-create-wireframe` subroutines pass theirs to their scripts.
- IN4 refines D9: `context-loading-coverage.md` is regenerated with `.claude/hooks/tests/scan-context-loading.ts`, not hand-edited.
- IN5 refines D12: the schema-spine family wireframes use the strict `StemBrief` and `Sidecar` shapes in `_shared/libraries/wireframe/wireframe.ts`. Stem brief routes equal the page-plan route strings exactly. The local office is `office_type: sab`.
- IN6 refines D12: `family/plan/local/business/business/info.md` holds the exact info text `seedBase` writes today. The national and e-commerce folders hold the same keys for their own business (Spine Cloud Systems, Spine Outfitters), because planning no longer reads an IA that names the business.
