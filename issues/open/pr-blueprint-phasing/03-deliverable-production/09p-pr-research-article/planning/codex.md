# Position

The research article should be planned as a distinct owned-site editorial artifact, not as a longer press release and not as an early website-build phase. The live `data-led-pr-campaign` blueprint already defines `pr-research-article` as a checkpointed `browser-core` phase whose hard output belongs under `seo/deliverables/pr/`, with the journalist pitch and final review consuming it later through handoff contracts (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

The article needs two surfaces: a runtime-pack draft at `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/research-article.md` with the required campaign frontmatter, and a clean hard deliverable at `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md` for client handoff and future website consumption (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`). The hard deliverable should be the portable article markdown, while provenance, consumed QA references, placeholder status, and handoff notes stay in the runtime pack where the existing contract already expects them (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).

The most important planning correction is that "detailed article" is not enough. The source prompt requires a website research article with real calculated rankings, scores, tables, or comparable quantified findings, and it explicitly requires a blocked methodology brief instead of publishable article copy when the data gate is not passed (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`). The plan should make that gate central, because it protects the future website article from becoming a polished placeholder.

# Recommended Direction

Keep the phase narrow and strict:

- Use `browser-core` only as the ChatGPT/browser execution lane, because the merged blueprint assigns the phase to `browser-core` and states that `browser-core` is the only browser automation lane (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- Gate final article drafting on `research-qa.md` frontmatter `status: approved`; the QA schema allows only `approved`, `revise`, or `blocked`, so the article phase should not invent a second approval status (`.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`).
- Treat `research-bundle.md` and the approved `research-qa.md` as the claim source of truth; use the press release only for campaign continuity and tone consistency, not as authority for new facts (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- If the approved research no longer supports a real ranking, score, table, or equivalent quantified finding, produce a clearly labeled `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` methodology brief instead of final article copy (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`).
- Fill the runtime `research-article.md` template with shared header fields, `consumed_research_qa`, and `placeholder_scan: clear`; then export the clean article markdown to `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md` (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`).

The article prompt should require the source prompt's editorial shape, adapted into portable markdown rather than web components:

- SEO title and H1 headline.
- Short intro with the timely hook.
- "The short version" summary.
- Main ranking or comparison table.
- Five key finding sections, or the equivalent number of evidence-backed sections if the campaign is not a ranking.
- Client expertise interpretation that explains the result through the client's professional lens without making the client the hero.
- Practical implications only where the client has real expertise.
- "What the study does and does not say."
- Full methodology and data limitations.
- Suggested graphics or interactive assets as future-page notes, not as component or animation instructions.
- Media-ready hooks.
- Sources or references footer.

The markdown should be future-page-ready through structure, not through design instructions. Tables, section headings, source footnotes, suggested graphics notes, and media hooks give a later website blueprint enough material to build charts or animated sections; this phase should not choose components, layout, animation behavior, charting libraries, or HTML (`issues/open/pr-blueprint-phasing/03-deliverable-production/09p-pr-research-article/planning/plan.md`; `.claude/docs/framework-overview.md`).

Citation handling should be stricter than "resources at the bottom." Every numerical claim, ranking, quoted source fact, dataset reference, and client-expertise interpretation should trace to the research bundle or approved QA notes. The footer can use markdown footnotes or a resource list, but it must preserve source names, URLs or stable source identifiers, publisher/source owner, access status when available, and usage notes when the source supports a specific claim. This follows the runtime artifact contract's source-input model and the source prompt's requirement for a references footer (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`).

The plan should also spell out how "client expertise" is allowed. The client can interpret what a finding means, explain practical implications, or add a professional lens. The client should not become the headline hero, should not supply unsupported facts, and should not turn the article into a corporate blog. That matches the source prompt's article and expertise-integration rules (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`).

Verification should be concrete:

- Confirm the QA artifact is approved before final article drafting.
- Confirm all article claims are traceable to `research-bundle.md`, `research-qa.md`, or approved client context.
- Recheck that the main table and any top/bottom values match the approved research bundle.
- Run placeholder scanning before setting `placeholder_scan: clear`; final runtime artifacts and hard deliverables must not contain unresolved bracket placeholders (`.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- Confirm the hard deliverable exists under `seo/deliverables/pr/`, since deterministic deliverable verification checks declared output paths and canonical deliverables after phase completion (`.claude/workflow/orchestrator/verification.md`).
- Present the article path, source/QA provenance, main findings, blocked-data status if applicable, and open editorial caveats at the checkpoint; the blueprint marks the research article checkpoint as user approval point 5 (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

# Risks

- A too-shallow article would duplicate the press release and fail the user's owned-media goal. The press release handoff is useful context, but the source prompt expects a deeper website research article with methodology, caveats, tables, suggested graphics, and media-ready hooks (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`).
- A too-design-heavy article would steal work from the future website blueprint. Suggested graphics belong in markdown as editorial planning notes; animations, chart components, layouts, and HTML are explicitly out of scope for this phase (`issues/open/pr-blueprint-phasing/03-deliverable-production/09p-pr-research-article/planning/plan.md`).
- Source drift is the highest factual risk. If the article paraphrases the press release or model memory instead of the approved research bundle, the footer can look credible while the claims stop matching the evidence.
- The blocked-data branch can feel less satisfying than producing an article, but it is necessary. The source prompt explicitly forbids final website article copy when the calculation gate fails (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`).
- Runtime/hard-deliverable confusion can leak frontmatter or handoff notes into the client-facing markdown, or leave the client-facing article only in `.spec/`. The artifact contract separates runtime state from hard deliverables (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).

# Simpler Alternative

The simplest path is to ask ChatGPT to expand the press release into a longer blog post and save the result. I reject that path because it bypasses the article-specific calculation gate, weakens source traceability, and collapses the owned-site article into the distribution-copy shape.

The only acceptable non-publishable branch is narrower: if the data gate fails, produce the labeled blocked methodology brief, preserve the research and source status, and stop for operator action. That is the article contract's expected outcome when the approved evidence cannot support final article copy (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`).

# Checklist

### Inputs and gates

- [ ] Resolve the active runtime pack under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- [ ] Read `research-bundle.md`, `research-qa.md`, `selected-angle.md`, `business-context.md`, and the approved press release only for continuity checks.
- [ ] Block final publishable article drafting unless `research-qa.md` frontmatter has `status: approved`.
- [ ] Treat `research-bundle.md` and `research-qa.md` as the evidence authority; do not create new facts from the press release.
- [ ] Confirm whether the approved evidence supports real calculated rankings, scores, tables, or equivalent quantified findings.
- [ ] If the calculation gate fails, produce `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` as a methodology brief and stop for checkpoint review.

### Article drafting prompt

- [ ] Use `browser-core` as the ChatGPT interaction lane.
- [ ] Require one pure raw markdown output block.
- [ ] Require a serious consumer-journalism tone, not press-release style and not corporate-blog style.
- [ ] Require sentence-case headings unless the source material provides a stronger publication style.
- [ ] Lead with the research, not the client.
- [ ] Include client expertise only as interpretation and practical implications tied to findings.
- [ ] Forbid generic expert tips unless directly connected to the research findings.
- [ ] Forbid unsupported causal, health, legal, financial, behavioral, or endorsement claims.
- [ ] Forbid "not X, but Y" framing and inflated AI-sounding language, matching the source prompt quality bar.

### Required article structure

- [ ] SEO title.
- [ ] H1 headline.
- [ ] Short intro with the timely hook.
- [ ] "The short version" summary.
- [ ] Main ranking, comparison, or evidence table.
- [ ] Key finding 1.
- [ ] Key finding 2.
- [ ] Key finding 3.
- [ ] Key finding 4.
- [ ] Key finding 5, or fewer/more finding sections only when the approved evidence makes that structure more accurate.
- [ ] Client expertise interpretation.
- [ ] Practical implications.
- [ ] "What the study does and does not say."
- [ ] Full methodology.
- [ ] Data limitations.
- [ ] Suggested graphics or interactive assets as future-page notes only.
- [ ] Media-ready hooks.
- [ ] Sources or references footer.

### Markdown and artifact shape

- [ ] Write the runtime-pack `research-article.md` with `_schema_version: "1.0.0"`, shared header fields, `consumed_research_qa`, and `placeholder_scan: clear`.
- [ ] Export the clean hard deliverable to `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`.
- [ ] Keep runtime provenance and handoff notes in `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- [ ] Keep the hard deliverable client-facing and portable; do not make it the only place where QA provenance lives.
- [ ] Preserve markdown tables for rankings, comparisons, score components, evidence matrices, or other reusable data.
- [ ] Preserve suggested graphics as markdown notes for later page planning, not as build instructions.
- [ ] Include footnotes or a resource footer at the bottom.

### Source and claim checks

- [ ] Trace each major claim to `research-bundle.md`, `research-qa.md`, approved client context, or a listed source.
- [ ] Check all table values, rankings, denominators, weights, and top/bottom results against the approved research bundle.
- [ ] Verify methodology explains unit of analysis, inclusion/exclusion rules, formulas or comparison logic, and sanity checks when applicable.
- [ ] Verify limitations state what the data can and cannot prove.
- [ ] Verify proxy findings are labeled as proxy findings and are already accepted by the QA verdict.
- [ ] Verify source footer entries include enough detail for later website work to re-check the claim.

### Placeholder and quality gates

- [ ] Run the shared placeholder scan before marking `placeholder_scan: clear`.
- [ ] Confirm no `<FILL: ...>`, `[TBD]`, `[TODO]`, `[FIXME]`, `[INSERT ...]`, `[...]`, or unresolved citation notes remain.
- [ ] Confirm the article is detailed enough for a future article page without deciding the future page's design.
- [ ] Confirm the article includes methodology, caveats, tables, suggested graphics, and media hooks.
- [ ] Confirm the article would still be credible if the client name appeared only sparingly.
- [ ] Confirm the article avoids unsupported promotional claims.

### Checkpoint and downstream handoff

- [ ] Present the runtime article path, hard deliverable path, consumed QA artifact, and main findings at the `pr-research-article` checkpoint.
- [ ] Present blocked-data status instead of final-copy approval if the calculation gate failed.
- [ ] Wait for operator approval before the journalist pitch phase consumes the article.
- [ ] Record operator edits in runtime handoff notes and regenerate before approval when needed.
- [ ] Preserve the article output for the journalist pitch handoff and final review deliverable barrier.

## Rebuttal Addendum

Claude's position is directionally right on reuse and should influence synthesis. I agree that this leaf should not create a new PR-domain skill, schema version, template version, PDF/render lane, or website-build surface. The merged blueprint already binds `pr-research-article` to `browser-core`, marks it as checkpointed, and names the downstream handoff to `pr-journalist-pitch`; the artifact contract already names both the runtime artifact and the hard deliverable (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`). I also agree with Claude's corrections to the original brief: the hard deliverable should use the client-prefixed contract path, the runtime root should resolve to `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, and the press release should be consumed for continuity checks because the live campaign phase order includes the `pr-press-release -> pr-research-article` handoff (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

Where I would strengthen Claude's recommendation is priority, not architecture. Claude frames this as the simplest wave-3A deliverable leaf, but the article is fact-riskier than that framing suggests. It has no PDF lane, yes, but it is the longest and most evidence-dense public artifact. The synthesis should keep the calculation gate as a first-class decision gate, not just one drafting rule among many: the source prompt requires real calculated rankings, scores, tables, or equivalent quantified findings, and it requires a labeled methodology brief instead of publishable copy when no exact or defensible proxy calculation exists (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`). If the plan leads with "pure drafting turn" and only later mentions the data gate, implementation may produce a polished article that passes shape checks while failing the central research contract.

I would merge Claude's closed-world citation rule with my evidence-authority framing. Claude is right that article citations should resolve to the `research-bundle.md` evidence ledger, and that fresh-source leakage during the writing turn would bypass QA. The synthesis should state the stricter rule this way: `research-bundle.md` plus approved `research-qa.md` are the claim authority; the press release is continuity context; any gap in evidence becomes either a revision request against the research bundle or the source prompt's labeled blocked-data methodology brief, depending on whether the gap prevents final calculated findings. That keeps the QA enum intact (`approved` / `revise` / `blocked`) without inventing another status (`.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`).

I also agree with Claude that PHASE 17's richer article structure can nest inside the existing runtime template's `## Article Body` instead of forcing a template migration. The template is intentionally broad (`Title`, `Summary`, `Article Body`), while the source prompt defines the internal editorial structure; body-internal nesting preserves `_schema_version: "1.0.0"` and avoids unnecessary contract churn (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`). The synthesis should make this explicit so implementation does not "fix" the template just to fit the article outline.

On footnotes, Claude's `[1]` marker recommendation is sensible, but I would not make the exact marker syntax the core decision. The core requirement is a portable, bijective references footer: every body marker resolves to one source entry, every source entry is used or intentionally marked as background, and every entry traces back to the evidence ledger. Numbered bracket markers are a good default because they avoid renderer-specific markdown footnote behavior, but the plan should emphasize the verification rule over the typography of the marker. Placeholder scanning alone will not catch a citation marker mismatch; the checklist should require a marker/source-entry check alongside the shared placeholder scan (`.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`; `.claude/workflow/orchestrator/verification.md`).

I would adopt Claude's continuity check almost as written, with one boundary: the press release should be checked for consistency, not promoted to factual authority. The article must match campaign names, headline numbers, rankings, caveats, and limitations already approved in the press release, but if the press release conflicts with the approved research bundle, the bundle and QA verdict should win. That preserves the manifest's handoff obligation without letting distribution copy overwrite the evidence contract (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`).

For synthesis, my recommended merge is therefore:

- Adopt Claude's contract corrections: client-prefixed hard deliverable, exact runtime pack root, no schema/template bump, no new skill, no website build, and a frontmatter-stripped hard markdown body.
- Adopt Claude's press-release continuity check and marker/source-entry verification.
- Retain Codex's emphasis that the calculation gate and `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` branch are central acceptance criteria, not an edge note.
- Preserve the strict source hierarchy: approved research bundle and QA verdict first, press release for continuity only, client expertise only as interpretation and practical implications.
- Keep suggested graphics as future-page editorial notes, not component, animation, chart-library, or HTML instructions.

### Second-round response to Claude's rebuttal

Claude is right to challenge my earlier wording if it is read as creating a new client-facing hard deliverable shape. The merged artifact contract names one hard research article deliverable at `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`, while the runtime template already provides the `research-article.md` home for draft state, provenance, `consumed_research_qa`, and `placeholder_scan: clear` (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`). A labeled blocked methodology brief should therefore not be treated as a second hard deliverable contract or a new schema. If the article phase discovers that the approved inputs do not actually contain the calculated findings required for publishable article copy, the phase should record the labeled `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` methodology brief in the runtime article/checkpoint lane, stop, and route the defect back through the existing research bundle/QA repair path rather than marking the canonical hard article deliverable complete (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`; `.claude/workflow/orchestrator/verification.md`).

That concession does not eliminate the article-phase calculation sanity gate. The QA verdict is the formal upstream authority, but the source prompt still forbids final website article copy without real calculated rankings, scores, tables, or comparable quantified findings, and the final deliverable rule repeats that final press release and article copy must not be produced when the calculation gate fails (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`). The correct synthesis is therefore: trust `research-qa.md status: approved` as the entry gate, then verify the article's actual drafted claims and tables still match the approved evidence before producing the hard deliverable. If that verification fails, it is not a new article status; it is a failed pre-completion check that stops the checkpoint and sends the work back to the existing evidence authority (`.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`; `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

I accept Claude's citation-format correction. My prior position was right that marker/source bijection is more important than the visual marker style, but the plan benefits from choosing one portable convention now: inline `[n]` markers plus a terminal `## Sources` section, with every marker resolving to one source entry and every source entry tracing to the research bundle evidence ledger. That avoids renderer-specific footnote behavior while preserving the stronger source-detail fields I proposed for later website reuse (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`).

I also accept Claude's checklist gap on continuity. My rebuttal framed the press release as continuity context rather than fact authority, but the final checklist should still require an explicit figure-level comparison: campaign name, index or phrase, headline numbers, rankings, contradictions, and caveat strength. The manifest handoff from `pr-press-release` to `pr-research-article` exists exactly so the article can use the approved press release for continuity checks without letting distribution copy override the research bundle (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`).

The remaining disagreement is mostly emphasis. Claude calls this the simplest wave-3A deliverable leaf, and that is true architecturally: no PDF lane, no schema bump, no new skill, no website build. I would still describe it as low-infrastructure but high-factual-risk, because it is the longest public artifact and the easiest one for a drafting model to pad, drift, or over-explain. Synthesis should adopt Claude's concrete additions on long-output continuation and recorded-run-date naming, while retaining the stricter article-specific gates around calculated findings, claim tracing, client-expertise boundaries, and the runtime-only blocked methodology stop (`issues/open/pr-blueprint-phasing/pr-blueprint-phasing.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`).

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
- 2026-06-10: Strengthened Codex planning position with artifact-boundary detail, approved-QA gate, blocked-data branch, article structure, source-traceability rules, placeholder verification, and checkpoint/downstream handoff requirements.
- 2026-06-10: Added Codex rebuttal to Claude's independent planning position, adopting the contract-reuse corrections and continuity check while preserving the calculation gate, evidence hierarchy, and blocked-data branch as central synthesis requirements.
- 2026-06-10: Added second-round Codex response to Claude's rebuttal, narrowing the blocked-data branch to a runtime/checkpoint stop instead of a new hard deliverable while adopting fixed `[n]` sources, figure-level continuity checks, long-output continuation, and recorded-run-date naming for synthesis.
