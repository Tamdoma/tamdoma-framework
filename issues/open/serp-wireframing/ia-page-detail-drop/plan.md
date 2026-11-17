# Plan: ia-page-detail-drop

Slot A, plan.synthesis, 2026-11-17. Base `34a89738c79a788c63351e4ebf89d56f108f6a27` (ia-skill-revamp merged). Worktree `/home/ivan/.akrogon/worktrees/framework/ia-page-detail-drop`. Test commit `be584fc6a1`.

## Read first

- `docs/reference-index.md`, then `.claude/skills/AREA.md`.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` stage 4 (capture driver, restart boundary, re-record triggers) and `stages.json`.
- `.claude/hooks/tests/ia-spine.test.ts` stage 4 (`[ia-c*]` and the new `[ipd-c*]` tests, `handNational`, `droppedSections`).
- `.claude/hooks/tests/keyword-intent.test.ts` and `fixtures/keyword-intent/README.md`.
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts` (`--case`, `--audit`, `--keyword-intent`; clean committed worktree; audit stages the committed `ia/buffalo/run/`).
- `.claude/skills/arch-create-ia/SKILL.md` Step 4, `kit/contracts.md` Page Plan, `kit/architecture-template-*.md`, `subroutines/detection/competitors.md`, `scripts/ia-plan.ts` (`ROLE_TYPES`, `readMarks`, `hubProblems`).
- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md`.
- `.claude/skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md` (the reader that goes in wireframe-skill-revamp).
- `issues/closed/ia-revamp/ia-skill-revamp/plan.md` D2, D9, D11, D16, D20 (the shapes this leaf keeps or edits).
- `learnings/LESSONS.md`: 2026-10-08 capture child reads the replay test (driver already drops the tests); 2026-10-07 re-recorded files change registry hashes; 2026-11-13 re-derived captures keep stale fields (never hand-patch a recording).

Gap: no AREA file names the IA document's section list. The only statement of it is the scope templates.

## Decisions

- D1 The five scope templates in `kit/` lose `## Page Summary` and `## Page Details` (with its `Sections` column). Legend, Page Hierarchy, the national Content Hub Map, the e-commerce Catalog Taxonomy and Content-Commerce Map, and Handoff Notes stay.
- D2 `SKILL.md` Step 4, `[project].md` row, becomes: "The IA document from the scope template: tree, scope maps and Handoff Notes. No page summary, page details or page sections. Wireframing owns sections." This is the one instruction line. The libraries' "Required Sections" (`location-page-guide.md`, `industry-page-guide.md`) stay: they guide page choice and give the document no slot (R1).
- D3 Page-plan roles: `trust_credentials_page` and `footer_support_hub` leave `ROLE_TYPES` in `scripts/ia-plan.ts` and the role table in `kit/contracts.md`. The refusal is the existing strict shape: `choice(PAGE_ROLES)` refuses the old value as `PAGE_PLAN_INVALID ... page_role: must be one of ...; rerun information architecture (arch-create-ia)`. No new code path. `hubProblems` drops its `footer_support_hub` branch, so a hub is a tree route in `HUB_ROUTES` (`/resources`, `/blog`), which already covered every hub. An About page takes `utility`.
- D4 Marks: no code or instruction change. `detection/competitors` already writes one `{read, position, class}` per saved result of every current `report.yaml` read, pages 1 and 2, real competitor or not, and `readMarks` refuses a missing, duplicate, extra-key or non-current mark. Saved positions are 1-20 (two Google pages). Criterion 1a is observed on the re-recorded files.
- D5 Kept outputs (geo entries, title suggestions, refused-areas list) and frontmatter `business-type` are not touched. They are observed on the Buffalo re-record.
- D6 `test-audit-deliverable/libraries/rules/architecture.md`: no edit. Trace: no rule names Page Summary, Page Details or page sections. The wireframe rule "Template Coverage" counts IA template types, which the tree TYPE column still carries. An edit would also make `audit/refuse` stale against its audit inputs. The design lists the file as owned; nothing in it needs to change (note for review).
- D7 Readers trace (design "Open for the plan"), grep over `.claude/`, `integrations/`, `shared/`, `docs/` for `Page Summary`, `Page Details`, `ia-sections`, `Sections per Template`, `ia_extraction`, `Template Type | Count`, 2026-11-17:
  - `arch-create-wireframe` `extraction/ia-deliverable.md:76-125`, `kit/process-wireframing.md:31,186`, `finalize/section-traceability.md:21,44`, `scripts/verify-section-traceability.ts` (`ia_extraction` tier), `validate-handoff-schema.test.ts:5314,5382` (`ia-sections.yaml` path): the old wireframe reader. Removed by wireframe-skill-revamp. The design accepts the window.
  - `client-voice-spine` and `composition-spine` hand-written IA inputs hold a `Template Type | Count | Pages` table. Their readers parse tree rows only (`parseIaRows`). Not changed.
  - `test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:45-49` and `design-create-compositions/subroutines/prep/page-planner.md:81-82` read pages and template types from the tree's TYPE and pageType columns. Not affected.
  - `fixtures/ia-spine/audit/accept/report.md:52` cites the Page Summary table. Re-recorded (D8).
  No other reader.
