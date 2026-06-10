# Planning Brief

Parent seed: `issues/open/pr-blueprint-phasing/pr-blueprint-phasing.md`
Series: `issues/open/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/open/pr-blueprint-phasing/03-deliverable-production/09p-pr-research-article/`

## User Intent Snapshot

Requested change: Plan the research article phase that writes an in-depth website article in raw markdown with footnoted resources at the bottom.

Outcome sought: A detailed, source-backed article markdown file at the contracted deliverable path that a future website blueprint can turn into an article page with animations and charts, without this phase pre-deciding any page design.

Why this matters now: The PR campaign should produce both earned-media distribution copy and owned-site content from the same QA-approved research; this leaf is the owned-site half of wave 3A.

Constraints and exclusions: Save as `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md` per the merged artifact contract. Do not build the website article page, choose components, emit HTML, or create new skills/schemas/templates. `browser-core` is the only browser automation lane.

Decision trigger: The plan is ready when implementation can run one gated `browser-core` drafting turn that produces a footnoted, evidence-bound, continuity-checked article and stops at user checkpoint 5.

## Scope

- Gate drafting on the approved research QA verdict, then verify the drafted claims still match the approved evidence before completion (calculation gate).
- Prompt ChatGPT through `browser-core` to write the in-depth research article from the runtime-pack inputs, requiring one pure raw markdown output block.
- Enforce the PHASE 17 editorial structure nested inside the merged runtime template's `## Article Body`.
- Enforce closed-world citations: inline `[n]` markers plus a terminal `## Sources` section, every entry traced to the research-bundle evidence ledger.
- Run the figure-level continuity check against the approved press release per handoff PCC-DLPR-006.
- Write the runtime `research-article.md` and export the frontmatter-stripped hard deliverable.
- Stop for operator approval at blueprint user checkpoint 5.

## Non-Goals

- No animations, charts, components, layouts, chart libraries, or HTML — the article is future-page-ready through structure only.
- No re-running research; evidence gaps route back through the research bundle/QA lane, never get filled by the drafting turn.
- No new PR-domain skill, no `_schema_version` bump, no new template, no new artifact contract, no second hard-deliverable shape.
- No alternate browser lane; `browser-core` only.

## Deliverables

- Runtime: `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/research-article.md` — merged template filled with shared header fields, `consumed_research_qa`, and `placeholder_scan: clear`.
- Hard: `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md` — the runtime body with frontmatter stripped; date taken from the recorded run date in the runtime pack, not the write-time clock.
- Runtime continuity-check record and any article-specific gap notes in the runtime pack per handoff PCC-DLPR-006.

## Inputs Reviewed

- `issues/open/pr-blueprint-phasing/source-pr-prompt.md` (PHASE 17 article structure, calculation gate, editorial and humanizer rules)
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (phase binding, constraint 1, checkpoint 5, handoffs PCC-DLPR-006/007/011)
- `.claude/workspaces/seo/data-led-pr-campaign/README.md` (artifact contract: runtime root, hard deliverable names, frontmatter fields, placeholder gate)
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md` (merged template, `_schema_version: "1.0.0"`)
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json` (QA `status` enum: `approved`/`revise`/`blocked`)
- `.claude/workflow/orchestrator/verification.md` (deterministic deliverable verification)
- Press-release sibling leaf's synthesized conventions (frontmatter-stripped hard body, recorded-run-date naming, strict input boundary)

## Findings

- Waves 1 and 2 shipped every structural primitive this leaf needs: phase binding, checkpoint, handoffs, runtime template, schemas, placeholder gate, deliverable name. There is no absence-of-primitive anywhere in this leaf's path; the plan is contract reuse plus one drafting-turn specification.
- The leaf is low-infrastructure but high-factual-risk: the article is the campaign's longest and most evidence-dense public artifact, the easiest for a drafting model to pad, drift, or silently re-derive numbers in.
- The source prompt forbids final website article copy when no real calculated rankings, scores, tables, or comparable quantified findings exist, and requires a labeled `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` methodology brief in that case.
- The merged manifest sequences the live campaign `pr-press-release -> pr-research-article` (handoff PCC-DLPR-006: press release available for continuity checks, article-specific gaps recorded). Leaf planning is parallel within wave 3A; the live campaign phase is not.

## Judge Synthesis

Both consultants converged through two rebuttal rounds on the full architecture: `browser-core` as the only lane, the `status: approved` QA entry gate, dual-surface artifacts, PHASE 17 nested inside `## Article Body` with no template bump, the `{client}`-prefixed deliverable, closed-world citations, the figure-level continuity check, the shared placeholder gate plus marker/source bijection, and checkpoint 5. Three forks were resolved:

