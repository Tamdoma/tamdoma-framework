# Planning Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/pr-blueprint-phasing/03-deliverable-production/10p-pr-journalist-pitch/`

## User Intent Snapshot

Requested change: Plan the journalist pitch phase that uses ChatGPT to write a pitch for outreach after researching public best practices and case studies.

Outcome sought: A raw markdown journalist pitch deliverable that is concise, personalized-ready, data-led, and practical for SEO/digital PR outreach.

Why this matters now: The operator wants the PR workflow to end with outreach copy, not just a press release and article.

Constraints and exclusions: Save as `seo/deliverables/pr/journalist-pitch-mm-dd-yyyy.md`. Use public pitching guidance. Media-list building is excluded from this blueprint version.

Decision trigger: The plan is ready when implementation has a pitch structure, best-practice evidence, and approval checkpoint.

## Scope

- Research and encode journalist pitching best practices into the prompt/subroutine.
- Draft a markdown pitch that can be customized per journalist.
- Include subject-line options, short pitch body, why-now hook, data proof, expert/source availability, assets, and follow-up note.
- Save pitch markdown.
- Stop for operator approval.

## Non-Goals

- Do not send outreach emails.
- Do not scrape journalist contact databases.
- Do not promise backlinks or coverage.
- Do not create a media list, media database, journalist prospect list, or outlet targeting spreadsheet.

## Deliverables

- `seo/deliverables/pr/journalist-pitch-mm-dd-yyyy.md`
- Runtime best-practice/source note under `.spec/workspaces/seo/`.

## Inputs Reviewed

- Muck Rack media pitching guide: https://muckrack.com/blog/2023/06/23/pr-pitch-checklist
- Prowly media pitch examples: https://prowly.com/magazine/media-pitch/
- Cision journalist pitching tips: https://www.cision.com/resources/articles/how-to-pitch-journalists-media-approved-tips/
- Axios summary of Cision journalist data preferences: https://www.axios.com/2023/05/18/cision-report-journalists-want-data
- Prowly trade-media targeting guidance: https://prowly.com/magazine/how-to-pitch-trade-media/

## Findings

- Current pitching guidance consistently emphasizes personalization, relevance to the journalist's beat, brevity, data/original research, expert quotes, and clear next step.
- Cision and Axios summaries emphasize that journalists value data/original research and trend data in pitches.
- Prowly examples and targeting guidance emphasize fitting the pitch to the journalist/outlet, not blasting generic copy.
- Muck Rack guidance emphasizes concise, tailored pitches, credible sources, and one thoughtful follow-up.

## Detailed Checklist

### Pitch Content

- [ ] Include 3 to 5 subject line options.
- [ ] Include one concise primary pitch body.
- [ ] Include a "why this is relevant now" hook.
- [ ] Include the strongest QA-approved data point or finding.
- [ ] Include client/source credibility without sounding promotional.
- [ ] Include available assets: press release PDF, research article, data table, quotes, spokesperson, charts if available.
- [ ] Include a simple call to action.
- [ ] Include one follow-up template or timing note.
- [ ] Include personalization placeholders only as explicit fields to customize, not unresolved client facts.

### Best-Practice Guardrails

- [ ] Keep pitch brief and journalist-centered.
- [ ] Make the first paragraph about the story, not the client.
- [ ] State why the journalist's beat/audience fits.
- [ ] Do not overclaim rankings or causation.
- [ ] Avoid attachment-heavy assumptions; link/reference assets instead.
- [ ] Do not include spammy SEO/backlink language.

### Output and Approval

- [ ] Output one raw markdown block.
- [ ] Save as `journalist-pitch-mm-dd-yyyy.md`.
- [ ] Scan for placeholders that should have been filled.
- [ ] Present to operator and wait for approval.

## Acceptance Criteria

- Pitch markdown exists under `seo/deliverables/pr/`.
- The pitch is based on QA-approved campaign findings and public journalist-pitching best practices.
- The pitch is concise, data-led, and personalization-ready.
- The operator approves before blueprint completion.

## Done Means

- Planning defines pitch structure, best-practice sources, output naming, and checkpoint rules.
- Codex has written an independent planning position.

## Grounding Anchors

- Proposed `write-draft-pr-campaign`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/workflow/orchestrator.md`

## Doc/Code Tensions

- Existing `write-draft-pitch-copy` is for client pitch presentations, not journalist outreach. Resolved contract: journalist pitch belongs in the PR campaign writing skill or a new outreach-specific subroutine, not the pitch workspace presentation skill.
- Cross-phase library input (forward note, recorded 2026-06-06): the operator-supplied PR library docs carry journalist triggers (JT01–09, especially the JT09 short-pitch / subject-line guidance), beat-fit filters, human-unit framing, a pitch output format, and proof-ledger evidence patterns relevant to this phase's data-proof and personalization fields. The docs currently live in the `06s-pr-research-build/` issue folder (`digital-pr-angle-library.md`, `digital-pr-proof-ledger.md`, `pr-angle-agent-checklist.md`); per the merged `03p-pr-skill-contracts` zero-writers contract no PR-domain skill exists or will be created, so their durable home is `_shared/libraries/digital-pr-angles/`, force-loaded onto this phase's `browser-core` handoff. Because `force_load` injects into the `browser-core` worker fork (not ChatGPT), the worker composes this pitch slice into the ChatGPT pitch steer — the framework authors no copy. The independent planning positions for this phase must account for this pitch slice. The slice files are not yet built; this is a forward note only.

- Merged-contract naming (recorded 2026-06-10): the brief names the deliverable `journalist-pitch-mm-dd-yyyy.md`, but the merged artifact contract names it `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md`; the brief's runtime note home `.spec/workspaces/seo/` resolves to the merged runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`. Resolved contract: the merged `README.md` naming governs (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- Proposed-skill anchor (recorded 2026-06-10): the brief's anchor `write-draft-pr-campaign` names a skill that does not exist in `.claude/skills/`; the merged blueprint manifest binds the `pr-journalist-pitch` phase to `browser-core` with checkpoint 6 and defers PR-domain skills to later owners (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- Personalization vs placeholder gate (recorded 2026-06-10): the brief's checklist requires "personalization placeholders only as explicit fields to customize," but the merged runtime artifact requires `placeholder_scan: clear`, and the shared scanner flags bracketed all-caps tokens (`\[[A-Z][A-Z0-9\s_-]*\]`) (`.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`). Unresolved tension: the customization-field syntax must be defined so intentional fields do not collide with the scanner; consultant positions own the proposal.

## Addendum Log

- 2026-05-27: Materialized journalist-pitch leaf with public pitching research.
- 2026-06-10: Recorded three merged-contract tensions discovered during the grounding pass (deliverable `{client}-` prefix and runtime root, nonexistent `write-draft-pr-campaign` anchor, personalization-field vs placeholder-scanner collision). No state change (`P-draft`).
- 2026-06-06: Recorded the cross-phase PR-library pitch slice (journalist triggers JT01–09, beat-fit filters, human-unit framing, pitch output format, proof patterns) as input for the independent planning positions. No `_shared/` slice files built; no handoff edits; no state change (`P-draft`).
- 2026-06-06: SUPERSEDED MECHANISM. The PR-library docs now live at `.claude/skills/_shared/libraries/digital-pr-angles/` (reference library; see issue `pr-angle-library`). The earlier `force_load`-onto-browser-core plan is invalid — `browser-core` is outside the skill registry, so `library-injection.ts` cannot reach it — and is superseded: the angle research is reconciled directly into the prompt surfaces (library precedence). This leaf reconciles its own pitch phase against the reference library in its own planning. No state change (`P-draft`).
