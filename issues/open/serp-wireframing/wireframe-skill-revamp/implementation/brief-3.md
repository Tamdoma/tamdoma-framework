# Brief 3: U3 wireframe skill prose

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-skill-revamp-u3` (detached at lane HEAD 8c0d6b1c57). Wave 1, parallel with U1 (shared reader). No prerequisites, no shared test resource. Later units: U2 writes the scripts and gates file this prose names, U4 edits blueprints.

## 1. Goal

Rewrite the agent docs of `arch-create-wireframe` and `arch-template-build-batch` for the three-phase evidence flow: prep writes route facts and unit inputs by script, batch workers write one topic card per read, finalize pools cards into stems, assembles briefs by script and runs the traceability gate. Remove the old competitor research. Plan decisions: D1-D27 as prose, mainly D2, D3, D4, D6, D7, D8, D9, D10, D14-D18, D20-D23, D26, D27, and IN2, IN4, IN5.

## 2. Acceptance criteria

1. No file under `.claude/skills/arch-create-wireframe/` except `scripts/` and `test/`, and no file under `.claude/skills/arch-template-build-batch/`, holds any of: `WebSearch`, `ia-sections.yaml`, `_section-research.yaml`, `ia_extraction`, `ia_gap`, `max_competitors_per_template`, `max_total_research_pages`, `page-section-intelligence`, `research_status`, `domain_only`, `domain-only`, `must_include`, `banned_topics` (stage 6 `[wf-c9]`, `[wf-c12]`; U2 clears `scripts/` and `test/`).
2. `research/page-section-intelligence.md`, `extraction/ia-deliverable.md`, `prep/compute-template-batches.md`, `patterns/section-referencing.md` are deleted. New: `prep/plan-units.md`, `finalize/pool-stems.md`, `patterns/topic-card.md`. Rewritten: `finalize/section-traceability.md`, `finalize/wireframe-merge.md` (IN4), `definition/section-skeleton.md` (degraded path, tier `default` only), `targeted/apply-change.md` if it names removed parts.
3. SKILL.md frontmatter: no WebSearch in `tools`/`allowed-tools`; inputs drop `industry`, `niche`, `max_competitors_per_template`, `max_total_research_pages`, and add typed `path` inputs `page_plan_path`, `evidence_path`, `business_data_path`, `competition_report_path`, `competitor_marks_path`; `routes`: `default`, `prep: [prep/plan-units]`, `finalize: [finalize/pool-stems, finalize/section-traceability, finalize/wireframe-merge]`, `targeted: [targeted/apply-change]`; `unit_execution.allowed_prep: ["prep/plan-units"]`; `context_loading` and the Subroutines table list exactly the subroutine files that exist; the halt list includes `OVERRIDE_STALE`.
4. `arch-template-build-batch/SKILL.md` frontmatter `batch:` is `units: {read-card: patterns/topic-card}`, `reads: {create: [spec_path], review: [spec_path, path], repair: [spec_path, path]}` (IN2); its body says the unit writes one card YAML.
5. `libraries/section-patterns.md` gains a table row for `local-area` (contract: nearby towns, neighbourhoods, landmarks and local market content, D17), a "Fixed homepage list" section (D27: `hero`, `services-grid`, `trust-signals`, `service-area-map`, the order write-content `core-homepage.md` writes today; that file is not edited), and a closed `blocks` vocabulary as a bullet list under a `## Blocks` heading, never a table (IN5), with the table/steps/FAQ rules.
6. `bun run contracts:verify`, `bun run skills:scan` and `bun run sections:scan` exit 0.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/plan.md` sections Decisions, Interfaces, Implementation notes (the shapes and script CLIs your prose names; copy them, do not invent others)
- `.claude/skills/arch-create-wireframe/` whole (current SKILL.md, kit, subroutines, libraries)
- `.claude/skills/arch-template-build-batch/SKILL.md`
- Pattern to copy for a three-phase skill: `.claude/skills/write-satellite-content/SKILL.md` and `write-satellite-batch/SKILL.md` (prep route with gates, `reads: create: [spec_path]`)
- `.claude/workflow/orchestrator/parallel.md` ("Every parallelizable blueprint phase is three phases", selected-page rewrite, `batch-lane.ts reconcile`)
- `.claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts` header and `count-topics.ts` (existing evidence scripts and digest shape)

## 4. Change list and interfaces

Owned paths: `arch-create-wireframe/SKILL.md`, `kit/*`, `subroutines/**`, `libraries/*`, and `arch-template-build-batch/**`. Nothing else.

What the prose must state (copy names exactly; `E` = evidence dir, `W` = wireframes output dir):

- Phases (D1): `wireframing-prep` (route `prep`), `wireframing` (batch, `arch-template-build-batch`), `wireframing-finalize` (route `finalize`), checkpoint false. Route `default` runs prep, the units inline, then finalize.
- Prep (`prep/plan-units.md`, D3, D4, D10): run `bun .claude/skills/arch-create-wireframe/scripts/plan-units.ts --plan <page_plan_path> --ia <ia_path> --competition <competition run dir> --business <business_data_path> --deliverables <dir> --project <p> --specs <unit-specs dir>`. It writes `E/route-facts.yaml`, `E/units/<read>.yaml`, the manifest and `_batch-assignments.yaml`. Then the blocking prep gate `prep-evidence` (`check-prep.ts`) runs through `run-verification-gates.ts --handoff`. `THIN_READ` and `DISCLOSURE_TEXT_MISSING` lines become residue: `fix` = targeted re-read through the competition skill, then rerun prep; `good enough` = accepted, the page gets a facts-only brief. CAPTCHA-skipped, unread and read-less pages are facts-only, never residue. `OVERRIDE_STALE` halts.
- Unit (`patterns/topic-card.md`, D2, D6, D23): the worker reads its unit spec `E/units/<read>.yaml` (`read`, `routes`, `services`, `locks`, `card`, `digests`) and writes `E/cards/<read>.yaml`: `{read, topics: [{topic, service?, heading_ids, heading_directive?, resolution_brief, required_topics: [text]}]}`. One topic per distinct subject found in the digest headings, cited by opaque heading ids; one topic per lock whose text is the lock key exactly. `resolution_brief` opens with the first-sentence answer. No position, rank or competitor name; no copied competitor text (the gate refuses any 50-character match, D13). Strict keys: an unknown key fails assembly.
- Finalize (`finalize/pool-stems.md`, D8): run `pool-cards.ts --evidence E`, then `count-topics.ts` (existing), then the model writes one sidecar per stem `W/_section-source-map/<stem>.yaml` `{stem, template_type, base_stem?, routes, blocks, sections: [{id, source_tier, source_name, topics, resolution_brief}], omission_waivers: [...]}`, then `assemble-wireframes.ts --evidence E --wireframes W --business <dir>` writes stem lists, stem briefs and page briefs. The model never writes briefs or stem lists itself. Stem rules (D5): `/` is `home`; CUSTOM uses its route key; geo pages use the parent's stem; other types use `BASE_STEMS` in `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (the contracts table becomes a pointer to it, D5). Split stems `<base>-<suffix>` declare `base_stem`; a page brief never adds or drops a section.
- Gate (`finalize/section-traceability.md`, D9, D12, D16): run `verify-section-traceability.ts --wireframes W --evidence E --business <dir> [--json]`; list its codes from plan Interfaces, with `OVERRIDE_STALE` and `TRUST_FACT_GAP` (report unless cited).
- Contracts (`kit/contracts.md`): tiers `consensus | rare | lock | client_fact | default | operator`; brief schema (D23 and plan `PageBrief`/`StemBrief`/`SectionEntry`); card, sidecar, waivers (`lock` tier with `read` and four counts; `client_fact` with `ref`); lock outcomes (D7); hero rule (D15, no `heading_directive` on `^hero(-|$)`); word ceiling (D14); local-area rule (D17); geo evidence with `borrowed_from` (D18); route key (D19); overrides file `W/overrides.yaml` and its shape and checks (D20); strict keys and the `rerun wireframing` message (D21); facts-only brief line including borrowed bans (`reason: punished`, `borrowed: true`, counts `{banning_pages, read_pages}`, more than half of the stem's read pages). Home always gets a stem (homepage exclusion removed).
- `kit/process-wireframing.md`, `kit/quickref.md`, `kit/wireframe-template.md`: rewrite to match. Public stem list format and section markers unchanged.

## 5. Do-not, reasons and exceptions

- Do not edit any test file (`*.test.ts`, `test/`, `tests/`, `fixtures/`), including `.claude/hooks/tests/context-loading-coverage.md` and `validate-handoff-schema.test.ts`. If your change turns one red, list it with the failing output in your report; A edits it (IN1).
- Do not edit `scripts/`, `data/`, `test/`, `verification-gates.json` (U2), blueprints or `skill-dependencies.yaml` (U4), the shared reader (U1), or write-content files (`core-homepage.md` belongs to wireframe-readers-move). Overlap breaks the cherry-pick.
- Do not invent script flags, file shapes or codes beyond section 4 and plan Interfaces. A gap is a mismatch returned to A.
- Do not add analogies, history notes or "previously" text; docs describe the current state.

Reasons and exceptions: tests are locked; other units own those paths; invented interfaces drift from the scripts U2 builds against the plan. The only exception is a revised brief from A.

## 6. Ordered steps

1. Run `bun install --frozen-lockfile --backend=copyfile`. Read section 3.
2. Delete the four subroutines (criterion 2). Write `prep/plan-units.md`, `patterns/topic-card.md`, `finalize/pool-stems.md`; rewrite the other subroutines.
3. Rewrite SKILL.md (criterion 3) and the batch SKILL.md (criterion 4).
4. Rewrite `kit/*` (section 4 list).
5. Edit `libraries/*` (criterion 5).
6. Run the grep from criterion 1 over the owned paths; it must print nothing.
7. Run section 7. Also run, read-only, `bun test --isolate` on `.claude/hooks/tests/validate-handoff-schema.test.ts`, `skill-registry.test.ts`, `unit-execution-lanes.test.ts`, `context-paging-walk.test.ts`, `batch-size-fit.test.ts` and report any red with its cause.
8. Commit once: `docs: rewrite the wireframe skill for the evidence flow`. No co-author line.

Advisory size: about 16 files, under 60 turns.

## 7. Commands

- `akrogon run-check --name u3-contracts -- bun run contracts:verify`
- `akrogon run-check --name u3-skills-scan -- bun run skills:scan`
- `akrogon run-check --name u3-sections-scan -- bun run sections:scan`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold on your commit. Cite each `check <label>: <exit> <path>` line, the empty grep output, and the read-only test results.

Return the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
