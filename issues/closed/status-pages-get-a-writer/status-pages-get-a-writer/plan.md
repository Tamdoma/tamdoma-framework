---
slug: status-pages-get-a-writer
phase: plan.synthesis
slot: A
base: 1b553644eced5c73d531de504bdae29977604141
worktree: /home/ivan/.akrogon/worktrees/framework/status-pages-get-a-writer
run: serial-solo: no
---

# Plan: status-pages-get-a-writer

## Read first

- `docs/reference-index.md`, then `.claude/skills/AREA.md` (skill scripts, `inject-context.ts`, `admin-add-business-records` record shapes).
- `learnings/LESSONS.md`: no lesson names the mapper, custom-page or status pages. Line 19 (plants must target structure another artifact asserts) is consistent with the breaks below, which all target mapper output the test asserts.
- `.claude/skills/write-content/scripts/map-unit-types.ts:45-70` (URL_RULES, TYPE_RULES, PAGE_TYPES), `:144-152` (`classify`: URL rules first).
- `.claude/hooks/tests/map-unit-types.test.ts` (the mapper's CLI test).
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts:6,177-179` (only `PAGE_TYPES` consumer).
- `.claude/skills/write-content/subroutines/units/custom-page.md:99-181` (Input list, Step 1 required list, Step 4 hero and display-line rules).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:171-198` (Step 2), `:244-252` (Step 2.6b allowed list), `:710-720` (Custom Page Fields), `:735-747` (Step 4), `:770-782` (Step 5c halts).
- `.claude/skills/write-content/kit/contracts.md:257-268` (custom-page contract).
- `.claude/skills/admin-add-business-records/SKILL.md:84` (gbp-profiles shape: `name` is the `business/locations/<name>/` folder) and Step 2 (standard record layout `# <title>` then `## Facts`).
- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:130-177` (P2 title, P4 H1).
- `.claude/skills/write-batch/SKILL.md:25,53-62` (custom-page subroutine injection) and `.claude/skills/_shared/scripts/inject-context.ts`.
- Standing design: `/home/ivan/.akrogon/releases/f0f853a5974e0214db353ee44d2e846ad2e5c67c/skills/chart-issues/assets/standing-design.md` lines 10, 11, 15, 16.

Gaps: none of the configured resources is missing.

## Decisions

- **D1 Mapper rule.** `map-unit-types.ts:66` becomes `{ types: ['CUSTOM', 'SECONDARY'], unitType: 'custom-page', scope: 'All' }`. `:70` drops the trailing `, 'SECONDARY'`, so `PAGE_TYPES` is `[...new Set(TYPE_RULES.flatMap(...))]`. CUSTOM is the last rule, so `SECONDARY` stays last and the array is identical (16 values, same order). `classify` is unchanged: URL rules still bind `/`, `/about`, `/contact`, `/privacy`, `/terms` and National `/pricing` first. No route list.
- **D2 Old refusal case flips.** The test "an IA row no mapping claims exits non-zero..." expected `/careers/` and `/help/` SECONDARY rows to be refused. After the locked decision that expectation is false. The case now asserts both map to `custom-page` and proves the refusal path with a LOCAL `SOLUTION` row (a National-only TYPE): exactly one `UNMAPPED_IA_PAGE Fleet Software | SOLUTION | /solutions/fleet/ | LOCAL` line, exit 1. Committed with a `Test-Change` trailer.
- **D3 Status pages block (answers no open question, applies the lock).** Placed in `custom-page.md` Step 4, directly after the hero template and the render-ready and display-line paragraphs, as `**Status pages.**` followed by the lock's bullets. The #721 leaf has not landed, so the current Step 4 is the step that writes the page. Content, in the lock's words:
  - Applies when the section briefs ask the page to report an outcome (form confirmation, form error, 404, unsubscribe). The writer decides this from the briefs.
  - All status pages: 40-80 words for the page, no hook, no sales copy. The hero is the H1 (`inputs.seo.h1` verbatim) and the outcome lines only: no hook, no value proposition, no CTA button line, whatever the hero id. The hook, value and CTA lines are absent by design and are not reported missing (this overrides the display-line paragraph for these pages only). The title tag and H1 state the outcome because a form redirect loads a new page. They come from the SEO plan, so when `inputs.seo.h1` does not state the outcome the writer keeps it verbatim and names it under Handoff Notes `Open`. `noindex` stays with the SEO plan.
  - Confirmation (e.g. `/thank-you`): the H1 says the request arrived. Then what happens next and when, with a time only when a spec field or a `source_paths` file states one, else no time. The office phone numbers for an urgent need. One link onward.
  - Error (e.g. `/form-error`): the H1 says the form did not send and the request did not reach the business. No blame, no codes. A link back to the form to retry, from `inputs.internal_links`. The office phone numbers as the sure route.
  - Other (404, unsubscribe): what happened and one way forward.
  - Phones: each number from `inputs.offices`, with its `label` when present. A number several offices share is written once. When `inputs.offices` is absent or `[]`, the page gives no phone and invents none.
- **D4 `seo.keywords` used when present.** `custom-page.md` Step 1 drops `inputs.seo.keywords` from the required list and adds the line: `inputs.seo.keywords` is used when present; `[]` or no key passes. The Input list marks it "(used when present)". `kit/contracts.md:259` drops `seo.keywords` from the custom-page required inputs and adds `seo.keywords` as used when present. Same change as the #721 leaf's D7, so either landing order works.
- **D5 `inputs.offices` shape and source (answers "which locations record and field hold the display name").** `inputs.offices: [{label, phone}]`.
  - Source record: `<business_data_path>/facts/gbp-profiles.yaml` `offices[]`. Prep reads it in Step 2 (All scopes) when it exists.
  - `phone`: the office's `phone`, verbatim. An office whose `phone` is null or blank is left out (`ia-spine.test.ts:2465` shows `phone: null` is a valid record).
  - `label`: the `# ` title line of `<business_data_path>/locations/<name>/info.md`, verbatim without the `# ` (Buffalo fixture: `Buffalo Office`; voice-spine fixture: `Summit clinic`). The title is the one line the standard record layout always has (admin-add-business-records Step 2). A `Town:` fact is not in every record (Summit has none). `label` is omitted when that file or its title line is absent. It is never the `name` slug.
  - Presence: written on every custom-page unit when gbp-profiles exists, `[]` when no office has a phone (the spec's depth-field convention: `[]` means consulted, nothing found). Absent when gbp-profiles is absent (NATIONAL and ECOMMERCE today).
  - Listed in: Step 2 (the read), Custom Page Fields (`extract-unit-specs.md:710`), Step 2.6b allowed list as `offices[]` (including `offices[].label` and `offices[].phone`), and the `kit/contracts.md` custom-page YAML block as an optional field.
  - Core-contact's copy stays with the writers-write-the-spec-sections leaf. Whichever leaf lands second keeps one prep instruction for both unit types.
- **D6 Meta-tag guidance.** `meta-tag-generation.md` gets one bullet under P2 Title Guidelines and one sentence in P4: a page whose wireframe briefs ask it to report an outcome (form confirmation, form error, 404, unsubscribe) gets a title tag and H1 that state the outcome, because a form redirect loads a new page. Nothing else in the file changes.
- **D7 Recordings (answers "which recordings carry custom-page units").** `client-voice-spine/website/{happy,refine,repair}` carry custom-page units `services` and `new-patients` (hub pages). No committed case writes a custom-page status unit. Both recorded specs carry keywords. Neither recorded unit's section briefs report an outcome. No voice-spine fixture has `facts/gbp-profiles.yaml`, so the new prep text writes no `offices` for them. The changed model-facing text therefore does not apply to any recorded unit. No re-record, and no paid call (`grants: []`).
- **D8 Report (criterion 6).** A writes `implementation/report.md` with these lines:
  - A SECONDARY route with no wireframe stem or meta-mapping H1 now passes Step 4 and stops at prep Step 5c with `ROUTE_STEM_MISSING` or `H1_MISSING`, naming its own missing input.
  - NATIONAL and ECOMMERCE status pages carry no phone, because no gbp-profiles record exists there today.

Note for review: the brief and the design Interfaces both name `{label, phone}`. The design's second chart correction names `{name, phone}`. The Interfaces section is the later binding shape, so D5 uses `label`. Brief and design do not conflict.

## Interfaces

- `TYPE_RULES` CUSTOM entry: `types: ['CUSTOM', 'SECONDARY']`, scope `All`.
- `PAGE_TYPES`: `['SERVICE','SERVICE-LOCATION','SERVICE-AREA-COMBO','LOCATION','SERVICE-AREA','SOLUTION','INDUSTRY','RESOURCE','PRODUCT','CATEGORY','COLLECTION','BUYING-GUIDE','COMPARISON','FUNCTIONAL','CUSTOM','SECONDARY']`, unchanged.
- Unit spec: `inputs.offices?: {label?: string; phone: string}[]` on custom-page units, `inputs.seo.keywords` optional on custom-page.

## Units and waves

One wave of three units with disjoint paths, no shared test resource and no dependency between them. The run is not serial-solo. `implement: subagents`.

| Unit | Owns | Shared test resource | Needs first |
|---|---|---|---|
| U1 Mapper (D1) | `.claude/skills/write-content/scripts/map-unit-types.ts` | none (tests write temp IA files) | none |
| U2 Status writing text (D3, D4 writer side, D6) | `.claude/skills/write-content/subroutines/units/custom-page.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` | none | none |
| U3 Prep and contract (D4 contract side, D5) | `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/kit/contracts.md` | none | none |

Wave 1: U1, U2, U3. After the wave, A writes `implementation/report.md` (D8) and runs the verification below.

The test file `.claude/hooks/tests/map-unit-types.test.ts` is committed in this pass, before product code.

Docs, one line each:
- `custom-page.md`: Status pages block, Step 1, Input list (U2).
- `meta-tag-generation.md`: outcome title and H1 (U2).
- `extract-unit-specs.md`: offices read, Custom Page Fields, Step 2.6b (U3).
- `kit/contracts.md`: custom-page inputs (U3).
- `arch-create-ia/SKILL.md:279` ("SECONDARY — simple prose wrapper"), `kit/quickref.md` and `.claude/skills/AREA.md` stay true. No other agent or human doc is affected.

## Criteria, observations and tests

### C1 Mapper maps SECONDARY rows in every scope

- Boundary: the real CLI `bun map-unit-types.ts <ia> <scope>` over hand IA files in a temp dir.
- Before: `/thank-you/`, `/form-error/`, `/careers/`, `/returns/` print `UNMAPPED_IA_PAGE`, exit 1. After: they map to `custom-page`, exit 0, `/privacy` and `/terms` stay `legal-page`.
- Product failure caught: prep halting at Step 4 for status, careers, returns and shipping pages, or a URL rule losing to the new type rule.
- Test: `map-unit-types.test.ts` describe "SECONDARY rows map to custom-page in every scope (status-pages-get-a-writer criterion 1)", three cases (LOCAL, NATIONAL, ECOMMERCE), plus the flipped D2 case.
- Command: `akrogon run-check --name c1-c2-mapper -- bun test ./.claude/hooks/tests/map-unit-types.test.ts`. Size: seconds. Rerun when `map-unit-types.ts` or the test changes.
- Conditions checked against D1:
  - URL rules bind first (`/privacy`, `/terms`, `/contact`, National `/pricing`). D1 leaves `classify`'s URL-first order alone, but a type-first edit would break it. Case: the three scope cases assert those routes. Red at planning (B2).
  - No URL list: an unlisted SECONDARY route maps. A whitelist would break it. Case: `/booking-received/` (LOCAL) and `/shipping/` (ECOMMERCE). Red at planning (B1).
  - Every scope: the rule's scope is `All`. Case: one case per scope.
  - The refusal path still works for a truly unmapped type. Case: D2's `SOLUTION` row under LOCAL.
- Red evidence:
  - Base, no product change: 4 fail (D2 case: 3 refusal lines, expected 1; all three scope cases fail with `UNMAPPED_IA_PAGE` for thank-you, form-error, booking-received, careers, returns, shipping). `check plan-red-base: 1 .../implementation/check-plan-red-base-1795053483152-2628719.log`.
  - B1, temporary URL rule for `/thank-you`, `/form-error`, `/careers`, `/returns`, `/help` with no type rule: 2 fail (LOCAL `Booking Received`, ECOMMERCE `Shipping` unmapped). `check plan-red-b1-url-list: 1 .../implementation/check-plan-red-b1-url-list-1795053491463-2629284.log`.
  - B2, D1 rule plus type rules tried before URL rules: all three scope cases fail (`/privacy/`, `/terms/`, `/contact/`, `/pricing/` become `custom-page`), and so do the five template cases. `check plan-red-b2-type-first: 1 .../implementation/check-plan-red-b2-type-first-1795053491913-2629610.log`.
  - Preview of D1 exactly, discarded: 76 pass, 0 fail across the mapper, url-rule, keyword-duplicates and business-facts-check tests. `check plan-green-d1-preview: 0 .../implementation/check-plan-green-d1-preview-1795053503097-2630609.log`.
  - All temporary edits were discarded with `git checkout -- map-unit-types.ts` before the test commit.
- Deliberate break at implement (brief's requirement): revert the CUSTOM entry to `['CUSTOM']` on the implemented head and show the same command red, then restore. Record both logs in `implementation/report.md`.

### C2 `PAGE_TYPES` unchanged

- Boundary: the exported `PAGE_TYPES`, imported from the script itself (the same import `business-facts.ts:6` uses).
- Before and after: the 16-value array above, in the same order.
- Product failure caught: the trust-file check accepting a different `page_types` set, or a duplicate `SECONDARY` in its "allowed" message.
- Test: "PAGE_TYPES keeps the same pageType set (status-pages-get-a-writer criterion 2)" in the same file and command as C1. Green at base, as an unchanged criterion should be.
- Condition: D1 must drop the manual `'SECONDARY'` once SECONDARY is in TYPE_RULES. B3 (D1 rule without the drop) makes `SECONDARY` appear twice: 1 fail. `check plan-red-b3-duplicate-secondary: 1 .../implementation/check-plan-red-b3-duplicate-secondary-1795053502253-2630270.log`.
- Consumer regression: `akrogon run-check --name c2-business-facts -- bun test ./.claude/hooks/tests/business-facts-check.test.ts` stays green. It passed in the D1 preview run.

### C3 Rendered write-batch worker holds the Status pages block

- Observation: render the recorded custom-page batch handoff and read the `## Subroutine: units/custom-page` section:
  `akrogon run-check --name c3-render -- sh -c 'for p in 1 2 3 4 5 6 7 8 9 10; do bun .claude/skills/_shared/scripts/inject-context.ts write-batch .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json --page $p; done'`
  It renders at base (exit 0, custom-page units `services` and `new-patients`). Size: seconds. Rerun when `custom-page.md`, `write-batch/SKILL.md` or `inject-context.ts` changes.
- The reviewing seat reads the log for: 40-80 words, no hook, no sales copy, the hero as the H1 plus outcome lines, the confirmation, error and other cases, phones from `inputs.offices` when present, and a time only from a record. Existing `inject-context.test.ts` ("batch mode emits the custom-page subroutine") keeps proving the section is injected.
- Model-choice reading: whether a page "reports an outcome" and what the page says are the writer's choices. No script scans the block's wording and no case holds an expected page. The 40-80 bound has a named source (the operator's words), so a word check on written status pages would be allowed, but no criterion asks for one and no run writes a status page. None is planned.
- Unproven: a real writer run on a status unit. No recording has one, and `grants: []` buys no paid call (D7).

### C4 Meta-tag guidance

- Observation: the reviewing seat reads the `meta-tag-generation.md` diff (D6). There is no runnable consumer: the SEO planner is a model stage.
- Open limitation, not widened: `national-meta-tag-generation.md` and `ecommerce-meta-tag-generation.md` (`test-audit-technical-seo/SKILL.md:369-372`) plan NATIONAL and ECOMMERCE H1s and do not get this line. The brief names only the local file.

### C5 Prep `inputs.offices` and custom-page keywords

- Observation: the reviewing seat reads the `extract-unit-specs.md`, `kit/contracts.md` and `custom-page.md` Step 1 diffs for: the gbp-profiles read, `label` from the locations record title and never a slug, the field absent without the record, the Step 2.6b list, Custom Page Fields, contracts, and Step 1 accepting `seo.keywords: []` or no keywords.
- Conditions ("never a slug", "absent when the record is absent") live only in model instructions. No code executes D5, so there is no runnable case. Traced reason: no script in `write-content/scripts` or `_shared/scripts` reads or validates `inputs` keys (grep for `location_details`/`area_facts` finds only `allocate-area-facts.ts`).
- Regression: tests that pin text in these files must stay green:
  - `client-voice-spine.test.ts:983` and `website-writer-context.test.ts:255,309` read the Step 2.6b allowed line.
  - `custom-page-registration.test.ts` reads Step 4, Custom Page Fields and contracts.
  - `repair-rule-text.test.ts:186` and `blueprint-team-record.test.ts` read `extract-unit-specs.md`.
  Command: `akrogon run-check --name c5-text-pins -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/website-writer-context.test.ts ./.claude/hooks/tests/repair-rule-text.test.ts ./.claude/hooks/tests/blueprint-team-record.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts`. Size: minutes.
- Unproven: a real prep run emitting `inputs.offices`. No recording has a gbp-profiles record.

### C6 Report lines

- Observation: the reviewing seat reads `implementation/report.md` for the two D8 lines.

### Implement end

- `checks.cheap` (configured).
- C1/C2, C3 and C5 commands above, plus `akrogon run-check --name mapper-consumers -- bun test ./.claude/hooks/tests/url-rule.test.ts ./.claude/hooks/tests/keyword-duplicates.test.ts ./.claude/hooks/tests/business-facts-check.test.ts`.
- No `merge_checks` or whole-suite requirement is added.

## Credentials and grants

- The design names no credential. `akrogon status status-pages-get-a-writer` prints no `Missing:` line.
- `grants: []`: no paid or live operation is planned.

## Pass record

- `check plan-red-base: 1 .../implementation/check-plan-red-base-1795053475074-2628193.log`: `Cannot find package 'js-yaml'`. The worktree had no `node_modules`. A ran the configured `setup` (`bun install --frozen-lockfile --backend=copyfile`) and reran. The cause was the environment, not the leaf.
- `check plan-hooks-typecheck: 0 .../implementation/check-plan-hooks-typecheck-1795053515822-2631443.log`: the new test file typechecks.
- Test commit: `b866f7f5c` on `status-pages-get-a-writer` (Test-Change trailer), before product code.
- Log directory: `/home/ivan/Work/infra/tamdoma/framework/issues/open/status-pages-get-a-writer/status-pages-get-a-writer/implementation/`.

## Implementation notes (2026-11-19, implement)

- Model-choice reading, C3/D3: whether a custom-page "reports an outcome" is the writer's reading of its section briefs. No script decides it. The 40-80 word bound is the operator's words, so a word check would have a named source, but no criterion asks for one and no run writes a status page. It stays a writer instruction with no case.
- Constraint refining D5: `inputs.offices` is omitted, never set to `null`, when `facts/gbp-profiles.yaml` is absent. This narrows the Custom Page Fields rule "set field to `null` with a note" for this one optional field, because the field is used when present.
- Constraint refining D3: the Status pages block sits after the display-line paragraph in Step 4 and states that it holds over the hero template and the display-line mapping for status pages.

## Implementation notes (2026-11-19, check.fix)

- Correction to D8 (B F2, handed to A): prep can read a route's wireframe view before Step 5c. Step 2.6's `read-wireframes.ts` runs for a route when Step 2.6c framing or Step 5b's area-using check needs it. Step 5b runs in every LOCAL prep that has `facts/local.md` (`extract-unit-specs.md` Step 5b), and both readers call `joinRoute` in `_shared/libraries/wireframe/wireframe.ts:346`.
  - A SECONDARY route with no stem therefore stops with `ROUTE_STEM_MISSING` at its first wireframe read: Step 2.6 on those paths, else Step 5c.
  - A route with a stem but no meta-mapping H1 stops at Step 5c with `H1_MISSING` (`carry-wireframe-briefs.ts:48-50`: stem join first, then the H1 check).
  - D8's report line is corrected to say this. Note for review: design point 5 and brief criterion 6 word the halt as "at Step 5c". The corrected line keeps that result where it holds and names the earlier read. No locked behavior changes: each halt still names its own missing input.
