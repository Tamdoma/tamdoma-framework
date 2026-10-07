---
slot: C
fork: checks
round: blind-notes
date: 2026-10-07
---

# Checks fork notes (slot C)

Frame: checks are sensors on S3 page copy. Today's sensors measure form (humanizer density, paragraph rhythm, depth floors, jargon list) and feed L3, the gate-repair cost loop, through `advance-phase.ts:385-388`, which refuses to advance while `repairs.json` lists units. The sensors the operator wants (sense, truth, voice) do not exist. The consumer's last run shows the shape: zero violations, three depth advisories, and a gate handoff id ending `round2-quality-gate-r2`, so the phase ran twice and caught nothing a reader would care about (consumer `deliverables/testing/content-quality/archival-aesthetics/report.md:7-13`).

## Q1 Delete or strip the phase

- **Q1-P pick: delete `content-quality-check`, keep the runner as a script inside `content-writing-verify`.** test-verify already owns the writing gate (`local-business-website.md:50-55`, route `writing` at `test-verify/SKILL.md:98-100`) and already writes a repairs mapping to write-batch. The three kept scripts (render-ready, proper-noun, structure) run as one more step of `verify/content-writing-coverage`. One phase, one gate, one repairs file per run. Cost removed: one skill dispatch (opus, `test-content-quality/SKILL.md:7-8`), one handoff, one `repairs.json` resolution in advance-phase, and one extra L3 round whenever the gate fails.
- **Q1-R1 rejected: keep stripped.** Keeps a phase whose only remaining job is three scripts test-verify can call. Every extra gate is an L3 entry point.
- **Q1-E what breaks.** `phase-decomposition-rules.test.ts:149-172` pins the phase and its skill; `:227-232` pins checkpoint false; `blueprint-checkpoint-cadence.test.ts` unaffected (not a checkpoint). `workflow/patterns.md:82-84` describes the phase with checkpoint true, wrong today, deleted with it. gate-run-receipts criterion 4 (`issues/open/repair-owners/gate-run-receipts/brief.md:13`) says content-quality keeps resolving through `report_dir`; deleting the phase removes a reader, it does not change one, so that lock needs an amendment note, not a code change. Fixtures under `test-content-quality/test/fixtures/` move with the scripts. cast-draft-changelog uses the humanizer wrapper on its own (`cast-draft-changelog/scripts/humanizer-wrapper.ts`), untouched.
- **Q1-X pitfall.** The humanizer and paragraph rule families (`humanizer-validator/INDEX.md:12-23`: banned-words, formulaic-sentences, promotional-tone, hedging, paragraph-structure) are the older-model constraints. They go with the phase, not into test-verify. `paragraph-structure.yaml:7 contract_source` points at the deleted `paragraph-validation.md` (map F11), so delete the rule file too or `validators:rule-consistency` fails.

## Q2 Per check

- **Q2-1 methodology-word (`meta-jargon`) with its prep pair: remove both.** The list is six industry terms (`_shared/constants/meta-jargon-prohibitions.json:3`). The prep rule at `extract-unit-specs.md:117,308,398` restates USPs as benefits. A model writing from owner copy and VOC does not put "SERP" on a page. No consumer reads the result except the gate.
- **Q2-2 title contains primary keyword: keep, already owned by test-verify** (`content-writing-coverage.md:51,58`, `WRITE_TITLE_KEYWORD_MISSING`). Consumer: `BaseLayout.astro` renders the title. It is a binding check, not a style rule, and leaves when the SEO framework arrives.
- **Q2-3 meta 160: move to the SEO framework.** It is a Google display fact, not a copy rule. Until then test-verify can carry it as one line beside Q2-2. Consumer: the same layout.
- **Q2-4 depth floors: remove.** Advisory only (`content-depth-core.ts:137-150`), nobody reads advisories, and the consumer's three advisories were a 404 page under a contact-page constant (`report.md:22`).
- **Q2-5 proper-noun: keep, move into test-verify.** `proper-noun-consistency` already sits in the writing route (`test-verify/SKILL.md:100`); fold `proper-noun-core.ts` under it. Consumer: hero-role-fields criterion 4 and the client, who sees names and credentials.
- **Q2-6 structure (frontmatter page_type/slug/route, section markers, heading roles, METADATA delimiter): keep in test-verify.** Consumers: dev-build-astro data extraction, design-create-mockup content pairing, mockup-refine write-back (`whole-skill-mockup-refine.md:173-178`). Map F10 lists them.
- **Q2-7 render-ready: keep.** It is five authoring-label prefixes (`render-ready-prohibitions.json:3-9`). Consumer: the built page. One script line.
- **Q2-8 coverage: keep, unchanged** (`content-writing-coverage.md:47-56`). Consumer: IA sections to the wireframe.

