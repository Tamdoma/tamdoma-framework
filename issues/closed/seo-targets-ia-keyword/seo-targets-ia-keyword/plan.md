# Plan: seo-targets-ia-keyword

Slot A, plan.synthesis, 2026-11-24. Worktree `/home/ivan/.akrogon/worktrees/framework/seo-targets-ia-keyword`, base `8333709851` (contains market-region-pick: `6ab8f396e8`, `023feeae78`, `2bc9c18b88`). All paths below are repo-relative to the worktree.

## Read first

- `docs/reference-index.md` → IA spine line: `.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/fixtures/ia-spine/README.md` (stage 4 triggers `:105-112` and stamp exception `:83`, stage 5 `:119-144`, Buffalo input hand edits `:151`, stage 6 `:162-169`, stage 7 `:188-200`, stage 9 `:202-210`).
- `.claude/hooks/tests/fixtures/schema-spine/recordings/README.md` (producer layout and trigger `:35-37`). There is no `fixtures/schema-spine/README.md`.
- `.claude/hooks/tests/fixtures/keyword-intent/README.md` (trigger `:33`, command `:26`).
- `.claude/skills/arch-create-ia/kit/contracts.md` `### Keyword Cells` (`:232`), `.claude/skills/arch-create-ia/scripts/ia-plan.ts` `readStampedPlan` (`:133-141`), `stamp-page-plan.ts`, `ia-tree.ts` `parseIaRows`.
- `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts`, `SKILL.md:445-448`, `libraries/on-page-elements-guide.md`.
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (Target Keyword → `primary_keyword`, `:91`).
- `learnings/LESSONS.md`: no lesson names this mechanism. Two were read as context, not rules: 2026-09-30 missing deps poison checks (this worktree had no `node_modules`; `bun install --frozen-lockfile` ran before planning), and 2026-10-28 record once, replay bound to inputs.
- `/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md` lines 11, 16-18 (script decides only one-right-answer checks, recorded-output rule, live-run side by side).

Gaps: none of the configured resources is missing.

## Notes for review

- N1. The brief and the design agree on scope. The design's held disagreement (item 1's cited line ranges) is built by content, as the design's 2026-11-24 correction says. The H1 pointers (`### H1 (P4)`) and the custom-page outcome-page title tag and H1 lines stay.
- N2. The schema-spine family page plans cannot be stamped as they stand. `stamp-page-plan.ts` needs a `## Page Hierarchy` tree, and the family IA files `family/ia/{local,national,ecommerce}.md` hold a `## Site Tree` dash list plus a `## Page Inventory` table, which `parseIaRows` refuses (`ia-tree.ts:16`). D11 converts them. These files are hand inputs, not recordings.
- N3. Schema-spine stages 8-9 build the recorded worker pages and compare each built `@graph` with facts injected from the current `producer-local` plan (`schema-spine.test.ts:510-530`). A fresh `producer-local` whose template graph differs turns those replays red, and only a worker capture could fix them. The worker capture is not in the grant, so that case takes the operator-blocker stop, as the brief's stage 8/9 rule says.
- N4. Since 2026-11-17, about 25 `arch-create-ia` commits landed. Under a strict reading of the stage 4 trigger that also fires national. The design's locked exception keeps national stage 4 unrecorded, because these leaves changed local-route rules and script-stamped plan fields only. Market-region-pick changed national and e-commerce `phrases.yaml` by shape only (`region: null` → `market_regions: []`). The README exception names this reason, and the reviewing seat reads it.

## Decisions

- D1. The one check lives in `check-seo-plan.ts`. `check()` reads the plan with `readStampedPlan` instead of `readPagePlan` and passes each `StampedEntry` to `routeFaults`. When the route has a meta-mapping row and its plan `keyword` is not `-`, the check emits one fault code, `SEO_PLAN_KEYWORD`, for either of two causes, and both can print for one route:
  - `SEO_PLAN_KEYWORD <route> primary keyword "<pk>" is not the plan keyword "<kw>"` when the normalized word sequences differ.
  - `SEO_PLAN_KEYWORD <route> title tag "<title>" misses <w1, w2> of the plan keyword "<kw>"` when a keyword word is absent from the title tag's word set.
  - Normalization is one helper: lower case, every character that is not a letter, digit or whitespace becomes a space, then split on whitespace and drop empties. "Differs" compares the joined word sequences. "Misses a word" is set membership.
  - A route with no meta-mapping row keeps only `SEO_PLAN_PAGE_MISSING`. A `-` plan keyword skips both causes, whatever `primary_keyword` holds.
