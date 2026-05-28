# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/pr-blueprint-phasing/03-deliverable-production/P-draft-10p-pr-journalist-pitch/`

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

## Framework Anchors

### Skills

- Proposed `write-draft-pr-campaign`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- None.

## Doc/Code Tensions

- Existing `write-draft-pitch-copy` is for client pitch presentations, not journalist outreach. Resolved contract: journalist pitch belongs in the PR campaign writing skill or a new outreach-specific subroutine, not the pitch workspace presentation skill.

## Addendum Log

- 2026-05-27: Materialized journalist-pitch leaf with public pitching research.