1. **Blocked-data branch (the substantive fork).** Codex made the calculation gate and the labeled blocked-data methodology brief central; Claude objected that a blocked-brief deliverable re-decides a verdict the QA phase owns and places an uncontracted artifact in the client-facing root. Merged: the QA verdict `status: approved` is the trusted entry gate (no second approval status); the article phase keeps a pre-completion calculation verification — drafted claims, tables, and rankings must match the approved evidence; on failure, the phase writes the labeled `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` methodology brief plus a revision request **into the runtime pack only**, stops at checkpoint 5 presenting blocked-data status, and routes the defect back through the research bundle/QA lane (`revise`/`blocked` are the contracted statuses). Nothing is written to `seo/deliverables/pr/` on the blocked branch — deterministic deliverable verification expects only the canonical deliverable there. This adopts Codex's gate prominence and labeled artifact, in Claude's contracted home.
2. **Citation format.** Resolved to one contract format: inline `[n]` bracket markers plus a terminal `## Sources` section (no GFM `[^1]` extension syntax), with Codex's bijection rule as the verification core: every marker resolves to exactly one entry, every entry is used or intentionally marked background, every entry traces to the research-bundle evidence ledger and carries the ledger fields verbatim (publisher/source owner, title, URL or stable identifier, access status, usage notes).
3. **Continuity boundary.** Claude's figure-level comparison merged with Codex's authority boundary: the article must match the approved press release on campaign name, index/phrase, headline numbers, rankings, and caveat strength; the press release is never factual authority — on conflict the approved research bundle and QA verdict win, and the conflict is recorded as an article-specific gap per PCC-DLPR-006.

Carried from individual positions: Claude's long-output continuation handling and recorded-run-date naming; Codex's client-expertise boundary rules, flexible key-finding count when the evidence makes a different count more accurate, and deterministic-verification anchoring of the hard-deliverable existence check.

## Decision

Plan the phase as one gated `browser-core` drafting turn over merged contracts, with the calculation gate as a first-class decision gate stated up front: enter only on `research-qa.md status: approved`; draft from the runtime pack under PHASE 17 editorial rules and the closed-world citation contract; verify placeholders, marker/source bijection, calculation fidelity, and press-release continuity; export the frontmatter-stripped hard deliverable named from the recorded run date; stop at user checkpoint 5. On calculation-gate failure, produce the labeled blocked-data methodology brief and revision request in the runtime pack only, present blocked-data status at the checkpoint, and route back through research QA. No new skills, schemas, templates, or deliverable shapes.

## Dependencies

- `pr-research-qa` completed with `research-qa.md` frontmatter `status: approved` (blueprint constraint 1; handoff PCC-DLPR-005).
- `pr-press-release` completed through checkpoint 4 with runtime `press-release.md` available (handoff PCC-DLPR-006).
- Downstream: `pr-journalist-pitch` consumes the approved article (handoff PCC-DLPR-007); final review barrier PCC-DLPR-011 verifies the hard deliverable deterministically.

## Detailed Checklist

### Entry gates

- [ ] Resolve the active runtime pack under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- [ ] Read `research-qa.md`; block drafting unless frontmatter `status` is `approved` (enum per `schemas/research-qa.schema.json`; no second approval status invented).
- [ ] Confirm the press-release phase completed checkpoint 4 and its runtime `press-release.md` exists (handoff PCC-DLPR-006).
- [ ] Confirm the approved evidence supports real calculated rankings, scores, tables, or equivalent quantified findings for the selected angle (calculation gate, first-class).

### Drafting turn (browser-core)

- [ ] Compose the prompt from `research-bundle.md`, approved `research-qa.md`, `selected-angle.md`, `business-context.md`, and the completed `press-release.md` (continuity context only).
- [ ] State the closed-world citation rule in the prompt: cite only research-bundle evidence-ledger sources; no browsing, no new sources.
- [ ] Require one pure raw markdown output block; handle long-output continuation without dropped or duplicated sections (seed no-stop/resume invariant).
- [ ] Require PHASE 17 editorial rules: research is the hero; serious consumer-journalism tone (not press-release, not corporate-blog); sentence-case headings; methodology detailed enough for journalists; caveats preserved; no "not X, but Y" framing or inflated AI-sounding language.
- [ ] Enforce client-expertise boundaries: interpretation and practical implications tied to findings only; client never the headline hero; no unsupported facts; no generic expert tips disconnected from the research.
- [ ] Forbid unsupported causal, health, legal, financial, behavioral, or endorsement claims.

### Article structure (PHASE 17 nested inside `## Article Body`; no template bump)

- [ ] Keep the merged template headings (`Title` / `Summary` / `## Article Body`) and `_schema_version: "1.0.0"` untouched.
- [ ] Inside `## Article Body`: SEO title, H1 headline, timely-hook intro, "the short version" summary, main ranking/comparison table, key-finding sections (five by default; flex only when the approved evidence makes a different count more accurate), client expertise interpretation, practical implications, "what the study does and does not say," full methodology, data limitations, suggested graphics/interactive assets as prose future-page notes only, media-ready hooks, sources footer.
- [ ] Render all ranked/comparative data as complete markdown tables, not prose summaries.