- D2. An unstamped plan fails loud through the existing `IaPlanError('PAGE_PLAN_UNSTAMPED', … run arch-create-ia/scripts/stamp-page-plan.ts)`. `check-seo-plan.ts` already catches `IaPlanError` and exits 2 with the message on stderr. No new error path is added.
- D3. `test-audit-technical-seo/SKILL.md:448` fault list gains `SEO_PLAN_KEYWORD` with the repair it implies: set Target Keyword to the plan keyword and put every keyword word in the title tag. The usage comment in `check-seo-plan.ts` names the keyword source.
- D4. `on-page-elements-guide.md` holds the only title tag rule. Under `### Mapping Guidelines` it replaces `**For Title Recommendations:**` (`:127-130`) with the rule from the seed decision:
  - item 0: its own line, segments are joined by ` - `, never `|`, `:`, `•` or brackets.
  - item 2: commercial pages follow `[IA keyword words in keyword order] - [City, ST] - [ending]`, with the local, national and ecommerce variants exactly as the seed decision states.
  - criterion 2 bullet 2: one sentence saying the place words of the IA keyword form the place segment, written `City, ST` once.
  - item 3: non-commercial pages are loose, `[page name or headline] - [Brand]`.
  - item 4: no length limit, keyword and place within the first 50 characters, truncation of the ending is acceptable.
  - The title tag uses the page plan `keyword` as its keyword source.
  - In the same file, `### Character Limits` (`:19-23`), the `Not truncated in SERPs` row (`:16`), the `Too long` and `Too short` rows (`:31-32`) and the report line `Too long: X` (`:178`) are deleted. The meta description section (`:48-52`, cap 160) is unchanged.
- D5. The H1 guidance in the same guide (`**For H1 Recommendations:**`, `:139-141`) is restated as item 5: loose, aimed at the audience, every IA keyword word with the same meaning in any order and word form, state code optional, no claim without a business record, examples are not templates. There is no script check. The `### H1 (P4)` pointers in the three subroutines stay as they are.
- D6. The three planning subroutines (`meta-tag-generation.md`, `national-meta-tag-generation.md`, `ecommerce-meta-tag-generation.md`) lose every title tag rule copy, found by content:
  - The `Title Guidelines` bullets and the concepts-and-entities sentence go: local `:144-150`, national `:146-153`, ecommerce `:146-153`.
  - The checklist lines that restate the formula go: national `:203` "Brand name appears in every title", ecommerce `:204` "Product/category keywords present in titles" and `:207`.
  - The local `:151` outcome-page title tag line, the `:176` outcome-page H1 line, the `### H1 (P4)` pointers and the "titles are unique" checklist lines stay. Uniqueness is a check already in the guide, not a formula copy.
  - Each subroutine keeps one pointer line to the guide rule plus only its slot values. Local: the ending is one site-wide short call to action, chosen once and reused, with the place as `City, ST`. National: no place, the ending is the brand. Ecommerce: the product name first, no price, no category name, ending is the store. Category and collection pages use the category keyword with the store ending.
  - The pipe mandates go (local `:149`, national `:151`, ecommerce `:151`). Example tables keep their numbers only where they are not a title tag target.
- D7. Meta-tag P1 in all three subroutines, local `:142` and national and ecommerce `:144`, becomes: "The **Target Keyword** is the page plan entry's `keyword` for the route (`page_plan_path`, stamped by `arch-create-ia/scripts/stamp-page-plan.ts`), `-` when the entry's keyword is `-`." `kit/planning-meta-mapping-template.md` Target Keyword rows (`:55`, `:68`) become `[page plan keyword, or -]` with source `page-plan.yaml keyword`. The rule copy `:75-80`, including the `|` separator at `:79`, is replaced by one pointer line to the guide.
- D8. Every other title tag rule copy, `|` title tag example and 60 or 50-60 character title tag target is removed. The description parts of each line stay.
  - `kit/meta-mapping-template.md`: the `>60` and `<30` summary rows (`:28-29`) go, and `Title Tag Guidelines Used` (`:71-77`) becomes one pointer line.
  - `subroutines/validation/spider-findings-triage.md:90-91`: the title length rows go. The missing, duplicate and placeholder rows stay.
  - `libraries/severity-classification.md:81`: "Title too long" goes.
  - `subroutines/phases/whole-skill-validation.md`: `:172` goes, `:211` keeps only the description range, and `:209` becomes a pointer to the guide rule.
  - `subroutines/phases/whole-skill-planning.md:80`: the stale "full title format tables" claim becomes a pointer to the guide rule.
  - `test-audit-deliverable/libraries/rules/testing.md:48-51`: the title part goes and the description guidance stays.
  - `_shared/libraries/r1-r7-execution-method.md:79`: "50–60 chars, keyworded" goes. It uses an en dash, so search by content.
  - The three website blueprints (`local-business-website.md:888-889`, `national-brand-website.md:858-859`, `ecommerce-website.md:884-885`): the "(50-60 characters…)" text goes from the SEO planning Generates line.
  - `arch-create-ia/libraries/product-page-guide.md:150-156`: becomes product name first, no price, no category, store ending, joined by ` - `.
  - `arch-create-ia/libraries/ecommerce-ia-guide.md:59`: becomes the category keyword joined to the store by ` - `.
  - `test-audit-live-site` holds no title length failure, so nothing changes there. The `<title>` in `test-audit-live-site/test/evidence-pages.test.ts:20,104` is a parse fixture for live HTML, not a planning example, and stays.
