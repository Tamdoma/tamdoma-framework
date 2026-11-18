# Brief 2: U2 wireframe scripts and gates

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-skill-revamp-u2` (detached at the lane HEAD after wave 1, which holds U1's shared reader and U3's skill prose). Wave 2, parallel with U4 (blueprints). No shared test resource.

## 1. Goal

Build the deterministic part of wireframing: prep writes route facts and unit inputs, the prep gate, card pooling, brief assembly and the rewritten traceability gate (plan D2-D4, D6-D16, D18, D20-D22, IN2). Plan Interfaces, Decisions and Implementation notes IN1-IN7 in `plan.md` are the contract; this brief adds only what the plan leaves open.

## 2. Acceptance criteria

1. Stage 6 hand cases pass: `[wf-c2]`, `[wf-c3]`, `[wf-c4]`, `[wf-c4a]`, `[wf-c5]`, `[wf-c11]`, `[wf-c12]`, `[wf-c7]` (criteria 2, 3, 4, 4a, 5, 7, 11, 12). The recorded cases (`[wf-c1]`, `-recorded`, `[wf-c5a]`, `[wf-c5b]`, `[wf-c6a]`, `[wf-c8]`, `[wf-c10]`) stay red until wave 3 records them; that is expected.
2. `[wf-c9]` passes once no file under `arch-create-wireframe/scripts/` names a removed term (the test's list).
3. Stage 5 stays green and `[we-c5]` passes: `data/wireframe-defaults.json` gains `excerpt_match_chars` `{value: 50, source: "forks/evidence.md Q2: a script refuses a brief holding a long excerpt match; 50 characters is about 8-10 words, longer than common headings such as \"frequently asked questions\"."}` and `DEFAULTS_SHAPE` in `wireframe-evidence.ts` declares it.
4. `verification-gates.json` (new, pattern `write-satellite-content/verification-gates.json`) holds two blocking script gates: `prep-evidence` (`routes: ["prep"]`, `scripts/check-prep.ts`) and `section-traceability` (`routes: ["finalize"]`, `scripts/verify-section-traceability.ts`), args `--evidence ${evidence_path} --business ${business_data_path} --wireframes ${output_path}`. `bun run contracts:verify` exits 0.
5. `bun run skills:typecheck` exits 0. No script parses `## Sections` itself (read stem lists through the shared reader).

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/plan.md`: Decisions, Interfaces, Implementation notes, Test build
- `.claude/hooks/tests/ia-spine.test.ts` lines 2920-2990 and 3488-4110: stage 6 helpers and hand cases. They are the exact contract for flags, output lines, file locations and shapes. Do not edit.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (U1: layout, strict readers, `resolveStem`, `routeKey`, `WireframeError`); import from it, never re-declare those shapes.
- `.claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts` (`runEvidenceCli`, `readDefaults`, `evidenceDir`, `EVIDENCE_FILES`, `readParseList`, `readDigests`, `readReadCounts`, `readCountsFile`, `TOPIC_MAP_SHAPE`, `offeredMatcher`), `count-topics.ts`
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (`offerings`, `readSettings`, `hasWord`, `object`, `writeAtomic`, `toYaml`), `admin-add-business-records/scripts/business-facts.ts` (`readServicesFacts`, `readTrustFacts`, `parseTrustFacts`, `readGbpProfiles`)
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (`readPagePlan`), `write-content/scripts/map-unit-types.ts` (`parseIaRows`, TYPE per route), `arch-extract-competition-data/scripts/competition-reads.ts` (`readReport`, `readSavedRead`, report `skipped_pages`/`unread_pages`)
- `.claude/skills/_shared/scripts/batch-lane.ts` (manifest and `_batch-assignments.yaml` shapes `create` reads) and one existing prep that writes them

## 4. Change list and interfaces

Owned: `arch-create-wireframe/scripts/*` (new `plan-units.ts`, `check-prep.ts`, `pool-cards.ts`, `assemble-wireframes.ts`, a shared `wireframe-scripts.ts` library if needed; rewritten `verify-section-traceability.ts` and `verify-section-traceability-fixtures.ts`), `arch-create-wireframe/verification-gates.json`, `arch-create-wireframe/data/wireframe-defaults.json`. Delete `scripts/.gitkeep` if present. CLIs as plan Interfaces, flags style of `runEvidenceCli`, optional `--defaults` everywhere.

Rules the plan leaves open, fixed here:

- Determinism: replays compare script output byte for byte with recordings. No dates, no run ids, stable ordering (routes and reads sorted; sections in sidecar order). Stem list frontmatter holds only `template-type` and `status: final`, then `# <TYPE> Wireframe`, `## Sections`, numbered ids.
- Route facts: every scope page gets an entry. `evidence`: own read usable -> `{kind: read, read}`; own read thin in `reads.yaml` -> `{kind: facts_only, reason: thin, read}`; a page key in report `skipped_pages` -> `captcha_skipped`; in `unread_pages` -> `unread`; `geo_area` -> parent's read with `borrowed_from: <parent route>` (D18), never a unit; otherwise `{kind: facts_only, reason: no_read}`. A page gets a page brief when its evidence is `read` or it has services, locks, disclosures or an office (the `[wf-c1]` filter). `read.query` and `read.place` come from the saved read file.
- Units (D2, IN2): one `E/units/<read>.yaml` per distinct usable read, `digests` = usable digests of that read's pages from the parse-list index, sorted by id. A thin read is no unit. Manifest and assignments go under `--specs` with rows per IN2. The manifest also carries top-level `blueprint` (IN6: route map local → local-business-website, national → national-brand-website, ecommerce → ecommerce-website) and `output_dir`, which `batch-lane.ts create` requires; run `batch-lane.ts fit` on a hand prep output once to prove the shape.
- `lockOffered(business, route, key)` (D6): strip `readSettings().category_suffixes_stripped.value` suffixes from the key (same rule as keyword-research's private `stripSuffixes`; do not edit keyword-research), then offered = some `offerings(business, route, settings, services, [key])` entry's `seeds` holds the stripped key. One function, used by plan-units, assemble and the gate.
- Assembly per stem (D8): stem brief and public list from the sidecar sections, minus override `prohibited_sections` (into `prohibited_sections` with `source: overrides.yaml#<stem>.prohibited_sections`), plus override `required_sections` absent from evidence (source `{kind: operator, ref: overrides.yaml#<stem>.required_sections.<id>}`, `required_topics: []`, `word_ceiling: null`). A split stem (`base_stem`) inherits its base's override entries. Section `source` = `{kind: source_tier, ref: source_name}`.
- Page brief sections (read pages): for each section, the page's card topics it hosts, in sidecar order. `required_topics`: each hosted topic then its card `required_topics` texts, source `{kind: <section tier if consensus or rare, else consensus>, ref: <read>#<topic>}`; a lock topic gets `{kind: lock, ref: <key>}`; a disclosure gets `{kind: client_fact, ref: facts/trust.yaml#disclosures}`. `heading_directive` from the first hosted topic that has one, never on `^hero(-|$)`. `resolution_brief`: first hosted topic's, else the sidecar section's. `word_ceiling` per D14. Facts-only pages keep locks and client facts only, `word_ceiling: null`.
- Prohibited topics: a hosted topic punished for the page's read leaves `required_topics` and enters `prohibited_topics` `{topic, reason: punished, source: counts.yaml#<read>, counts: {four counts}, reads: [read]}`; `not_offered` likewise with `source: services/` and no counts. Override `prohibited_topics` -> `{topic, reason: operator, source: overrides.yaml#<stem>.prohibited_topics}` with no other keys; override `required_topics` keep a punished topic with source kind `operator`. Borrowed bans per the design (`captcha_skipped`, `unread` only; more than half of the stem's read pages; counts `{banning_pages, read_pages}`).
- Locks (D7): order not offered -> host section prohibited by overrides -> punished -> kept on the section whose sidecar `topics` lists the key.
- Gate: detail line `<CODE>: <route or stem> <field>: <detail>` naming the page and field the tests check; `UNADDRESSED_LOCK` accepts an operator `prohibited_sections` entry for the host section as backing. `TRUST_FACT_GAP` missing keys go to `reports` unless a `client_fact` source cites them.
- Strict reads: every framework file goes through the shared reader or an `object` shape, so a card with an unknown key exits 1 with the reader's message.
- Fixture runner (IN1): rewrite `verify-section-traceability-fixtures.ts` to run the new gate CLI over each `test/section-traceability/<fixture>/` holding `wireframes/` (W), `evidence/` (E), `business/` and `expected.json` `{verdict, codes}`. Do not touch the fixtures; A migrates them. Report the runner's output on the old fixtures.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: `*.test.ts`, anything under `test/`, `tests/`, `fixtures/`. A planned test that is wrong or stays red with correct code is a mismatch with output and the smallest brief correction.
- Do not edit SKILL.md, kit, subroutines, libraries (U3, landed), the shared reader (U1, landed), blueprints (U4), keyword-research or business-facts. A needed change there is a mismatch.
- No broad try/catch, no fallback values, no silent skips; errors name file and field. Exit codes: 0 ok, 1 refusal or FAIL, 2 usage.
- Do not call DataForSEO or any paid service.

Reasons and exceptions: tests are A's locked contract; other paths belong to landed or parallel units; silent fallbacks let a bad model run pass. Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read section 3. Run the stage 6 command once to see the reds.
2. Defaults key and shape (criterion 3).
3. `plan-units.ts` with `lockOffered` (`[wf-c3]`, `[wf-c5]` prep parts).
4. `check-prep.ts` (`[wf-c3]`, `[wf-c4]` prep, `[wf-c5]`, `[wf-c11]` stale).
5. `pool-cards.ts`, then `assemble-wireframes.ts` (`[wf-c4a]`, `[wf-c5]`, `[wf-c11]`, `[wf-c12]`).
6. Rewrite `verify-section-traceability.ts` (`[wf-c2]`, `[wf-c4]`, `[wf-c11]` gate) and the fixture runner.
7. `verification-gates.json` (criterion 4). Run section 7 until green; commit once: `feat: add the wireframe prep, assembly and traceability scripts`. No co-author line.

Advisory size: about 9 files, under 50 turns. If you near your budget, commit what passes and report what remains.

## 7. Commands

- `akrogon run-check --name u2-stage6 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 6"`
- `akrogon run-check --name u2-stage5 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 5"`
- `akrogon run-check --name u2-reader -- bun test --isolate ./.claude/skills/_shared/libraries/wireframe/wireframe.test.ts`
- `akrogon run-check --name u2-contracts -- bun run contracts:verify`
- `akrogon run-check --name u2-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold on your commit (stage 6 red only on the recorded cases listed in criterion 1). Cite each `check <label>: <exit> <path>` line with a short excerpt listing the stage 6 pass and fail names.

Return the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