## Q3 What catches nonsense and false claims

- **Q3-P pick: one site-level read in `content-writing-finalize`, using the writer's own brief, before any gate.** write-content finalize already runs after the batch (`local-business-website.md:45-49`). It reads every page once against the brief, voice.md, approved copy and the fact pool, and produces a short findings list: nonsense, claims without a record, voice breaks. Findings go to Handoff Notes for the operator. They do not enter `repairs.json`, so advance-phase never loops on them (`advance-phase.ts:385-388` reads only the gate's repairs file). The operator decides whether to rewrite, through the parallel rewrite-round issue (scope 3a). Cost bound: one read per site per run, pages times one pass, no second round inside the framework.
- **Q3-R1 rejected: align `test-audit-deliverable` writing.md to the brief.** That skill is in no blueprint (grep of `workspaces/*/blueprints` finds no dispatch) and its writing rules are the retired principles (8 hits for Citation Nugget, Entity Anchoring, Vectorized CTAs, 45 words in `test-audit-deliverable/libraries/rules/writing.md`, 144 lines). Delete the file under scope 2a. Aligning it adds a second reader of the brief that diverges again (map P10).
- **Q3-R2 rejected: a second gate with a model reader that writes repairs.** That is L3 with a more expensive sensor.
- **Q3-E practitioner.** Copyhackers "7 sweeps" (Chris Silvestri, read 2026-10-07, https://copyhackers.com/ai-prompt/how-to-use-chatgpt-to-edit/): clarity, voice and tone, so what, prove it ("everything we claim is clearly supported with evidence or proof"), specificity, emotion, zero-risk. It is a reader's pass over whole copy, not a word filter. Sweeps 1, 2 and 4 are the site-level read. Search for a practitioner piece on reviewing AI-written conversion copy specifically found only prompt collections, nothing primary.
- **Q3-X pitfalls.** The read grows a checklist: bound it to the three questions (does it make sense, is each claim in a record, does it sound like the owner). The read runs before the fact-pool script exists: then it checks claims against the folder, which is what L5 needs anyway.

## Q4 Research file and empty-VOC rule

- **Q4-P.** Two script checks at the research skill's own exit, not in a gate: every entry has URL, date, source tag and bucket; the file's recorded offer and audience match the folder. One writing-side check in prep: when `voc/research.md` has zero entries, prep halts for the operator (voice-voc 2a). No check compares copy against the research file: VOC is a source, not a target.
- **Q4-X.** A "VOC coverage" metric would be L1 again. Do not add one.

## Q5 Lifetime pitfalls and misses

- **Q5-1.** Deleting the phase without the pinned tests (P3) ships a red suite; derive the phase list from YAML in the same change.
- **Q5-2.** Satellite and changelog lanes keep humanizer by reference (`cast-draft-changelog/SKILL.md`); scope 1a removes satellite tic lists, changelog is out of scope and stays.
- **Q5-3.** The question set misses who reads the site-level findings. Without a named reader they are another unread advisory. The owner is the operator at the next checkpoint (`lens-client-review`), stated in the blueprint.
- **Q5-4.** `placeholder-binding-scope` keeps the phrase list; render-ready prefixes are a different list and must not merge into it.