- D8 Recordings, each one paid session through `capture-ia.ts` from a clean committed worktree after D1-D3 are committed, in this order: `--case buffalo`, `--case national`, `--case ecommerce`, then `--audit accept` (needs the new Buffalo recording committed, because the driver stages the committed `ia/buffalo/run/`), then `--keyword-intent`. Not re-recorded: `ia/titles`, `audit/refuse`, `fixtures/url-rule-*` (no criterion names them; the grant stop_line forbids runs outside the criteria; R2). Every committed recorded file carries a `Test-Change:` trailer naming the file, the capture command, the grant launch number and the session id, as in `a1dfbda804` and `5a26de02a6`. Recordings are never hand-patched.
- D9 `stages.json` stage 4 `provenance` gains one clause: "ia-page-detail-drop re-recorded ia/buffalo, ia/national, ia/ecommerce, audit/accept and keyword-intent without Page Summary, Page Details or page sections". The README stage 4 text names no dropped section and stays.

Design over brief: no conflict.

## Interfaces

- Unchanged inputs: recorded `phrases/<case>/run/phrases.yaml`, `reads/<case>/run/`, case business folders, keyword `merge_bands`.
- Unchanged outputs: `competitors.yaml` `{marks: [{read, position, class}]}`, `suggestions.yaml`, `page-plan.yaml` keys (D9 of ia-skill-revamp) minus two role values, `navigation.md`, frontmatter.
- Changed output: `[project].md` without Page Summary and Page Details.

## Waves

Serial-solo: every wave holds one unit, so A implements the plan itself with no workers.

- Wave 1, U1 product. Owns `.claude/skills/arch-create-ia/kit/architecture-template-{physical-location-business,service-area-business,b2b,b2c,ecommerce}.md`, `.claude/skills/arch-create-ia/SKILL.md`, `.claude/skills/arch-create-ia/kit/contracts.md`, `.claude/skills/arch-create-ia/scripts/ia-plan.ts`. Needs nothing. Criteria 1 (templates), 2. After U1, `[ipd-c2]` is green and the old Buffalo recording fails `[ia-c1]`, `[ia-c13a]` and others with `PAGE_PLAN_INVALID` on `/about`; that is expected until U2.
- Wave 2, U2 recordings. Owns `.claude/hooks/tests/fixtures/ia-spine/ia/{buffalo,national,ecommerce}/**`, `.claude/hooks/tests/fixtures/ia-spine/audit/accept/**`, `.claude/hooks/tests/fixtures/keyword-intent/**` (README kept), `.claude/hooks/tests/fixtures/ia-spine/stages.json`. Shared test resource: the paid run grant. Needs U1 committed. Criteria 1, 1a, 1b, 3, 4, 5.

Docs affected (one line each): the five `arch-create-ia` scope templates and `SKILL.md` Step 4 (U1); `kit/contracts.md` role table (U1); `fixtures/ia-spine/stages.json` provenance (U2). No other agent or human doc is affected (D6, D7).

## Run grant

`grants[0]` (readiness.yaml): at most 10 recorded capture cases (N11 "yes 27" gives this leaf 5; the operator doubled every bound, `approvals/limits-x2.md`), every case reaching a paid model session counts, nested at most 40 skill invocations per case, only the named fixtures, only for the leaf done-criteria. `issues/chart/serp-wireframing/approvals/n11.md` quotes "yes 27". Prior use by this leaf: 0 (no earlier artifact of this leaf records a launch). Planned: 5 (D8), leaving 5 for retries. Expected cost from the last recordings: Buffalo $2.32 / 4.8 min, national $1.96 / 4.7 min, e-commerce $1.63 / 3.9 min, audit $0.43 / 0.8 min, keyword-intent $1.42 / 3.7 min, about $7.8 total.

Each launch runs through `akrogon run-check --name <label> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts <args>`, with a count line written in `implementation/report.md` before it (grant entry, bound, count so far, unit) and completed after it (outcome, session id, cost).

