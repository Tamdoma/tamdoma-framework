# Leaf review, slot B: technical-seo-loop

Disagreements only. Tiers: `read` = I read or ran it on main today. `agent` = a Haiku reader quoted it earlier, not re-checked. Paths are under `.claude/` unless noted.

## seo-fix-finalize

### V1. brief.md, done-criterion 1: the assertion needs a target the kept text does not hit
- Fact: the same section keeps "Read the apply and verification logs" (`workspaces/website/blueprints/technical-seo-fix.md:120`, read). An assertion that the section holds no `logs` fails after the fix too.
- Change the proof sentence to: "Proof: an assertion beside the existing `consumption-finalize` checks in `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` that the section holds neither `run state` nor a `Record ... logs` instruction, failing on today's text and passing after. The read of the apply and verification logs stays."

### V2. design.md, Owned: two more lines say "record"
- Fact: `technical-seo-fix.md:46` ends "...receive the approved fixes and record the consumption outcome", and `:80` says "record consumption outcome for the operator" (read). After the fix the step records nothing.
- Change the Owned line to: "`technical-seo-fix.md` section `### consumption-finalize`, the intro sentence under `# Technical SEO Fix` and the Workflow diagram line, each reworded from "record" to "report"".

## seo-audit-paths

### V3. design.md, "Open for the plan": the preflight question has an answer
- Fact: I ran `bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-audit-technical-seo --mode blueprint --blueprint seo/technical-seo-audit --phase seo-spider-preflight --workspace seo --overlay <route setup, scope setup>`. Result: status MISSING, one missing field, `outputs.deliverable_dir`, next step `provide_output` (read, `.spec` status unchanged). The key is required per skill `output-type`, not per route (`hooks/validation/validate-handoff-schema.ts:1130-1140`, agent).
- Change the line to: "`seo-spider-preflight` reports the same missing `outputs.deliverable_dir` (setup draft, 2026-11-28). It gets the same bind line as crawl, the pack root."
- Change brief.md What from "Add two bind lines" to "Add three bind lines", and done-criterion 1 from "on `seo-spider-crawl` and on `seo-analysis`" to "on `seo-spider-preflight`, `seo-spider-crawl` and `seo-analysis`".

### V4. brief.md, done-criterion 1: the analysis value cannot be read from the blueprint text
- Fact: the brief binds analysis to "the folder `prepare-analysis-directory.ts` printed at crawl step C4". That is a runtime value, not a literal. The only literal in the blueprint has a `<site-slug>` placeholder (`workspaces/seo/blueprints/technical-seo-audit.md:73`, read).
- Fact: without active workspace state the phase route is not read. The charting drafts put `route` in the overlay (`forks/charting-proofs.md` P2).
- Change the criterion to: "A resolver draft for `test-audit-technical-seo` on each of the three phases (blueprint mode, `seo/technical-seo-audit`, the phase's route in the overlay) reports no missing `deliverable_dir` or `outputs.deliverable_dir`. The preflight and crawl value is parsed from the blueprint's bind line. The analysis value is `resolveAnalysisDirectory(<fixture slug>)` from `scripts/prepare-analysis-directory.ts`, created in the test's temporary root. Proof: a case in `.claude/hooks/tests/handoff-resolver.test.ts` that fails while the blueprint has no bind line and passes after."

## seo-schema-required

### V5. design.md, Exclusions against "one rule file": the type-to-group rule has no importable home
- Fact: the rule that maps a type to its required list is `propertyListKey`, unexported and typed on the extractor's `SchemaEntity` (`skills/test-audit-technical-seo/scripts/extract-schema-values.ts:261-269`, read). The yaml path is a private constant (`:8-13`). The file's only export is `extractSchemaValues` (`:570`).
- Consequence: with "`extract-schema-values.ts` ... not edited", the new script copies the mapping (`local_business` list to the `LocalBusiness` entry, `organization` list to `Organization`). The copy and the original then drift apart silently.
- Change the Exclusions line to: "the yaml is not edited; `extract-schema-values.ts` gains only `export` on the rule loader and on a type-list form of `propertyListKey`, with no behavior change (`test/schema-values.test.ts` stays green); the schema guide is not edited; the build gate's bound mode is unchanged."
- If A keeps the file untouched, state the accepted copy in the design instead.