- D9. The test-verify title cap is removed at every site. `meta-plan-summary.js:7,23` loses `TITLE_CAP` and the `META_PLAN_TITLE_OVERCAP` push. `meta-content-coverage.md` loses the title length assertion (`:74`), the `META_TITLE_OVERCAP` FAIL line (`:90`) and its Repairs row (`:112`). `verify-spec-contracts.ts:142` drops the `'title cap', '60 characters'` requirement. `test-meta-content-coverage-cases.ts` drops the title check (`:160`) and the over-cap case (`:318-322`). `test-verify/test/meta-content-coverage.test.ts:162-173` drops the 69-character title expectation, with a `Test-Change` trailer. The description cap of 160 stays at every site.
- D10. Answer to `Open for the plan` (built-site page-title suffix): yes, it applies to a planned title tag.
  - Astro path: the planned Title Tag goes into `meta-lookup.json` (`dev-build-astro/subroutines/prep/shared-data-prepass.md:198-201`), then `data.meta.title` verbatim (`content-extraction.md:156`), then `BaseLayout title=` (`kit/pattern-page-template.astro:66`), then ``fullTitle = `${title} | ${siteTitle}` `` (`kit/pattern-layout-template.astro:49`). It also feeds og and twitter titles (`:90`, `:99`).
  - EmDash path: `getSeoMeta` joins `seo.title` (= planned title, `dev-build-emdash/scripts/lib/offer-content.ts:205`) and `siteTitle` with its default `" | "` (`node_modules/emdash/dist/seo/index.mjs:48,57`). `scripts/lib/route-families.ts:226` hard-codes `pageTitle + ' | ' + siteName`, and `build-seed.ts:591` seeds `titleSeparator: " | "`.
  - Result: a built page repeats the brand after a ` | `. A local commercial page with no brand tail gains one, and `test-verify/subroutines/verify/meta-content-coverage.md:79` expects the rendered `<title>` to equal the planned one.
  - It is not this leaf's surface. The implementation report records it as a finding for a later chart, with these paths.
- D11. Schema-spine family stamping:
  - Each `family/ia/<scope>.md` replaces `## Site Tree` and `## Page Inventory` with a `## Page Hierarchy` tree (fenced, `├──`/`└──`, five columns). It keeps every route, name, TYPE and pageType, and copies the keyword cells from the old `## Site Tree`.
  - Two non-indexed rows take `-` like the ia-spine legal rows and the e-commerce cart row: local `/thank-you/` (was `"noindex confirmation page"`) and the e-commerce `/cart/` (already `-`). A cell that reads as a noindex label is not an IA keyword.
  - Then `bun .claude/skills/arch-create-ia/scripts/stamp-page-plan.ts --ia family/ia/<scope>.md --plan family/plan/<scope>/page-plan.yaml --phrases <any existing phrases.yaml>` stamps each plan. `--phrases` is required by the CLI and unused by `stampPlan`. Pass `.claude/hooks/tests/fixtures/ia-spine/phrases/<case>/run/phrases.yaml`.
  - `keyword-intent.test.ts:155` reads `'Page Hierarchy'` instead of `'Site Tree'`. `composition-spine` and `declared-surfaces` use their own `family/ia/architecture.md`, so they are unaffected.
  - The schema-spine recordings README gains one line saying the family plans are stamped from `../family/ia/<scope>.md`.
  - These are $0 script runs over hand inputs, recorded with their commands in the report.
- D12. Tests that pin re-recorded output follow the fresh recording by its rule, never by a value copied from it:
  - `[ia-c2]` (`ia-spine.test.ts:3235`): the `/` cell equals `market_regions[0].phrase` when `market_regions[0].covers_all`, else `homepage.term`, read from `phrases/buffalo/run/phrases.yaml`. That is the Keyword Cells `/` rule.
  - `page-identity.test.ts:153`: the Buffalo `/` keyword follows the same rule. The `tree_parent` and other literals there are re-derived from the fresh tree only if the fresh plan changes them.
  - `test-audit-live-site/test/plan-audit.test.ts` (`:178`, `:363`, `:367`, `:383-384`, `:392`, `:711`, `:714`): the `/` term follows the `/` rule above. Each service-city keyword follows main keyword plus city from `main_keywords`. `service_rows` is counted from the plan the test reads. `'no phrase planned'` rows follow the plan's `-` routes.
  - `keyword-intent.test.ts:216`: the read-query assertion on the e-commerce subroutine becomes an assertion that the subroutine names the page plan `keyword` as the Target Keyword source.
  - Any ia-spine test pinned to a cockroach or other route that the fresh Buffalo IA drops follows the fresh routes, picked by the same selector logic the test already uses.
- D13. The re-record set follows each README trigger. The expected set, with the reason each fires:
  - ia-spine stage 4 `buffalo`, because these leaves changed `arch-create-ia` and the Buffalo phrases. The audit cases `accept` and `refuse` need Buffalo first.
  - stage 4 `titles`, because of the arch-create-ia changes and `ia-hand/titles/phrases.yaml`.
  - `keyword-intent`, because of the e-commerce stage 4 trigger.
  - stage 4 `ecommerce`, because D8 changes `product-page-guide.md` and `ecommerce-ia-guide.md`.
  - stage 6 `buffalo` and `ecommerce`, because their stage 4 IA changes. Each is skipped only if its fresh stage 4 plan and stage 5 evidence turn out byte-identical to the current ones.
  - stage 7 `buffalo`, `national` and `ecommerce`, because the planning subroutines and kit change.
  - schema-spine `producer-local`, `producer-national` and `producer-ecommerce`, because a planning subroutine, the kit and the family plan inputs change.
  - Left valid: national stage 4 (README exception, N4), national stage 6 (inputs unchanged), stages 1-3, national evidence, Buffalo and e-commerce stage 5 paid parsing while `parse-list.yaml` is unchanged, and the schema-spine `worker` while its replays stay green (N3).