Count lines (plan.synthesis): none launched.

## Criteria, observations and tests

Proof runner: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern '<tag pattern>'` unless named otherwise. Size: seconds for every test. The recordings behind them take minutes each (D8).

Recorded-output rule for every model stage (criteria 1, 1a, 1b, 3, 4, 5): model-facing inputs are the `arch-create-ia` SKILL.md, subroutines, kit, libraries and scripts, the keyword `merge_bands`, the handoff, the case business folder, the recorded `phrases.yaml` and competition run, and for the audit case `test-audit-deliverable` and the staged Buffalo deliverable. Recordings: `fixtures/ia-spine/ia/<case>/`, `fixtures/ia-spine/audit/accept/`, `fixtures/keyword-intent/`. Real consumers replaying them: `plan-pages.ts`, `check-page-plan.ts`, `check-keyword-duplicates.ts` (stage 4) and `keyword-intent.test.ts`. Rerun trigger: any change to those inputs or the skill model pin; a Buffalo re-record also reruns the audit case. Restart boundary: a case; the three IA cases and keyword-intent are independent, the audit case needs the committed Buffalo recording.

1. `[ipd-c1]` (`'\[ipd-c1\]'`). Boundary: the five scope templates and each recorded `ia/<case>/run/`. Before: templates and all three recordings hold `## Page Summary` and `## Page Details` (with a `Sections` column on national and e-commerce). After: none of the five patterns in `DROPPED_SECTIONS` (Page Summary heading, Page Details heading, a heading ending in Sections, a `Sections:` line, a `Sections` table column) matches any template or recording; `ia.md`, `navigation.md` and `page-plan.yaml` exist per case; `check-page-plan.ts` and `check-keyword-duplicates.ts` exit 0 on each. Catches: a template slot or a model habit that keeps writing the old sections, a re-record the plan check refuses. Also kept: `[ia-c1]`, `[ia-c9]`.
   - Red at planning: `check ipd-stage4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/ia-page-detail-drop/implementation/check-ipd-stage4-red-1794893780388-2644650.log` (20 pass, 5 fail). `[ipd-c1]` lists 15 template hits (3 per template) and the Buffalo recording's Page Summary and Page Details headings.