### V6. design.md, "Open for the plan": the named route-to-file rule does not exist
- Fact: the INTEGRITY CHECK maps source files to routes in prose and then says "Sample rendered HTML for each affected route" (`skills/test-verify/subroutines/verify/remediation-coverage.md:58,62`, agent). It has no route-to-built-file rule.
- Fact: the code rule is `skills/_shared/libraries/file-route` (`fileRoute`, `readUrlPolicy`, `index.js:127`, read), which the conformance script already imports (`skills/dev-build-astro/scripts/verify-schema-conformance.js:10`, read).
- Change "reuse the route-to-file rule the INTEGRITY CHECK already uses" to "map routes to built files with `_shared/libraries/file-route`, as the conformance script does".

### V7. brief.md, done-criterion 3 and design.md Consumers: name the command and two more runners
- Fact: the self-test is `bun run test:schema-conformance` (`package.json:90`, read). Two tests also run the script: `hooks/tests/gate-route-binding-replay.test.ts:140` and `hooks/tests/schema-spine.test.ts` (read).
- Change the proof to: "Proof: `bun run test:schema-conformance`, `gate-route-binding-replay.test.ts` and `schema-spine.test.ts` pass unchanged."

### V8. brief.md, done-criterion 1: a malformed block is not covered
- Fact: `parseJsonLd` returns a `SCHEMA_JSONLD_PARSE` finding object on bad JSON instead of throwing (`verify-schema-conformance.js:134-143`, read). A script that only walks parsed objects would skip the block and exit zero.
- Add to the criterion: "A JSON-LD block on a named route that does not parse exits non-zero naming the route."

## pagespeed-cause

### V9. design.md, Owned: `integrations/pagespeed/shared.ts` is missing
- Fact: the opportunity type lives there: `LabOpportunity { id; savings_ms }` (`integrations/pagespeed/shared.ts:26-29`, read). The parser only checks that `opportunities` is an array (`:226`, read), so no parser change is needed, but the type must gain the optional field or `collect.ts` does not type-check.
- Change the first Owned item to: "`integrations/pagespeed/commands/collect.ts` (opportunity map), `integrations/pagespeed/shared.ts` (`LabOpportunity` optional URL field) and `integrations/tests/pagespeed.test.ts`".

### V10. brief.md, done-criterion 3: passes on today's code
- Fact: ingest already copies the slot whole: `{ slot: group, strategy_or_form: name, result: slot }` (`skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts:575`, read). A case feeding a ranked file with extra fields is green before any change.
- Change the criterion to: "3. Ingest carries the new slot fields into the pagespeed finding. Proof: a case in `test/ingest-spider-findings.test.ts`, a guard that is green before and after (ingest copies the slot whole); no red-first is claimed."

### V11. brief.md What and done-criterion 2: the unstable rule asks for data the leaf does not carry
- Fact: the triage rule says the finding "names the opportunities and URLs seen on its slow samples". Rank adds only LCP low and high. The kept slot is the median sample by LCP (`integrations/pagespeed/shared.ts:356-360`, agent). In #929 the fast samples "carried none" of the `unused-javascript` opportunity (INTAKE.md, #929 Observation item 2), so when the median is a fast sample the kept slot has no slow-side opportunity.
- Fact: triage may only use `findings.json` and ingest's Run Artifacts (`subroutines/validation/spider-findings-triage.md:55`, read). `pagespeed-samples.json` is not one: `RUN_ARTIFACT_FILES = ["pagespeed-ranked.json", "pagespeed.json", "schema-values.json"]` (`ingest-spider-findings.ts:29`, read).
- Consequence: as written, the rule cannot be followed on exactly the #929 shape.
- Change the rank bullet in What to: "`rank-pagespeed.ts` adds each lab slot's LCP low and high across samples from `pagespeed-samples.json`, each with its band, and the opportunities (with URLs) of the highest-LCP sample, as optional fields".
- Change done-criterion 2's case list to: "(a two-band spread whose slowest sample holds an opportunity the median sample lacks, a one-band spread, the old fixture unchanged)".

### V12. brief.md, triage bullet: the new band fields must not trigger the existing rows
- Fact: the three rows key on "`band` `poor` in pagespeed-ranked.json" with no metric path (`spider-findings-triage.md:151-153`, agent). If the low and high entries carry a key named `band`, a slot with a good median and a poor high sample matches the `error` row.
- Add to the triage bullet: "The three existing rows keep banding on the metric's own `band`. The low and high bands feed only the unstable rule." Add the same sentence to done-criterion 4's reading list.

## meta-row-change

