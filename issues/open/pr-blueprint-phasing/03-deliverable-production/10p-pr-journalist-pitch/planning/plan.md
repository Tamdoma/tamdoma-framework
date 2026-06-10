# Planning Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/pr-blueprint-phasing/03-deliverable-production/10p-pr-journalist-pitch/`

## User Intent Snapshot

Requested change: Plan the journalist pitch phase that uses ChatGPT to write a pitch for outreach after researching public best practices and case studies.

Outcome sought: A raw markdown journalist pitch deliverable that is concise, personalized-ready, data-led, and practical for SEO/digital PR outreach.

Why this matters now: The operator wants the PR workflow to end with outreach copy, not just a press release and article.

Constraints and exclusions: Save as `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md` per the merged artifact contract. The shared `digital-pr-angles` library is the binding best-practice source. Media-list building is excluded from this blueprint version.

Decision trigger: The plan is ready when implementation has a pitch structure, best-practice evidence, and approval checkpoint.

## Scope

- Reconcile the source prompt's PHASE 20 pitch material into the merged one-pitch shape under library precedence (mold, don't destroy).
- Expand the runtime-pack `journalist-pitch.md` template body-internal with the two-zone pitch structure; no schema version bump.
- Define the personalization token contract so deliberate customization fields coexist with `placeholder_scan: clear`.
- Specify the drafting steer `browser-core` composes for ChatGPT: QA gate, input boundary, pitch-content requirements, exclusion rewrites.
- Specify content and binary verification plus the checkpoint 6 presentation.

## Non-Goals

- Do not send outreach emails.
- Do not scrape journalist contact databases.
- Do not promise backlinks or coverage.
- Do not create a media list, media database, journalist prospect list, or outlet targeting spreadsheet.
- Do not create a PR-domain writer skill (`write-draft-pr-campaign` or any variant); `browser-core` stays the phase lane.
- Do not author a parallel best-practice note; the shared library is the durable methodology encode.

## Deliverables

- `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md` — the runtime `journalist-pitch.md` body, frontmatter-stripped; `mm-dd-yyyy` derives from the one recorded run date in the runtime pack, not the write clock.
- Runtime artifact `journalist-pitch.md` under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` with shared frontmatter plus `consumed_research_qa` and `placeholder_scan: clear`.
- Updated runtime-pack template `templates/runtime-pack/journalist-pitch.md` (body-internal scaffolding, migration note, `_schema_version` stays `1.0.0`).

## Inputs Reviewed

- Both consultant positions plus two rebuttal rounds each (`planning/claude.md`, `planning/codex.md`).
- Merged blueprint manifest, artifact contract, runtime-pack template, schemas (see `## Grounding Anchors`).
- `digital-pr-angles` library pitch slice: JT01–JT09 journalist triggers, journalist filters, pitch output format, §7 proof patterns.
- Source prompt PHASE 20 (15-audience × 10-field pitch matrix) and PHASE 21 outlet wording.
- Background only (superseded as binding sources by the library): Muck Rack pitch checklist, Prowly media-pitch examples and trade-media guidance, Cision pitching tips, Axios summary of Cision journalist data preferences.

## Findings