1a. `[ipd-c1a]` (`'\[ipd-c1a\]'`). Boundary: each re-recorded `competitors.yaml` against its stage 3 `report.yaml` reads and saved read files. After: the recording is the re-recorded one (no dropped section in the same run's `ia.md`); every mark has exactly the keys `read`, `position`, `class`; per current read, the marked positions equal the saved result positions, each within 1-20; no mark names a read outside `report.yaml` `reads`. Catches: a mark lost for a non-competitor or page-2 result, marks on a superseded read.
   - Red at planning: same log, "buffalo is the re-recorded run".
   - Condition "every saved position has a mark" (D4). Decision D4 changes nothing; `readMarks` refuses a missing mark inside the model run, so the run cannot finish with one. Case kept: the test compares marks per read. Red by temporary edit (dropped sections stripped from the three recordings, first national mark deleted): `check ipd-cond-mark-missing: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/ia-page-detail-drop/implementation/check-ipd-cond-mark-missing-1794893823354-2646941.log`, "national: united-states--payroll-services-for-small-business marks". Restored with `git checkout`.
   - Condition "keyed by read id and position, current reads only" (data-format G9, G7). Traced reason it cannot break: D4 leaves `readMarks` (`ia-plan.ts:132-146`), which builds the expected set from `report.yaml` reads only, unchanged; `[ia-c14]` keeps the superseded-read case.
1b. `[ipd-c1b]` (`'\[ipd-c1b\]'`). Boundary: `plan-pages.ts` on the recorded Buffalo inputs, the re-recorded `page-plan.yaml`, `suggestions.yaml` and the Handoff Notes Open section. After: the recording is the re-recorded one; the `geo_area` entries equal `selection.geo_pages` as `office|area|read` in order (25 today); `suggestions.yaml` exists and `plan-pages.ts --suggestions` exits 0; every suggestion's service and term appear on one Open line; Open holds a refused-areas or no-fact line, and every `selection.geo_refused` area appears in Open. Catches: a re-record that drops geo pages, suggestions or the no-fact list with the dropped sections. Also kept: `[ia-c5]`, `[ia-c10]`.
   - Red at planning: same log, "buffalo is the re-recorded run".
   - Condition "geo entries kept" (D5). Case: the geo equality above. Red by temporary edit (Buffalo sections stripped, last `geo_area` entry removed from `page-plan.yaml`): `check ipd-cond-geo-dropped: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/ia-page-detail-drop/implementation/check-ipd-cond-geo-dropped-1794893823594-2647057.log`. Restored.
2. `[ipd-c2]` (`'\[ipd-c2\]'`). Boundary: `check-page-plan.ts` on a hand-written national tree, navigation and plan (`handNational`, recorded national phrases and reads, every result marked `other`) with an About row. Before: `trust_credentials_page` and `footer_support_hub` are accepted. After: About with `utility` exits 0; with either dropped role exits 1 with `PAGE_PLAN_INVALID` naming `page_role`. Catches: an old role still accepted.
   - Red at planning: same log, "trust_credentials_page: Expected: 1 Received: 0".
   - Condition "an empty support hub is still refused once `footer_support_hub` goes" (D3 drops a hub branch). Case: `[ia-c7]`, whose hand `/resources` entry now carries `hub`, so only the tree-route rule finds the hub. Red by temporary edit (tree-route branch removed from `hubProblems`): `check ipd-cond-hub-tree: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/ia-page-detail-drop/implementation/check-ipd-cond-hub-tree-1794893822027-2646680.log`, `HUB_WITHOUT_ARTICLE` missing. Restored.
3. `[ipd-c3]` (`'\[ipd-c3\]'`). Boundary: `audit/accept/meta.json`, `report.md` and `ia/buffalo/meta.json`. After: the audited Buffalo tree has no dropped section; `audited` is `ia/buffalo/run/` with nothing staged without; the audit's `recorded_at` is not earlier than Buffalo's; the report verdict is `pass`. Catches: an audit that ran on the old tree, or a Buffalo re-record after the audit. Also kept: `[ia-c11]`.
   - Red at planning: same log, "audited Buffalo tree".
   - Condition "the audit ran on the current Buffalo recording" (D8 order). Red by temporary edit (Buffalo sections stripped, Buffalo `recorded_at` set to 2099): `check ipd-cond-audit-order: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/ia-page-detail-drop/implementation/check-ipd-cond-audit-order-1794893823152-2646831.log`, "audit 2026-11-17T04:30:36.243Z ran on the current Buffalo recording 2099-01-01T00:00:00.000Z". Restored.
4. Runner `bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts`. Boundary: the re-recorded `fixtures/keyword-intent/` replayed by the whole file. After: the new case "ia-page-detail-drop criterion 4" passes (no Page Summary or Page Details heading and no `Sections` column in `output/ia.md`; the child transcript never loaded `## Page Details`), and every existing replay case passes. Catches: a stale recording of the old skill.
   - Red at planning: `check ipd-c4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/ia-page-detail-drop/implementation/check-ipd-c4-red-1794893780521-2645334.log` (15 pass, 1 fail: "recorded IA document").
5. Runner `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern 'stage 4'`. After: every stage 4 test, old and new, passes on the three re-recorded cases; `[ia-c13]` keeps stage 4 `real`. Catches: a re-record that breaks any IA stage claim.
   - At planning: red through the five `[ipd-c*]` tests in the log above.

Also run before finishing: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern 'stage [123]'` (baseline green: `check ipd-stage1-3-unchanged: 0 .../implementation/check-ipd-stage1-3-unchanged-1794893849491-2647794.log`, 56 pass), `bun run hooks:typecheck` (green: `check ipd-typecheck: 0 .../implementation/check-ipd-typecheck-1794893842075-2647707.log`), and the repo `cheap` check.

Baseline at base before the tests: `check base-stage4: 0 .../implementation/check-base-stage4-1794893686039-2641506.log` (stage 4: 20 pass; keyword-intent: 15 pass, 2 skip).

## Risks and open limitations

- R1 The national and e-commerce models may still list page sections in prose because the libraries describe page sections. `[ipd-c1]` catches it in the recording; the repair is an instruction edit in `SKILL.md` Step 4 and one re-record inside the 5 spare cases.
- R2 `ia/titles`, `audit/refuse` and `fixtures/url-rule-*` stay as recorded under the earlier skill text. Their README triggers name any IA skill change. No criterion here names them and the grant forbids runs outside the criteria. `[ia-c6]` and `[ia-c11]` keep replaying them.
- R3 Between this merge and wireframe-skill-revamp, `arch-create-wireframe` has no IA Sections input (design Consumers; same window as K14). serp-wireframe-e2e is the first downstream claim.
- `[ipd-c3]` proves the audit ran after the current Buffalo recording by `recorded_at` order. It relies on the driver staging the committed `ia/buffalo/run/` (`capture-ia.ts` `auditSpec`), not on a content hash.