### V13. brief.md, done-criterion 1: cannot pass as written, and it tests the wrong gate
- Fact: I ran `bun .claude/hooks/infrastructure/handoff-resolver.ts draft write-content --mode direct --workspace website --overlay <route apply-change, content_path only>`. Result: `outputs.deliverable_dir` MISSING, and `content_path` AMBIGUOUS because the path was not on disk (read). Both skills are `output-type: artifact` (`skills/write-content/SKILL.md:9`, `skills/test-audit-technical-seo/SKILL.md:10`, read). This also contradicts the "nothing missing" result recorded in `forks/charting-proofs.md` P4 and `readiness.yaml`.
- Fact: the second project's refusal was `[BLOCK][handoff-schema-invalid]`, which comes from `hooks/validation/validate-handoff-schema.ts:889-893` (agent), not from the resolver. P4's own limit says the draft "does not run schema admission".
- Change the criterion to: "1. A handoff for `test-audit-technical-seo` on route `apply-change` holding `meta_mapping_path` (a fixture file on disk), an objective and `outputs.deliverable_dir` set to the mapping's folder passes handoff validation with no `page_plan_path`, `wireframes_path`, `business_data_path` or `scope`, and its resolver draft reports nothing missing. Proof: one case in `.claude/hooks/tests/validate-handoff-schema.test.ts` and one in `.claude/hooks/tests/handoff-resolver.test.ts`."
- Correct the P4 result line in `readiness.yaml` to: "write-content apply-change with content_path only reports no missing input; outputs.deliverable_dir is still MISSING until supplied".

### V14. brief.md What and done-criterion 2: "regenerates the summary" has no deterministic output
- Fact: `skills/test-verify/scripts/meta-plan-summary.js` prints one JSON line `{plan, plan_violations, rendered}` (`:76-80`, read). It writes no table. The `## Summary` table is built by the model from that JSON (`subroutines/planning/meta-tag-generation.md:179`, agent), and the kit template has no Summary section (grep, read).
- Fact: the three recorded outputs have three column sets (read):
  - local: `| Page URL | Title Length | Description Length | Target Keyword |`
  - national: `| Route | Title present | Description chars | H1 present | Plan violations |`
  - ecommerce: `| Route | Title Chars | Description Chars | H1 | plan_violations |`
- Consequence: a script cannot regenerate a table whose shape it does not own, and a rewrite of the section breaks "every other byte of the file is unchanged".
- Change the summary clause in What to: "and, in the `## Summary` table row whose first cell is the route, the cell under a header naming the edited field: a number becomes the new length, the old H1 text becomes the new H1, any other cell stays. The script prints `meta-plan-summary.js` `plan_violations` for the changed rows to stdout for the log."
- Change done-criterion 2 from "regenerates the summary" to "updates that route's summary cells by the rule above, over the three recorded mappings (`hooks/tests/fixtures/schema-spine/recordings/producer-local`, `producer-national`, `hooks/tests/fixtures/ia-spine/seo-planning/ecommerce`)".
- The Taken record's words "regenerated through `meta-plan-summary.js`" rest on the same misreading. The pick itself (one script writes all three places) stands.

### V15. brief.md, done-criterion 2: the block's count cell has two recorded formats
- Fact: local writes `| 39 chars |`, national and ecommerce write `| 40 |` (same three recordings, read).
- Add to the criterion: "The count update replaces the number in the Notes cell and keeps the rest of the cell, shown on a `39 chars` fixture and a bare-number fixture."

### V16. design.md, binding pitfall on the plan check: one input is not enough to run it
- Fact: `scripts/check-seo-plan.ts` exits 2 unless `--plan`, `--wireframes`, `--business` and `--deliverables` are all given (`:207-210`, read), and it reads `schema-recommendations.md` from the deliverables folder (`:184`, agent).
- Consequence: "runs the plan check only when `page_plan_path` is supplied" fails with a usage error on a handoff that supplies only that path. No done-criterion covers the step, and brief.md What does not mention it.
- Add to brief.md What: "The wrapper declares optional `page_plan_path`, `wireframes_path` and `business_data_path`. When all three are supplied it runs `check-seo-plan.ts` after the edit. Otherwise the log states the plan check did not run."
- Add a done-criterion: "5. The wrapper carries that rule. Proof: the reviewing seat reads the wrapper."

### V17. design.md, Owned, and brief.md done-criterion 4: the catalog row is missing
- Fact: `hooks/scripts/scan-skill-shape.ts:23-25` (read): the `surjection` finding fires when the `## Subroutines` catalog "names ids that differ from the files under subroutines/". A new `subroutines/targeted/apply-change.md` without a catalog row fails `bun run skills:scan`.
- Change the first Owned item to: "`SKILL.md` routes map (one route line), `## Subroutines` catalog (one row) and `context_loading.targets.subroutines` (one entry)".
- Change done-criterion 4 to: "4. The new subroutine is listed in the skill's catalog and context-loading targets. Proof: `bun run skills:scan` and `bun run hooks:verify-libraries` pass."