### Citations and source traceability

- [ ] Use inline `[n]` bracket markers plus a terminal `## Sources` section; no GFM footnote extension syntax.
- [ ] Each `## Sources` entry carries the evidence-ledger fields verbatim: publisher/source owner, title, URL or stable identifier, access status, usage notes where the source backs a specific claim.
- [ ] Verify bijection: every body marker resolves to exactly one entry; every entry is referenced or intentionally marked background; no entry outside the research-bundle evidence ledger.
- [ ] Trace each major claim, table value, ranking, denominator, and weight to `research-bundle.md`, approved `research-qa.md`, or approved client context; proxy findings labeled as proxy and already accepted by the QA verdict.

### Verification and continuity

- [ ] Run the shared placeholder scan (`.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`) before setting `placeholder_scan: clear`; no unresolved placeholders or citation notes remain.
- [ ] Calculation-fidelity check: drafted claims, main table, and top/bottom values match the approved research bundle exactly.
- [ ] Continuity check against the approved press release: campaign name, index/phrase, headline numbers, rankings identical; no contradicted findings; limitations at least as strong as the press release's caveats. Press release is never factual authority — on conflict the bundle/QA verdict wins and the conflict is recorded as an article-specific gap in the runtime pack (PCC-DLPR-006).

### Blocked-data branch (runtime pack only)

- [ ] If the calculation gate or calculation-fidelity check fails: write the labeled `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` methodology brief and a revision request against the research bundle into the runtime pack; write nothing to `seo/deliverables/pr/`.
- [ ] Stop at checkpoint 5 presenting explicit blocked-data status; operator routes the campaign back through research QA (`revise`/`blocked`).

### Artifacts and checkpoint

- [ ] Write runtime `research-article.md` from the merged template with all required frontmatter (`consumed_research_qa`, `placeholder_scan`, shared header fields).
- [ ] Export the hard deliverable as `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`: frontmatter-stripped runtime body; `mm-dd-yyyy` from the recorded run date in the runtime pack.
- [ ] Present deliverable path, title, main findings table, and continuity-check result at user checkpoint 5; wait for operator approval before `pr-journalist-pitch` consumes the article (PCC-DLPR-007).
- [ ] Record requested edits in runtime handoff notes and regenerate before approval when needed.

### Preservation constraints

- [ ] Merged schema/template versions untouched (no `_schema_version` bump anywhere).
- [ ] Runtime state stays out of `seo/deliverables/pr/`; hard deliverables are never stored only in `.spec/`.
- [ ] `browser-core` remains the only browser automation lane; no Claude-in-Chrome MCP for this workflow.
- [ ] Do not automate login or bypass ChatGPT authentication.
- [ ] No new PR-domain skills created in this leaf.

## Acceptance Criteria

- On the approved path: `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md` exists, frontmatter-free, placeholder-free, with PHASE 17 structure, complete data tables, `[n]`-marked citations bijective with a `## Sources` footer traced to the evidence ledger, and continuity verified against the approved press release; runtime `research-article.md` carries `consumed_research_qa` and `placeholder_scan: clear`; operator approves at checkpoint 5.
- On the blocked path: the labeled blocked-data methodology brief and revision request exist in the runtime pack, nothing was written to `seo/deliverables/pr/`, and the checkpoint presented blocked-data status.
- The article uses only QA-approved research; no fresh sources, no new facts from the press release.

## Done Means

- Planning defines the entry gates, drafting contract, article structure, citation contract, verification passes, blocked-data branch, artifact shapes, and checkpoint rules in implementation-ready detail.
- Both consultants' positions and two rebuttal rounds are merged into this single brief with all forks resolved.

## Grounding Anchors

- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- Original brief named the deliverable `research-article-mm-dd-yyyy.md`; the merged artifact contract names `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`. Resolved to the contract name (`.claude/workspaces/seo/data-led-pr-campaign/README.md`, confirmed live).
- Original brief placed runtime notes loosely under `.spec/workspaces/seo/`; resolved to the contracted runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` (confirmed live).
- Original brief's Grounding Anchors cited a proposed `write-draft-pr-campaign` skill that does not exist in `.claude/skills/`; the merged manifest binds this phase to `browser-core` and defers PR-domain skills to later owners. Anchor removed.
- Original brief treated the article as consuming only QA-approved research with no press-release dependency; the merged manifest's live campaign order includes handoff PCC-DLPR-006 with an explicit continuity obligation. Continuity check added.

## Addendum Log

- 2026-05-27: Materialized research-article leaf.
- 2026-06-10: Both independent planning positions, one rebuttal round, and one operator-invoked deeper-debate round completed.
- 2026-06-10: Planning synthesis: brief rewritten from both consultant files; blocked-data branch resolved to runtime-pack-only labeled brief with QA re-routing; citation contract fixed to `[n]` + `## Sources` with bijection verification; figure-level continuity check with press-release-never-authority boundary adopted.
