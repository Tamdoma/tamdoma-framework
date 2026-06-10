# Implementation Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/open/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/open/pr-blueprint-phasing/03-deliverable-production/10p-pr-journalist-pitch/`

## Inherited Intent Snapshot

Requested change: Implement the journalist-pitch markdown phase per the synthesized planning brief: paired script gates, two-zone template expansion, personalization token contract, PHASE 20 mold, checkpoint-6 presentation.

Execution outcome sought: Approved campaign materials become one concise, data-led, personalization-ready outreach pitch at `seo/deliverables/pr/{client_slug}-journalist-pitch-mm-dd-yyyy.md`, produced and verified by deterministic script gates matching the press-release execution precedent.

Why this implementation matters now: The PR campaign needs outreach copy to convert research into media opportunities; this is the last copy deliverable before the recording phase.

Constraints and exclusions: No outreach emails sent. No media list, journalist names, outlet names, or contact artifacts anywhere. No backlink or coverage-promise language. No PR-domain writer skill; `browser-core` stays the phase lane. No schema version bump; no parallel best-practice note — the `digital-pr-angles` library is the binding methodology source.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse the proven press-release gate mechanics (prompt dispatch, fenced-block normalization, QA gating, placeholder scanning, run-date reuse, frontmatter stripping, shell-out tests) rather than copying press-release affordances the markdown-only pitch does not need (no print template, no PDF render, no `pdftotext` lane).

Execution trigger: Start after the press-release and research-article phases are approved; the drafting gate hard-fails until their runtime artifacts exist (PCC-DLPR-007 upstream surfaces).

## Implementation Scope

- Expand `templates/runtime-pack/journalist-pitch.md` body-internal with the two-zone scaffold; frontmatter and `_schema_version: "1.0.0"` untouched.
- Add `scripts/journalist-pitch-draft.mjs` (drafting gate) and `scripts/journalist-pitch-deliverables.mjs` (deliverable gate) beside the press-release scripts.
- Add `tests/journalist-pitch-scripts.test.mjs` covering every assertion lane.
- Register both scripts and the test file in the workspace `README.md` artifacts table; record the template-body migration note.
- Flip the three `10p` provenance rows in the `digital-pr-angles` library `INDEX.md` to merged status as the final bookkeeping step.

## Non-Goals

- No edits to merged press-release scripts, tests, or schemas.
- No shared helper module extraction; the new scripts self-contain the small markdown-artifact helpers per the established duplication pattern.
- No dedicated journalist-pitch frontmatter schema.
- No PDF/render lane, no styling provenance, no print template.
- No name-detection heuristics beyond structural bans; full proper-noun review stays a checkpoint-6 operator concern.

## Deliverables

- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md` — expanded body, unchanged frontmatter.
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-draft.mjs` — drafting gate.
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-deliverables.mjs` — deliverable gate writing the hard deliverable plus `journalist-pitch-notes.json`.
- `.claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs` — regression coverage.
- Updated `.claude/workspaces/seo/data-led-pr-campaign/README.md` — artifacts-table rows and migration note.
- Updated `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` — three `10p` rows flipped to merged wording.

## Judge Synthesis

Both consultants converged on the architecture end to end: stale seed brief superseded, body-internal template expansion, paired script gates beside the press-release pair, exact `status: approved` QA gating, single-fenced-block normalization, revision-request lane, 3–5 subject lines, 100–200 word band, mustache-token validation, structural outreach bans, focused shell-out tests. The rebuttal forks resolved as follows:

- **Deliverables script (resolved — unconditional).** Codex's "only if implementation wants a separate promotion boundary" under-implements planning Decision 7, which binds checkpoint 6, PCC-DLPR-008, and PCC-DLPR-012 to this phase; the host precedent carries exactly those obligations in the deliverable gate's notes JSON. The script and `journalist-pitch-notes.json` are required deliverables.
- **Supporting Links substructure (merged).** Claude's `###` subsection encoding is adopted as the mechanism — without addressable sections no operator row (including Codex's own legend check) is deterministically assertable, and the press-release gate already proves out ordered-subsection parsing. Codex's no-synthetic-rows objection is adopted as the policy: only Assets, Beat Hooks, and Personalization Fields are required (each backed by acceptance criteria or handoff semantics); the other five subsections are optional but must use the canonical name and relative order when present, empty subsections are rejected, and unknown subsection names fail.
- **Evidence-forward subject line (merged).** Claude's numeric-claim proxy is the primary check; Codex is right that data-led evidence can be non-numeric, so the deterministic gate accepts either a corpus-verified numeric claim or a subject line meeting the QA token-alignment threshold against approved findings. Every digit-bearing subject line gets numeric-claim support checks regardless.
- **Legend parity (resolved — bidirectional, with Codex's framing).** Exact two-way parity is adopted with the legend explicitly defined as "used fields only" — the condition Codex itself set for accepting exact parity. Tokens are zone-restricted to `## Subject Line` and `## Pitch` per planning Decision 4.
- **Library INDEX flip (merged).** It stays on this leaf's checklist — the library maps JT01–JT09, journalist filters, and pitch output format to `10p`, so the reconciliation must become visible in the provenance trail — but as the final post-verification bookkeeping step that does not gate the script/template/test work, per Codex's ordering objection.
- **Mirroring posture (Codex framing adopted).** "Reuse the proven mechanics" replaces "mirror exactly": the pitch deliverable is markdown-only, so the press-release pair's render lane is explicitly out of scope.
- **Header-schema validation (Codex stance adopted, tension recorded).** See `## Doc/Code Tensions`.

## Risks

- **Over-rigid checks vs ChatGPT variance.** Structure is enforced exactly (headings, counts, label bans); content tolerantly (reuse the press-release token-alignment thresholds, do not invent tighter ones).
- **Word-band drift.** One counting function shared by gate and tests: whitespace-separated words in `## Pitch` after collapsing each `{{token}}` to one word and stripping link URLs.
- **Sibling-phase coupling.** The gate fails until press-release and research-article runtime artifacts exist; correct per the execution trigger, but error messages must name the missing input, not imply a pitch defect.
- **Prompt bloat.** The molded PHASE 20 steer is instruction lines, not pasted library prose; follow the press-release prompt budget.
- **Beat-hook leakage.** The gate rejects email addresses and URLs inside Beat Hooks; the steer demands beat-category labels only; the hard name ban lives in prompt text; full name detection stays at checkpoint 6.
- **Helper duplication debt.** A third and fourth script copying `readMarkdownArtifact`/`extractSection` is accepted consciously to match the host pattern; consolidation is a separate refactor issue if a fifth script appears.

## Ordered Execution Structure

### Workstream 1: Template expansion

- [ ] Expand `templates/runtime-pack/journalist-pitch.md` body under the existing three headings: 3–5 item subject-line list scaffold; one label-free prose pitch scaffold (`<FILL: ...>` guidance only); `## Supporting Links` scaffolding the eight `###` subsections in canonical order — Assets, Data Table, Visual Offer, Spokesperson, Caveat, Follow-Up, Beat Hooks, Personalization Fields.
- [ ] Frontmatter byte-identical in shape; `_schema_version` stays `1.0.0`; templates remain exempt from placeholder scans.

### Workstream 2: Drafting gate — `scripts/journalist-pitch-draft.mjs`

- [ ] CLI: require `--runtime-root <path>` and `--draft-markdown <path>`; optional `--browser-core`, `--chatgpt-target`, `--prompt-output` matching the press-release flag inventory. With `--chatgpt-target`, compose and send the prompt through `browser-core type` and exit with a `prompt_sent` note; without it, validate the operator-saved raw markdown and write the runtime artifact.
- [ ] Input boundary: require `business-context.md`, `selected-angle.md`, `research-bundle.md`, `research-qa.md`, plus `press-release.md` and `research-article.md` for campaign-consistency checks only (PCC-DLPR-007). Hard-fail naming any missing input.
- [ ] QA gate: `research-qa.md` frontmatter `status` exactly `approved`; enum is `approved`/`revise`/`blocked`, no proxy values.
- [ ] Prompt = the PHASE 20 mold: one primary pitch of 100–200 words; 3–5 subject lines with at least one plain and evidence-forward; story-first lead with the client as credible research source only; why-now hook; beat-fit line; strongest QA-approved data point; CTA as flowing prose; bounded beat-category hooks (category labels only); non-conflicting PHASE 20 fields (lead finding, suggested visual, expert quote offer, data table, caveat, spokesperson) routed to Supporting Links subsections; items 12–14 and PHASE 21 outlet wording rewritten to beat-category labels; explicit cap so ChatGPT cannot regress to a pitch matrix; hard ban on journalist names, outlet names, contacts, and targeting artifacts; reader-trigger and expert-lens framing as drafting guidance, not body labels.
- [ ] Revision-request lane verbatim from the press-release prompt: on a research gap ChatGPT outputs `REVISION REQUEST:`; the script persists `journalist-pitch-revision-request.md` and fails.
- [ ] Normalization: exactly one fenced markdown block; reject matrix-style multi-pitch output, extra top-level deliverable types, and `# Press Release` / `# Research Article` headings.
- [ ] Shape assertions (two-zone): `# Journalist Pitch`; `## Subject Line` with 3–5 list items; `## Pitch` as label-free prose (no `###` headings, no `**Label:**` rows, no tables); `## Supporting Links` containing Assets, Beat Hooks, and Personalization Fields as required `###` subsections, the optional five (Data Table, Visual Offer, Spokesperson, Caveat, Follow-Up) only under their canonical names in canonical relative order, no empty subsections, unknown subsection names fatal.
- [ ] Content assertions: 100–200 word band via the single counting function; at least one evidence-bound subject line (corpus-verified numeric claim, or QA token-alignment threshold met against approved findings); numeric-claim support against the corpus for every digit-bearing claim; selected-angle continuity and QA token alignment at the press-release thresholds; spam-language scan (backlink, link-building, guest-post, guaranteed-coverage phrasing); strongest-data-point consistency check against the press-release or research-article body.
- [ ] Token contract: every `{{...}}` occurrence must be lowercase-kebab; tokens allowed only under `## Subject Line` and `## Pitch`; the Personalization Fields legend enumerates exactly the used token set (used fields only, parity both directions); shared placeholder scanner stays binding and unchanged — all-caps bracketed tokens remain fatal.
- [ ] Runtime write: template frontmatter spread; `status: draft`; `source_inputs` listing all six consumed paths; `handoff_notes` with selected-angle and research-qa sha256 digests; `client_slug`/`run_id` from `research-qa.md`; `produced_by_phase: pr-journalist-pitch`; `consumed_research_qa`; `placeholder_scan: clear`; `deliverable_run_date` recorded at draft time.

### Workstream 3: Deliverable gate — `scripts/journalist-pitch-deliverables.mjs`

- [ ] Re-verify `research-qa.md` `status: approved`.
- [ ] Resolve the run date from runtime `deliverable_run_date`; fail on any `--run-date` or existing-notes mismatch exactly like `resolveRunDate`.
- [ ] Re-run the placeholder scan on the runtime artifact and the rendered deliverable body.
- [ ] Write the body frontmatter-stripped to `seo/deliverables/pr/{client_slug}-journalist-pitch-mm-dd-yyyy.md`.
- [ ] Write `journalist-pitch-notes.json` with checkpoint `{number: 6, phase: pr-journalist-pitch, requires_operator_approval: true}`, handoff `{id: PCC-DLPR-008, consumer: pr-browser-core-recording}`, final-review barrier `{id: PCC-DLPR-012}`, and a verification block; the notes name the deliverable path, the personalization legend tokens, and the consumed QA reference — this file is the checkpoint-6 presentation surface.

### Workstream 4: Tests — `tests/journalist-pitch-scripts.test.mjs`

- [ ] Fixture runtime pack; prompt mode writes/sends the correct next-step JSON without a real browser.
- [ ] Rejection lanes: non-fenced output; missing headings; matrix-style output; QA status other than `approved`; missing required input (error names the input); subject-line count out of band; labeled rows inside `## Pitch`; missing required Supporting Links subsection; empty or unknown subsection; word-band failure; unsupported numeric claim; no evidence-bound subject line; token outside the send-ready zones; legend parity failure in each direction; uppercase or non-kebab token; all-caps bracket token fatal; spam-language rejection; email/URL inside Beat Hooks; consistency-check failure.
- [ ] Acceptance lanes: valid draft writes the runtime artifact with full frontmatter; revision-request branch persists the request file and fails.
- [ ] Deliverable lanes: hard deliverable named exactly `{client_slug}-journalist-pitch-mm-dd-yyyy.md`, frontmatter-stripped; run-date reuse; run-date mismatch failure; notes JSON carries the checkpoint/handoff/barrier/verification blocks.

### Workstream 5: Registration

- [ ] `README.md`: artifacts-table rows for both scripts and the test file; template-body migration note in the existing schema-notes style (body scaffolding expanded under unchanged headings, shared header version unchanged, existing artifacts unaffected).

### Workstream 6: Library bookkeeping (final, non-blocking)

- [ ] After Workstreams 1–5 verify clean, flip the three `10p` provenance rows in `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` (JT01–JT09 triggers; journalist filters + pitch output format; the `10p` share of §7 proof patterns) from open-leaf to merged wording per the `05s` row precedent. This step does not gate the runtime delivery path.

## Regression Checklist

- [ ] Press-release scripts and tests untouched and still passing.
- [ ] No edits to `schemas/`; `runtime-artifact-header.schema.json` unchanged.
- [ ] Shared placeholder scanner unchanged; `PLACEHOLDER_PATTERN` still does not match mustache tokens.
- [ ] No new skill, no orchestrator change, no `force_load` of the library.
- [ ] No media-list, outlet-targeting, journalist-name, or contact surface anywhere in template, prompt, scripts, or outputs.
- [ ] Pitch does not promise coverage or links; spam-language scan covers the seed brief's banned phrasing.
- [ ] `seo/deliverables/pr/` receives only the hard deliverable; no runtime state written there.

## Verification

- [ ] End-to-end on a fixture pack: draft gate → runtime artifact → deliverable gate → hard deliverable + notes JSON; placeholder scan clear on both outputs.
- [ ] Full journalist-pitch test file passes; press-release test file still passes.
- [ ] Runtime artifact carries every required phase field (`produced_by_phase`, `consumed_research_qa`, `placeholder_scan`, `deliverable_run_date`) asserted directly by the gate and tests.

## Rollout Notes

This blueprint version stops at the pitch file; media-list building remains out of scope. The template-body expansion is forward-compatible: existing runtime packs are unaffected because the schema constrains frontmatter only and the body change ships with a migration note. No lifecycle or hook surfaces are touched, so `bun issues/.scripts/lifecycle.ts --self-test` is not required.

## Done Means

- All six deliverables exist; every Workstream 1–5 checklist item is checked; Workstream 6 bookkeeping is flipped.
- Fixture end-to-end run is clean; both test files pass.
- Checkpoint-6 notes JSON presents the deliverable path, legend, and QA reference for operator approval.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs`
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md` (series source artifact)

## Doc/Code Tensions

- Planning Workstream 5 says the runtime artifact "validates against the shared header contract," but the live `runtime-artifact-header.schema.json` root declares `additionalProperties: false` over exactly seven base properties, so a frontmatter carrying `consumed_research_qa`, `placeholder_scan`, and `deliverable_run_date` can never pass strict root validation. Resolved contract: follow the established template/frontmatter precedent — the runtime-pack template itself already carries these extended fields — and assert the required phase fields directly in the gate and tests; no dedicated journalist-pitch schema (`.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`).
- The seeded implementation brief anchored a nonexistent `write-draft-pr-campaign` skill, the unprefixed `journalist-pitch-mm-dd-yyyy.md` filename, and a "public best-practice summary" deliverable. Resolved contract: the planning synthesis governs — `browser-core` lane, client-prefixed deliverable name, `digital-pr-angles` library as the methodology source (already recorded in the planning brief's tensions; restated here because this rewrite supersedes that seed scope).

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-10: Implementation synthesis: merged both independent positions plus both rebuttal addendums into this execution brief. Forks resolved: deliverables script unconditional with notes JSON as the checkpoint surface; `###` subsection encoding with required/optional split (no synthetic rows); evidence-bound subject-line check accepting numeric or token-aligned evidence; bidirectional legend parity scoped to used fields with zone restriction; INDEX flip kept on the leaf as final non-blocking bookkeeping; reuse-the-mechanics posture; header-schema tension recorded. State advances `I-draft` → `I-synth` pending operator approval to execute.