- The merged manifest already binds `pr-journalist-pitch` to `browser-core` with `checkpoint: true` and scope `journalist-pitch`; user checkpoint 6 approves the pitch deliverable; handoff PCC-DLPR-007 supplies press-release and research-article outputs, PCC-DLPR-008 gates the recording phase, PCC-DLPR-012 is the final-review barrier (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- The artifact contract fixes the runtime artifact frontmatter (`consumed_research_qa`, `placeholder_scan: clear`) and the client-prefixed hard deliverable name (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- The runtime-pack template carries a minimal three-heading body — `## Subject Line`, `## Pitch`, `## Supporting Links` — under schema `1.0.0`; the schema constrains frontmatter only, so richer body structure needs no version bump (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`).
- Library evidence (JT09, Fractl publisher survey) sets the pitch band at 100–200 words with the subject line as the decisive open factor; JT01/JT07 make beat fit and localizable hooks real pickup multipliers; JT02 evidence says 56% of publishers decline overly promotional pitches (`.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`).
- The source prompt's PHASE 20 demands per-audience pitches for 15 audience types with outlet-targeting items 12–14; that conflicts with JT09 brevity, the single-pitch deliverable contract, and the media-list exclusion, so it must be explicitly molded (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`).
- The shared placeholder scanner flags bracketed all-caps tokens via `\[[A-Z][A-Z0-9\s_-]*\]`, so all-caps personalization fields can never honestly pass `placeholder_scan: clear` (`.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`).

## Judge Synthesis

Both consultants converged on every structural decision; two debate rounds resolved the remaining forks without an operator call.

- **Body shape (resolved):** Codex's repeatability argument wins on encoding the pitch requirements into the template rather than steer-only; Claude's partition argument wins on where labels may appear. The merged shape is the two-zone partition: send-ready copy under `## Subject Line` and `## Pitch` as flowing prose with content requirements verified by checklist (no visible labels — the body is pasted into an email), and labeled operator-facing rows under `## Supporting Links`. Codex accepted this partition in its second round.
- **Reader trigger and expert lens (Codex refinement, adopted):** these never appear as labels in the pitch body, but they are not steer-only either — they bind as explicit verification checks (the body must show reader value; the expert offer must explain the data, not promote the client) and may surface as concise support bullets under `## Supporting Links`.
- **Beat variants (dissolved):** both sides want one reusable pitch plus bounded beat/geography category hooks; the drop-variants path was only Claude's non-preferred simpler alternative.
- **Personalization tokens (converged):** Claude's lowercase mustache syntax plus Codex's guardrail wording, adopted verbatim in `## Decision`.
- **PHASE 20 (converged):** Claude flagged the missing reconciliation; Codex endorsed it as its own workstream including the PHASE 21 outlet-wording rewrite.

## Decision

1. **Phase posture.** `pr-journalist-pitch` stays a `browser-core` checkpoint phase. No PR-domain writer skill, no parallel best-practice note; the framework authors no campaign copy (zero-writers contract), and the `digital-pr-angles` library governs over conflicting master-prompt text.
2. **Template expansion, two-zone partition.** Expand `templates/runtime-pack/journalist-pitch.md` body-internal under the existing three headings; frontmatter untouched; `_schema_version` stays `1.0.0`; the merged-surface edit carries a migration note.
   - `## Subject Line` — 3–5 options; at least one must be plain and evidence-forward.
   - `## Pitch` — one primary body, 100–200 words, flowing prose, no visible labels. Checklist-verified content requirements: story-first lead (client as credible research source only), why-now hook, beat-fit line, strongest QA-approved data point, simple call to action.
   - `## Supporting Links` — labeled rows allowed: asset references (press release and research article deliverable paths), data table and visual offers, spokesperson/expert availability, caveat/claim boundary, one follow-up timing note, bounded beat-variant hooks, "Personalization fields" legend, and concise reader-value/expert-lens support bullets where useful.
3. **PHASE 20 mold (own workstream).** Mold the source prompt's 15-audience × 10-field matrix into the one-pitch shape: non-conflicting elements (lead finding, why-now, suggested visual, expert quote offer, data table reference, caveat, spokesperson) map onto the template fields; items 12–14 and PHASE 21 outlet wording are rewritten to beat-category labels (e.g. "local news in top-ranked locations"); journalist names, outlet names, contacts, and targeting artifacts are banned in steer and deliverable.
4. **Personalization token contract.** Lowercase mustache tokens (`{{journalist-first-name}}`, `{{beat-reference}}`, `{{relevant-article-link}}`), enumerated in the "Personalization fields" legend, allowed only for journalist-side send-time customization fields. Client facts, research facts, dates, deliverable paths, and claims must be fully resolved before `placeholder_scan: clear`; otherwise the token syntax becomes a loophole. All-caps bracketed tokens remain HALT-worthy under the shared scanner.
5. **Gate and boundary.** Drafting blocks unless `research-qa.md` frontmatter `status` is `approved` — the enum is `approved`/`revise`/`blocked` with no proxy value. The drafting turn consumes `selected-angle.md`, `research-bundle.md`, the approved `research-qa.md`, `business-context.md`, and — per handoff PCC-DLPR-007 — the press-release and research-article outputs for campaign-consistency checks only. On a content gap, the writer returns a revision request against the research bundle instead of inventing prose.
6. **Deliverable derivation.** The hard deliverable is the runtime body frontmatter-stripped at the client-prefixed contract name; provenance stays in the runtime pack; the date derives from the recorded run date.
7. **Checkpoint discipline.** Checkpoint 6 presents the deliverable path, the personalization legend, and the consumed QA reference; the recording phase may not consume the output before operator approval (PCC-DLPR-008); the final-review barrier (PCC-DLPR-012) stays deterministic on the deliverable path.

## Dependencies

- Approved `research-qa.md` and the wave-2 research/copy outputs (PCC-DLPR-007 upstream surfaces) must exist in the runtime pack before this phase drafts.
- The `digital-pr-angles` library pitch slice (JT01–JT09, journalist filters, pitch output format) is the binding methodology source; it is reference-only and never `force_load`ed.

## Detailed Checklist

### Workstream 1: Template expansion

- [ ] Expand `templates/runtime-pack/journalist-pitch.md` body-internal: subject-line list scaffold under `## Subject Line`, prose pitch scaffold under `## Pitch`, labeled operator rows under `## Supporting Links`.
- [ ] Keep frontmatter byte-identical in shape; `_schema_version` stays `1.0.0`.
- [ ] Record a migration note for the merged-surface edit.
- [ ] Validate the template still satisfies `schemas/runtime-artifact-header.schema.json`.

### Workstream 2: PHASE 20 reconciliation

- [ ] Mold PHASE 20 into the steer: one primary pitch (100–200 words), 3–5 subject lines, bounded beat-category hooks; explicit cap so ChatGPT cannot regress to a pitch matrix.
- [ ] Rewrite PHASE 20 items 12–14 and PHASE 21 outlet wording to beat-category labels.
- [ ] Ban journalist names, outlet names, contacts, and targeting artifacts in steer and deliverable.
- [ ] Map non-conflicting PHASE 20 elements (lead finding, why-now, visual, expert quote offer, data table, caveat, spokesperson) onto template fields.

### Workstream 3: Personalization token contract

- [ ] Define lowercase `{{field-name}}` tokens, journalist-side send-time fields only.
- [ ] Require the enumerated "Personalization fields" legend under `## Supporting Links`.
- [ ] Require client facts, research facts, dates, deliverable paths, and claims fully resolved before `placeholder_scan: clear`.
- [ ] Verify tokens do not collide with the shared scanner regex; all-caps bracketed tokens remain HALT-worthy.

### Workstream 4: Gate, boundary, and steer

- [ ] Gate drafting on `research-qa.md` `status: approved` (enum `approved`/`revise`/`blocked`, no proxy value).
- [ ] Pin the input boundary: `selected-angle.md`, `research-bundle.md`, approved `research-qa.md`, `business-context.md`, plus press-release/research-article outputs for consistency checks only (PCC-DLPR-007 semantics).
- [ ] Specify revision-request behavior on content gaps; the writer never invents facts.
- [ ] Keep reader-trigger and expert-lens framing as steer drafting guidance, not body labels.

### Workstream 5: Verification and checkpoint

- [ ] Content verification: quoted data point matches QA-approved findings verbatim; claim boundaries honest (rankings, proxies, estimates, limitations); no overclaim or causation drift; no spam/backlink/coverage-promise language; story-first opening; 100–200 word band; beat named; at least one plain evidence-forward subject line; pitch body shows reader value; expert offer explains the data rather than promoting the client.
- [ ] Binary verification: hard deliverable exists at `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md`, frontmatter-stripped; runtime artifact validates against the shared header contract; placeholder scan clear on both surfaces.
- [ ] Checkpoint 6: present deliverable path, personalization legend, consumed QA reference; wait for operator approval before the recording phase consumes the output (PCC-DLPR-008).
- [ ] Verify the final-review barrier (PCC-DLPR-012) remains deterministic for the pitch deliverable.

### Preservation constraints

- [ ] No merged schema/template edit without a migration note.
- [ ] No runtime state under `seo/deliverables/pr/`.
- [ ] `browser-core` remains the only browser lane; the library is never `force_load`ed.
- [ ] Media-list exclusion holds everywhere: no outlet targeting in any artifact.

## Acceptance Criteria

- Pitch markdown exists at `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md`, frontmatter-stripped from a runtime artifact that validates against the shared header contract.
- The pitch is based on QA-approved campaign findings and the `digital-pr-angles` pitch slice: one 100–200 word body, 3–5 subject lines, bounded beat-category hooks, two-zone body partition honored.
- Personalization uses only enumerated lowercase mustache tokens for journalist-side fields; `placeholder_scan: clear` is honest.
- No media-list, outlet-targeting, or backlink/coverage-promise content anywhere.
- The operator approves at checkpoint 6 before the recording phase consumes the output.

## Done Means

- Planning defines the two-zone pitch structure, the PHASE 20 mold, the token contract, the QA gate and input boundary, output naming, and checkpoint rules.
- Both consultants' positions and rebuttals are synthesized into this brief; implementation can start from the workstreams without re-deriving decisions.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md`
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md` (series source artifact)

## Doc/Code Tensions

- Existing `write-draft-pitch-copy` is for client pitch presentations, not journalist outreach. Resolved contract: journalist pitch runs through `browser-core`; no outreach writer skill exists or will be created.
- Merged-contract naming: the original brief named the deliverable `journalist-pitch-mm-dd-yyyy.md` and the runtime home `.spec/workspaces/seo/`. Resolved contract: the merged `README.md` naming governs — `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md` and `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- Proposed-skill anchor: the original brief's anchor `write-draft-pr-campaign` names a skill that does not exist in `.claude/skills/`. Resolved contract: the merged manifest binds the phase to `browser-core` with checkpoint 6 and defers PR-domain skills to later owners (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- Personalization vs placeholder gate: intentional customization fields collided with the shared scanner regex `\[[A-Z][A-Z0-9\s_-]*\]`. Resolved contract: lowercase `{{field-name}}` mustache tokens with an enumerated legend, journalist-side send-time fields only; all resolved-before-clear categories enumerated in `## Decision` item 4 (`.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`).
- PHASE 20 pitch matrix vs library JT09: the source prompt's 15-audience matrix and outlet-targeting items conflict with the library's short-pitch evidence and the media-list exclusion. Resolved contract: library precedence; mold-don't-destroy into one pitch plus bounded beat-category hooks (Workstream 2).
- Superseded mechanism (history): the earlier `force_load`-onto-`browser-core` plan for the PR-library docs is invalid — `browser-core` is outside the skill registry — and superseded; the library is reference-only and this leaf reconciles its own pitch phase directly into the prompt surfaces.

## Addendum Log

- 2026-05-27: Materialized journalist-pitch leaf with public pitching research.
- 2026-06-10: Recorded three merged-contract tensions discovered during the grounding pass (deliverable `{client}-` prefix and runtime root, nonexistent `write-draft-pr-campaign` anchor, personalization-field vs placeholder-scanner collision). No state change (`P-draft`).
- 2026-06-06: Recorded the cross-phase PR-library pitch slice (journalist triggers JT01–09, beat-fit filters, human-unit framing, pitch output format, proof patterns) as input for the independent planning positions. No `_shared/` slice files built; no handoff edits; no state change (`P-draft`).
- 2026-06-06: SUPERSEDED MECHANISM. The PR-library docs now live at `.claude/skills/_shared/libraries/digital-pr-angles/` (reference library; see issue `pr-angle-library`). The earlier `force_load`-onto-browser-core plan is invalid — `browser-core` is outside the skill registry, so `library-injection.ts` cannot reach it — and is superseded: the angle research is reconciled directly into the prompt surfaces (library precedence). This leaf reconciles its own pitch phase against the reference library in its own planning. No state change (`P-draft`).
- 2026-06-10: Planning synthesis: merged both consultant positions plus two rebuttal rounds each into this brief. All forks resolved (two-zone body partition, verification-bound reader-trigger/expert-lens, one pitch + bounded beat hooks, mustache-token contract with Codex's guardrail wording, PHASE 20 mold as own workstream). State stays `P-synth` pending operator approval.