- D14. The README exception sentence goes under ia-spine stage 4, beside the stamp exception at `:83`. It names national stage 4 as left unrecorded for local-route rule changes and script-stamped plan fields, cites market-region-pick's shape-only national phrases change, and names nothing else. If any other stage 4 case is left unrecorded, the sentence names it and why.
- D15. Run order and parallelism. Paid captures under the grant run through `akrogon run-check`, side by side where their inputs are independent. Each ia-spine driver uses its own `mkdtemp` consumer and archives committed HEAD, so every input is committed and the worktree is clean before each batch starts.
  - Batch S4a: `buffalo`, `titles`, `keyword-intent`, `ecommerce`, side by side.
  - Batch S4b: `--audit accept` and `--audit refuse`, side by side, after S4a is committed.
  - Stage 6: `buffalo` and `ecommerce`, side by side.
  - Stage 7: three cases, side by side.
  - Schema-spine producers: one after another. The driver holds `consumer.flock` on the shared `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, which is the named shared resource, and empties it at run end.
- D16. Operator-blocker stops, each with `akrogon phase seo-targets-ia-keyword failed --reason "<blocker>; see implementation/report.md" --slot <seat>` after the report records name, attempted operation, identity (operator's local Claude Code login), error, owner (operator) and next action:
  - a fresh Buffalo or e-commerce `parse-list.yaml` that differs from the committed one. Name the changed entries and make no DataForSEO call.
  - an ia-spine stage 8 or 9 replay, or a schema-spine stage 8-9 replay (N3), that only a capture not named in the grant could fix.
  - `cut-scope.ts` failing because the fresh e-commerce plan no longer holds the kept read `united-states--sencha-green-tea` (`cut-scope.ts:21-24`). Changing the kept read changes stage 5 inputs and needs a paid parse.

## Interfaces

- `check-seo-plan.ts --plan <stamped page-plan.yaml> --wireframes <W> --business <B> --deliverables <dir>`: unchanged flags. Exit 0 prints `SEO_PLAN_OK pages=<n>`. Exit 1 prints fault lines, now including `SEO_PLAN_KEYWORD`. Exit 2 on an unstamped plan, with stderr naming `arch-create-ia/scripts/stamp-page-plan.ts`.
- `readStampedPlan(file): StampedEntry[]` (existing, `ia-plan.ts:133`).
- Consumers of `primary_keyword`: write-content `extract-unit-specs.md` reads it from the meta-mapping. It is now held equal to the plan keyword, so there is no writer change.

## Criteria, observations and proofs

### Criterion 1: the one keyword check

- Boundary: the `check-seo-plan.ts` CLI on a synthetic set. That is a stamped 4-route plan, a meta-mapping with a Quick Reference table and per-route `Target Keyword` rows, an empty schema plan and sources block, an empty wireframes dir and an empty business dir. Nothing in it depends on a recording this leaf re-records.
- Before: the current check prints `SEO_PLAN_OK pages=4` on the set and accepts an unstamped plan. After: exit 1 with `SEO_PLAN_KEYWORD` lines for the wrong-place and read-query rows only, and exit 2 naming `stamp-page-plan.ts` on the unstamped plan.
- Product failure it catches: a title tag naming a sibling's place (#707), and a Target Keyword taken from the read query.
- Test: `[seo-c8]` in `.claude/hooks/tests/ia-spine.test.ts` (stage 7 describe), committed before any product code as `30ef51efab` with a `Test-Change` trailer. Command: `akrogon run-check --name seo-c8 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'seo-c8'`. Size: seconds. Rerun trigger: any change to `check-seo-plan.ts`, `ia-plan.ts` `readStampedPlan`, or `meta-mapping.js`.
- Red at planning against the current check: `check seo-c8-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-targets-ia-keyword/seo-targets-ia-keyword/implementation/check-seo-c8-red-1795553679502-2434569.log`. Output: `expect(result.status).toBe(1)`, `error: SEO_PLAN_OK pages=4`, `Expected: 1 Received: 0`.
- A temporary implementation of D1/D2 (discarded before the test commit) passed `[seo-c8]`: `check seo-c8-temp-green: 1 …/implementation/check-seo-c8-temp-green-1795553697472-2498694.log`. That run's other reds are `[seo-c1]` and `[seo-c7]` for buffalo and national, which fault on the current recordings. This is the stage 7 staleness that criteria 4-5 remove.

Conditions checked (each decision traced from the plan entry and meta row through `routeFaults` to the fault line, in the same `check-seo-plan.ts` invocation as the case). Each was shown red by a temporary edit of the temporary implementation, discarded before the test commit:

| Condition | Decision | Case in `[seo-c8]` | Violation edit | Red output |
|---|---|---|---|---|
| reads the stamped plan, fails loud on an unstamped one naming the stamp | D1, D2 | unstamped plan → exit 2, stderr has `stamp-page-plan.ts` | `readPagePlan(...)` with missing keyword defaulting to `-` | `error: SEO_PLAN_OK pages=4`, Expected 2, Received 0. `check seo-c8-break-unstamped-accepted: 1 …/check-seo-c8-break-unstamped-accepted-1795553712211-2500675.log` |
| faults `primary_keyword` ≠ plan keyword | D1 | `/bed-bugs/clarence-ny` pk `bed bug exterminator near me`, title has every word | primary comparison forced equal | `read-query primary_keyword faults`, Expected true, Received false. `…/check-seo-c8-break-no-primary-compare-1795553712835-2501681.log` |
| faults a title tag missing a keyword word (wrong place) | D1 | `/bed-bugs/amherst-ny` title names Lockport | title containment forced to pass | `wrong-place title tag faults`, Expected true, Received false. `…/check-seo-c8-break-no-title-words-1795553713308-2502245.log` |
| ignores case | D1 | `/bed-bugs/lockport-ny` `BED-BUG …`, pk `Bed Bug Exterminator, Lockport` passes | `toLowerCase` removed | `case and punctuation are ignored`, Expected false, Received true. `…/check-seo-c8-break-case-sensitive-1795553713632-2502924.log` |
| ignores punctuation | D1 | same Lockport row (`-` inside `BED-BUG`, comma in `Lockport,` and in pk) | punctuation replacement disabled | same message. `…/check-seo-c8-break-punctuation-kept-1795553713984-2503429.log` |
| skips `-` plan keyword | D1 | `/privacy` plan `-`, pk `privacy policy` (would fault if compared) | `-` skip removed | `a - plan keyword is skipped`, Expected false, Received true. `…/check-seo-c8-break-no-dash-skip-1795553714289-2503949.log` |

Nothing between calls can break these conditions: the check is one pure pass per invocation, with no kept state, retries or loops across runs. The plan and meta are read once in `check()`.

### Criterion 2: items 0-5 (reviewing seat reads)

- Observation: the B seat reads D4-D9 sites at the final commit, plus a grep sweep the implementer records in the report. Use `rg -n "50-60|50–60|60 char|TITLE_CAP|OVERCAP|Character Limits" .claude --glob '!**/fixtures/**/output/**' --glob '!**/recordings/**' --glob '!*.jsonl' --glob '!**/node_modules/**'`, and `rg -n "title" -i` with `\|` on the D6-D8 files. Every remaining hit is listed with why it is a description cap, a crawler column (`crawl_overview.csv`), a parse fixture, or a built-site or satellite surface outside this leaf.
- Function checks that run on these sites: `akrogon run-check --name meta-coverage -- bun run test:meta-content-coverage` and `akrogon run-check --name spec-contracts -- bun run test:verify-spec-contracts` stay green after D9. They are existing commands. Size: seconds. Rerun trigger: any edit under `test-verify/`. A deliberate break (leave `META_TITLE_OVERCAP` in the spec Repairs table while the FAIL line is gone) must turn `test:verify-spec-contracts` red if the implementer keeps that pairing check. Otherwise the reviewer reads the spec.
- Fault list: `test-audit-technical-seo/SKILL.md` names `SEO_PLAN_KEYWORD` (D3), read by the reviewer.
- H1: D5, read by the reviewer. No script check, per item 5.
- Model-choice reading: title tag order, separator, `City, ST`, ending and place-twice, and all H1 quality, are the model's choice. No case holds an expected value for them. The reviewing seat reads them on the stage 7 and schema-spine recordings this leaf makes anyway. What stays unproven: whether every fresh title tag follows the format. Only word containment is script-checked.

### Criterion 3: P1 Target Keyword (reviewing seat reads)

- Observation: D7 text in the three subroutines and the planning template, read by the reviewer. Mechanical consequence, observed on the fresh stage 7 and schema-spine recordings: `[seo-c1]` (all three cases) and the schema-spine producer test (`schema-spine.test.ts:355-370`) run `check-seo-plan.ts` and pass only when Target Keyword equals the plan keyword.

### Criterion 4: stage 4 re-records

- Runs (grant `grants[0]`, operations `capture-ia.ts --case buffalo|titles|ecommerce`, `--audit accept|refuse`, `--keyword-intent`): `akrogon run-check --name ia-rec-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts --case <case>`, likewise `--audit <a>` and `--keyword-intent`, in D15 batches.
  - Model-facing inputs: the arch-create-ia skill tree, `phrases/<case>/run/phrases.yaml`, the reads, the business folder or `ia-hand/titles/`, and `test-audit-deliverable` for the audits.
  - Recording: `ia/<case>/`, `audit/<a>/`, `fixtures/keyword-intent/`, each with `meta.json`.
  - Consumers that replay it: the ia-spine stage 4 tests (including `check-page-plan.ts` at `ia-spine.test.ts:2714`), `keyword-intent.test.ts`, `page-identity.test.ts`, and the live-site plan-audit tests.
- After each IA capture, rerun the stamp on the fresh plan (`stamp-page-plan.ts --ia ia/<case>/run/ia.md --plan ia/<case>/run/page-plan.yaml --phrases phrases/<case>/run/phrases.yaml`). That is the existing README `:83` step.
- Before → after: the Buffalo IA holds 17 "near me" cells and `/` = `pest control`. After, it holds no "near me" and `/` = `pest control western new york` (the `market_regions[0]` with `covers_all: true`). The reviewing seat reads the fresh `ia/buffalo/run/ia.md` and `page-plan.yaml` against Keyword Cells. `[omk-c1]` and the D12 `[ia-c2]` rule check the mechanical part.
- Proof commands: `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`, `akrogon run-check --name keyword-intent -- bun test ./.claude/hooks/tests/keyword-intent.test.ts`, `akrogon run-check --name page-identity -- bun test ./.claude/hooks/tests/page-identity.test.ts`. Size: minutes. Rerun trigger: any recording or stamp change.
- Product failure caught: a stale IA recording whose cells contradict the market-region and main-keyword rules.
- README exception: D14, read by the reviewer.
- Sizes from recorded `meta.json`: buffalo $1.82 / 239 s, titles $0.87 / 113 s, ecommerce $1.44 / 205 s, keyword-intent $1.41 / 223 s, accept $0.47 / 51 s, refuse $0.55 / 75 s.
- Budget: the capture drivers take no budget parameter. The launcher's session timeout is 30 minutes (`.claude/workflow/scripts/lib/session-trace.ts:14`), so nothing extra is passed. The first run-check wall time is unbounded beyond that. Reason: no budget parameter exists, and the longest recorded green is 239 s.

### Criterion 5: stage 5-7 and schema-spine re-records

- Stage 5, $0, Buffalo and then e-commerce:
  - `bun .claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts --case buffalo` (and `--case ecommerce`). Copy the Buffalo evidence scope to `wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml` and reapply the README `:151` hand edits: the `/locations/buffalo-ny` locks, and `scope-first` without the cockroach routes, or the fresh equivalent route the README names. `page-identity.test.ts:166-180` pins those edits.
  - Rebuild `digests.yaml`, `reads.yaml` and `counts.yaml` with the README `:133-140` script steps, skipping the paid content-parsing step. Update `thin_min_usable_page1.source` in `arch-create-wireframe/data/wireframe-defaults.json:18-20` when the Buffalo `reads.yaml` changes.
  - Rebuild `parse-list.yaml` and `git diff` it. A difference triggers the D16 stop.
- Stage 6, grant ops `capture-wireframes.ts --case buffalo|ecommerce`: `akrogon run-check --name wf-rec-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --case <case> --evidence-root <scratch>/wf-<case>`.
  - Model-facing inputs: wireframe skill and batch prose, the case's stage 4 plan, stage 5 evidence, and the Buffalo inputs.
  - Recording: `wireframes/<case>/` with `meta.json`.
  - Consumers: ia-spine stage 6 replays, stage 7 replays, and stage 9.
  - Sizes: buffalo $10.28 / 1601 s, ecommerce $2.39 / 336 s. A Buffalo run longer than the 30-minute session timeout is a budget stop.
- Stage 7, grant ops `capture-seo-planning.ts --case buffalo|national|ecommerce`: `akrogon run-check --name seo-rec-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case <case> --evidence-root <scratch>/seo-<case>`.
  - Model-facing inputs: the planning subroutines, kit and SKILL.md, the case page plan or scope, the case wireframes, the business folder and `office-coordinates.yaml`.
  - Recording: `seo-planning/<case>/` with `meta.json`.
  - Consumers: `[seo-c1]`, `[seo-c2]`, `[seo-c7]`, and the office-coordinates stage 7 test.
  - Sizes: buffalo $2.70 / 459 s (`seo-rec-buffalo` history 461.7 s in `issues/timings.jsonl`), national $1.80 / 251 s, ecommerce $1.64 / 245 s.
- Schema-spine, grant ops `capture.ts --stage producer-local|producer-national|producer-ecommerce`: D11 first, then `akrogon run-check --name schema-rec-<scope> -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-<scope>`, one after another.
  - Model-facing inputs: the planning subroutines, kit, `schema-graph-rendering.md`, and `family/plan/<scope>/`.
  - Consumers: schema-spine stages 1-9 tests.
  - Size: about 235-283 s each (Skill `duration_ms` in each `captures/posttool-*.json:25`). meta.json has no cost field, so the report gives the session cost from the run's output, or `unknown`, plus the run-check wall time.
- Proof commands at the final commit, all existing:
  - `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`. This covers `[seo-c1]`, `[seo-c2]`, `[seo-c7]` and `[seo-c8]` under the item 6 check, the stage 4-6 and 9 replays, and check-page-plan.
  - `akrogon run-check --name schema-spine -- bun test ./.claude/hooks/tests/schema-spine.test.ts`. Its producer test runs `check-seo-plan.ts` on the stamped family plans.
  - `akrogon run-check --name live-site -- bun test ./.claude/skills/test-audit-live-site/test/plan-audit.test.ts ./.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts`
  - `akrogon run-check --name page-identity -- bun test ./.claude/hooks/tests/page-identity.test.ts`
  - `akrogon run-check --name keyword-intent -- bun test ./.claude/hooks/tests/keyword-intent.test.ts`
  - Size: minutes. Rerun trigger: any recording, stamp, scope or check change.
- Before → after: today `[seo-c1]` buffalo and national fail under the item 6 check (see the temporary green log), and the schema-spine producer test exits 2 on unstamped plans. After, all pass on fresh recordings.
- Product failure caught: recordings and replays that hold the read-query keyword, the old title rules, or "near me" cells.
- Nothing is hand-patched. Every recording diff is the driver's output. The reviewing seat compares recording directories with the drivers' file lists.
- Restart boundaries: each capture is one boundary. A failed or stopped capture reruns only that case, under the grant's red-launch rule (no second paid launch of a red operation until a free reproduction of the cause passes after repair). The D15 batches are the outer boundaries, and stage 5 is a free boundary between stage 4 and stage 6.

### Criterion 6: report (reviewing seat reads)

- `implementation/report.md` lists every re-recorded case with its `meta.json` cost (`total_cost_usd`) and wall time (`wall_ms`), or for schema-spine the run's cost and the run-check duration with the reason meta.json lacks them. It lists every case left valid with the reason from D13. It includes the D10 finding, the grant reference `grants[0]` beside every paid launch, and the stage 5 `parse-list.yaml` comparison result.

## Units and waves

Shared test resource: the operator's local Claude Code login (grant `grants[0]`) for every paid capture. So no two capture units share a wave, and side-by-side runs happen inside one unit (D15).

### Wave 1

- U1, check and fault list.
  - Owns: `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` and `.claude/skills/test-audit-technical-seo/SKILL.md` (`:448` only).
  - Criterion 1. Prerequisites: none (test `[seo-c8]` already committed).
  - Proof: `seo-c8`.
- U2, planning rule text.
  - Owns: `test-audit-technical-seo/libraries/on-page-elements-guide.md`, the three `subroutines/planning/*meta-tag-generation.md`, `kit/planning-meta-mapping-template.md`, `kit/meta-mapping-template.md`, `libraries/severity-classification.md`, `subroutines/validation/spider-findings-triage.md`, `subroutines/phases/whole-skill-validation.md` and `whole-skill-planning.md` (all under `test-audit-technical-seo/`); `test-audit-deliverable/libraries/rules/testing.md`; `_shared/libraries/r1-r7-execution-method.md`; the three `workspaces/website/blueprints/*-website.md` Generates lines; `arch-create-ia/libraries/product-page-guide.md` and `ecommerce-ia-guide.md`.
  - Criteria 2 and 3 (D4-D8). Prerequisites: none.
  - It does not touch `keyword-intent.test.ts`. Its `:216` assertion goes red with D7 and is fixed in U4, in the next wave.
- U3, test-verify title cap.
  - Owns: `test-verify/scripts/meta-plan-summary.js`, `test-verify/subroutines/verify/meta-content-coverage.md`, `test-verify/scripts/verify-spec-contracts.ts`, `test-verify/scripts/test-meta-content-coverage-cases.ts` and `test-verify/test/meta-content-coverage.test.ts`.
  - Criterion 2 (D9). Prerequisites: none.
  - Proof: `meta-coverage` and `spec-contracts`.

### Wave 2

- U4, keyword-intent follow and schema-spine family stamping.
  - Owns: `.claude/hooks/tests/keyword-intent.test.ts`, `fixtures/schema-spine/family/ia/{local,national,ecommerce}.md`, `fixtures/schema-spine/family/plan/*/page-plan.yaml` and `fixtures/schema-spine/recordings/README.md`.
  - D11, plus the D12 `:216` line. Prerequisites: U2, whose D7 wording the `:216` assertion follows.
  - Proof: `keyword-intent` (its recorded-run tests still read the old recording until U5) and `bun .claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` on each family plan. That last run exits 1 with `SEO_PLAN_KEYWORD` until U6 re-records, which shows the stamp landed.

### Wave 3

- U5, stage 4 re-records.
  - Owns: `fixtures/ia-spine/ia/{buffalo,titles,ecommerce}/`, `fixtures/ia-spine/audit/{accept,refuse}/`, `fixtures/keyword-intent/` recordings, `fixtures/ia-spine/README.md` (stage 4 exception) and the D12 test follows (`ia-spine.test.ts` `[ia-c2]` and route-pinned tests, `page-identity.test.ts`, `test-audit-live-site/test/plan-audit.test.ts`, and the `keyword-intent.test.ts` recorded-run tests).
  - Criterion 4. Prerequisites: U1, U2 and U4 committed (the drivers archive HEAD, and U4 also owns `keyword-intent.test.ts`).
  - Paid. Uses the account.

### Wave 4

- U6, schema-spine producers.
  - Owns: `fixtures/schema-spine/recordings/producer-{local,national,ecommerce}/`.
  - Criterion 5 schema part. Prerequisites: U2 and U4.
  - Paid. Uses the account.
- U7, stage 5 $0 rebuild.
  - Owns: `fixtures/ia-spine/evidence/{buffalo,ecommerce}/` scope and $0 files, `fixtures/ia-spine/wireframes/buffalo/inputs/{scope,scope-first}.yaml` and `arch-create-wireframe/data/wireframe-defaults.json` (`thin_min_usable_page1.source`).
  - Criterion 5 stage 5 part. Prerequisite: U5.
  - No paid call. A changed `parse-list.yaml` triggers the D16 stop.

U6 and U7 own disjoint paths, and only U6 uses the account.

### Wave 5

- U8, stage 6.
  - Owns: `fixtures/ia-spine/wireframes/{buffalo,ecommerce}/` recordings (not `inputs/`).
  - Prerequisite: U7. Paid.

### Wave 6

- U9, stage 7.
  - Owns: `fixtures/ia-spine/seo-planning/{buffalo,national,ecommerce}/`.
  - Prerequisites: U8 (Buffalo and e-commerce wireframes) and U2. Paid.

### Wave 7

- U10, final proof and report.
  - Owns: `implementation/report.md` and any remaining D12 follow surfaced by the final suites.
  - Runs every criterion 5 proof command at the final commit, plus the configured `cheap` check, then writes criterion 6.
  - Prerequisite: U9.

The run is not serial-solo. Wave 1 holds three units, and wave 4 holds two.

## Docs affected

- `test-audit-technical-seo/libraries/on-page-elements-guide.md`: the one title tag rule, separator, place segment, H1 guidance, and title length removed (agent doc).
- The three planning subroutines and two kit templates: rule copies replaced by a pointer, slot values, and the P1 keyword source (agent docs).
- `test-audit-technical-seo/SKILL.md`: `SEO_PLAN_KEYWORD` in the gate fault list (agent doc).
- `test-verify/subroutines/verify/meta-content-coverage.md`: no title cap (agent doc).
- The D8 sites: validation, triage, severity and phase docs, the deliverable rules, r1-r7, three blueprints, and two arch-create-ia guides (agent docs).
- `fixtures/ia-spine/README.md` stage 4 exception, and `fixtures/schema-spine/recordings/README.md` family stamp line (human docs).

## Implementation notes

### 2026-11-24 (implement, A)

- Model-choice reading (seed decision items 2, 3 and 5, criterion 2): title tag order, separator use, `City, ST` form, the ending, place-twice and every H1 property are the writing model's choice, read by the reviewing seat on the fresh stage 7 and schema-spine recordings. Only item 6's word containment and keyword equality are script-checked (`SEO_PLAN_KEYWORD`), because their source is the stamped plan keyword, a literal contract. No case or check holds an expected title tag or H1 text.
- Refines D7: the subroutines name `page_plan_path` as the keyword source because the P1 step already reads it (`whole-skill-planning.md:60-68`). No new handoff input.
- Refines D8/D9 (missed site): `integrations/tests/seo-spider-subroutines.test.ts` "page-title lengths match the guide Title Tags Character Limits bounds" compares the guide's title Character Limits with the triage length rows. Both are removed by criterion 2, so A deleted the case (`4aeece61ce`, Test-Change trailer citing criterion 2 bullet 3).
- Refines the unit split: workers edit no test. So every test, fixture or recording edit is A's, each a cited expectation correction or a driver-made recording in its own commit with `Test-Change` trailers. Workers own product code and text only.
  - D9's test side landed before wave 1: `b4b54ebffa` and `a77fff65eb`. The corrected expectation was red before U3: `check tv-red-before-u3: 1 …/implementation/check-tv-red-before-u3-1795554272306-2875957.log`.
  - U4 (family IA conversion, stamping, `keyword-intent.test.ts`) holds only test and fixture paths, so A does it.
  - The capture units U5-U9 write recordings under `fixtures/` through the drivers, and A runs them, because each needs the D12 test follows and the stop judgments in D16.

### 2026-11-25 (check.fix, F1)

- Refines D4 and D5 (the one title tag rule, the local slot values) under design.md "Correction 2026-11-25" to seed item 2 (O1): a region keyword's region words form the place segment, written once. A city or area keyword keeps `City, ST`. The guide's local commercial line and place-segment sentence, plus the local P2 slot line, state it. No script check: item 6 keeps the place form as model judgment, so the executable check for the corrected rule is the reviewing seat reading the re-recorded stage 7 Buffalo output, with `[seo-c1]` and `[seo-c7]` still holding the item 6 check on it.
- The local P2 edit fires the stage 7 trigger ("the `test-audit-technical-seo` planning subroutines") and the schema-spine trigger ("a planning subroutine"). So stage 7 buffalo, national and ecommerce, then the three producers and the worker, are re-recorded under `grants[0]`.
- 2026-11-25 (check.repair, F4): run `akrogon run-check --name live-site-audit -- bun run test:audit-live-site` for brief criterion 5's live-site checks reading the refreshed Buffalo plan, including the evidence-records replay omitted by the original two-file proof.
