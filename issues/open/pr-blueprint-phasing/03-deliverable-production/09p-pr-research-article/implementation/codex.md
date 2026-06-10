# Position

Codex's position is that implementation should replace the seeded execution brief with a script-owned research-article lane that mirrors the press-release script pattern, rather than leaving the article as an operator-only "draft through ChatGPT" task. The existing PR campaign package already has the right home for this: `.claude/workspaces/seo/data-led-pr-campaign/scripts/` contains the press-release draft/export scripts, the README declares `research-article.md` as a runtime pack artifact, and the blueprint binds `pr-research-article` to `browser-core` with checkpoint 5. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

The current implementation brief is too shallow for the resolved planning contract. It says to verify approved research, draft raw markdown, save `research-article-mm-dd-yyyy.md`, check resources, and checkpoint, but it does not name the concrete script surfaces, does not enforce PHASE 17 structure, does not define the `[n]` source bijection, does not explain the blocked-data runtime-only branch, and does not resolve how the article gets a recorded run date. The implementation synthesis should treat the current brief as a seed, not as execution-ready.

The smallest implementation that fits the repo is two new script surfaces plus tests:

- `research-article-draft.mjs` for prompt composition, optional `browser-core type`, raw markdown block normalization, runtime artifact writing, and draft-time verification.
- `research-article-deliverables.mjs` for frontmatter-stripped hard markdown export, run-date consistency, placeholder verification, checkpoint notes, and final-review barrier metadata.
- `research-article-scripts.test.mjs` for the article-specific contract cases, modeled on the existing `node:test` fixture style in `press-release-scripts.test.mjs`. `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`

I would not create a new skill, browser pack, schema version, HTML renderer, or website page integration in this leaf. The blueprint says `browser-core` is the phase skill, hard PR deliverables live under `seo/deliverables/pr/`, runtime state lives under `.spec/workspaces/seo/`, and final review later verifies the research-article hard deliverable through deterministic deliverable verification. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workflow/orchestrator/verification.md`

One doc/code tension needs to be resolved during implementation synthesis: the planning decision requires the article hard deliverable date to come from a recorded run date, but the live `research-article.md` template has no `deliverable_run_date` field while the press-release template does. The implementation should either add `deliverable_run_date` to the research-article runtime template without bumping `_schema_version`, or explicitly source the article date from an existing runtime-pack date field if synthesis chooses one. I prefer adding the field to the article runtime artifact because it keeps the article export self-contained and matches the press-release precedent. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`

# Recommended Direction

Use the press-release scripts as the local pattern, but make the research-article lane article-specific instead of a copy with different labels.

`research-article-draft.mjs` should:

- Accept `--runtime-root`, `--draft-markdown`, optional `--browser-core`, optional `--chatgpt-target`, and optional `--prompt-output`, matching the press-release draft flow where the first run can send the prompt and the second run consumes the saved raw markdown block. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`
- Read `business-context.md`, `selected-angle.md`, `research-bundle.md`, `research-qa.md`, and completed `press-release.md` from the runtime root.
- Reject drafting unless `research-qa.md` frontmatter `status` is exactly `approved`; the schema's only QA statuses are `approved`, `revise`, and `blocked`, so the article phase should not invent a second QA verdict. `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- Build one prompt that requires exactly one fenced raw markdown block; the prompt should state the closed-world source rule, PHASE 17 editorial rules, the calculation gate, the `[n]` citation contract, the client-expertise boundary, and the press-release continuity check.
- Require the runtime template's outer shape: `# Research Article`, `## Title`, `## Summary`, and `## Article Body`, then nest the PHASE 17 structure inside `## Article Body` with deterministic heading labels. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`
- Normalize and reject anything except one pure markdown block, as the press-release draft script already does for its own draft body. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`
- Write runtime `research-article.md` from the template with `consumed_research_qa`, `placeholder_scan: clear`, `produced_by_phase: pr-research-article`, `source_inputs` including the press release as continuity context, and the chosen recorded run-date field.
- On calculation-gate failure, write the labeled `RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED` methodology brief into runtime `research-article.md` only, write a runtime revision request note, write no hard deliverable, and exit non-zero with a specific blocked-data error code. The source prompt requires the blocked label when calculated findings are unavailable, and the planning synthesis resolved that blocked material stays out of `seo/deliverables/pr/`. `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

`research-article-deliverables.mjs` should:

- Read runtime `research-article.md`, `research-qa.md`, `press-release.md`, `research-bundle.md`, and any article checkpoint notes from `--runtime-root`.
- Require QA `status: approved`, require article frontmatter `placeholder_scan: clear`, and reject if the article body begins with the blocked-data label.
- Resolve the deliverable date from the article's recorded run-date field, with an optional `--run-date` allowed only when it matches that field. This should mirror the press-release export rule that rejects run-date forks instead of silently renaming deliverables. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`
- Export only markdown to `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`; no PDF, no HTML, no styling-source behavior.
- Write runtime notes such as `research-article-deliverable-notes.json` with checkpoint 5, handoff `PCC-DLPR-007`, final-review barrier `PCC-DLPR-011`, continuity result, source-bijection result, and hard deliverable path. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

Verification should be script-owned, not left to a human checklist:

- `assertResearchArticleShape`: outer template shape exists; PHASE 17 headings exist in order inside `## Article Body`; the main ranking/comparison table is a real markdown table; suggested graphics stay as prose future-page notes, not assets.
- `assertCitationBijection`: every inline `[n]` marker resolves to exactly one terminal `## Sources` entry; every source entry is used or explicitly marked background; no non-numeric bracket markers remain.
- `assertSourcesFromEvidenceLedger`: each source entry matches a source owner/title/URL or stable identifier present in the `research-bundle.md` evidence ledger.
- `assertCalculationFidelity`: numeric claims, rankings, table cells, denominators, formulas, and proxy labels are present in the approved research bundle or QA artifact; unsupported digit-bearing claims fail, following the press-release supported-claim precedent. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`
- `assertPressReleaseContinuity`: campaign name, index/phrase, headline numbers, rankings, and caveat strength do not contradict `press-release.md`; on conflict, the research bundle and QA verdict win, and the script records an article gap instead of treating the press release as fact authority.
- `assertNoPlaceholders`: use the shared scanner for both runtime body and hard markdown, because the framework's deterministic deliverable verification also treats placeholder-free canonical deliverables as a progression condition. `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`; `.claude/workflow/orchestrator/verification.md`

# Risks

- **Recorded-date ambiguity.** The current article template lacks `deliverable_run_date`, so blindly following the planning text would either use the write-time clock or borrow a date from another artifact. Both are weaker than the press-release precedent. The implementation plan must choose and test one source.
- **False confidence from QA approval.** `status: approved` is the entry gate, but the article can still drift while drafting. The implementation must verify the produced article body, not just the upstream QA file.
- **Citation placeholders hidden by numeric markers.** The shared placeholder scanner intentionally catches uppercase bracket tokens, while `[1]` citations are valid. Article-specific citation verification must sit beside the placeholder scanner so unresolved citation notes cannot slip through as "not placeholders."
- **Over-copying press-release behavior.** The article must reuse the script shape, not the press-release content rules. PDF rendering, styling provenance, boilerplate requirements, and quote-specific checks belong to the press-release lane only.
- **Blocked branch artifact leakage.** A blocked methodology brief in `seo/deliverables/pr/` would look like a client deliverable and would confuse final-review verification. The blocked branch must remain runtime-only and non-successful.
- **Long-output truncation.** The draft prompt/output flow must preserve the press-release two-pass pattern and explicitly handle continuation before normalization; otherwise a partial article can pass superficial file-existence checks.

# Simpler Alternative

A simpler but weaker implementation is a single `research-article-draft.mjs` that both writes runtime `research-article.md` and exports the hard markdown immediately after validation. I do not recommend that as the main path because the repo already separates press-release drafting from deliverable export, and the article has a checkpoint/export boundary even without PDF rendering. Keeping two scripts makes reruns, date checks, blocked-data handling, and checkpoint notes easier to verify.

# Checklist

## Implementation plan corrections

- [ ] Rewrite the seeded implementation brief so it no longer says only "Draft article in raw markdown through ChatGPT."
- [ ] Add the exact target files: `scripts/research-article-draft.mjs`, `scripts/research-article-deliverables.mjs`, and `tests/research-article-scripts.test.mjs`.
- [ ] Resolve the recorded-run-date source before coding; preferred: add `deliverable_run_date` to runtime `research-article.md` frontmatter/template without changing `_schema_version`.
- [ ] Carry forward the planning decision that blocked-data output is runtime-only and produces no hard deliverable.

## Draft script

- [ ] Parse the same core flags as `press-release-draft.mjs`.
- [ ] Require runtime inputs: `business-context.md`, `selected-angle.md`, `research-bundle.md`, `research-qa.md`, and `press-release.md`.
- [ ] Require QA `status: approved`.
- [ ] Build and optionally send the browser-core prompt.
- [ ] Normalize exactly one fenced markdown block.
- [ ] Enforce outer template shape and PHASE 17 inner structure.
- [ ] Enforce main table presence.
- [ ] Enforce `[n]` plus `## Sources` bijection.
- [ ] Enforce evidence-ledger source matching.
- [ ] Enforce calculation fidelity and unsupported numeric claim rejection.
- [ ] Enforce press-release continuity without treating the press release as fact authority.
- [ ] Run shared placeholder scanning.
- [ ] Write runtime `research-article.md`.
- [ ] Write runtime-only blocked-data artifact/content and fail when the calculation gate fails.

## Deliverable script

- [ ] Read runtime `research-article.md` and required context files.
- [ ] Reject blocked-data runtime articles.
- [ ] Resolve and verify recorded run date.
- [ ] Export `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`.
- [ ] Strip frontmatter from the hard deliverable.
- [ ] Run placeholder and citation checks on the hard deliverable.
- [ ] Write checkpoint/handoff/final-review notes for checkpoint 5, PCC-DLPR-007, and PCC-DLPR-011.

## Tests

- [ ] Draft rejects non-fenced or multi-block ChatGPT output.
- [ ] Draft rejects missing or out-of-order PHASE 17 sections.
- [ ] Draft rejects a missing markdown table.
- [ ] Draft rejects unsupported numeric claims.
- [ ] Draft rejects source footer entries absent from the research bundle evidence ledger.
- [ ] Draft rejects `[n]` markers without matching `## Sources` entries and unused source entries without an explicit background mark.
- [ ] Draft rejects press-release continuity drift on campaign name, headline numbers, rankings, and caveat weakening.
- [ ] Draft writes `research-article.md` with `consumed_research_qa`, `placeholder_scan: clear`, client/run fields, and the recorded run date.
- [ ] Blocked-data branch writes runtime-only blocked content and no hard deliverable.
- [ ] Deliverable export rejects date forks.
- [ ] Deliverable export writes frontmatter-free hard markdown and checkpoint notes.

## Rebuttal Addendum

Claude's implementation position mostly confirms the same direction Codex proposed: add `research-article-draft.mjs`, `research-article-deliverables.mjs`, and `research-article-scripts.test.mjs`; reuse the press-release two-step `browser-core` drafting seam; gate on `research-qa.md` frontmatter `status: approved`; require completed `press-release.md` for PCC-DLPR-006 continuity; keep the hard output markdown-only; and record a draft-time run date instead of deriving filenames from export time. That convergence is strong enough that synthesis should treat the two-script article lane as the settled implementation shape, not as a remaining fork. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`; `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

I would tighten four parts of Claude's proposal before it becomes the execution brief.

First, "mirror the sibling exactly" is too strong. The implementation should mirror the press-release script conventions, not its content contract. The press-release draft script validates PHASE 16 headings inside `## Body`, a quote requirement, boilerplate, media contact rules, PDF render handoff, and press-release-specific notes. The research article should reuse the flag flow, fenced-block normalization, runtime frontmatter writing, run-date consistency, placeholder scanner import, and `node:test` harness, while keeping article-only assertions for PHASE 17, source bijection, calculation fidelity, and markdown-only export. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

Second, the source footer heading should not silently change from the planning contract. Claude's prompt sketch uses terminal `### Sources` entries, while the synthesized planning brief explicitly settled on inline `[n]` markers plus a terminal `## Sources` section, and the source prompt names "Sources / references footer" without requiring it to stay a third-level subsection. Synthesis should keep `## Sources` unless it deliberately reopens that planning decision; the validator can still require that the PHASE 17 article content lives under `## Article Body` and that `## Sources` is the final terminal section. `issues/open/pr-blueprint-phasing/03-deliverable-production/09p-pr-research-article/planning/plan.md`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

Third, Claude's blocked-data branch is cleaner than my first independent wording, but synthesis should say it precisely. I originally allowed the labeled blocked methodology brief to land in runtime `research-article.md`; Claude instead writes `research-article-blocked-brief.md` and throws without producing the canonical runtime article. The latter better prevents a blocked branch from masquerading as a successful draft because the approved-path runtime artifact uses `placeholder_scan: clear` and becomes the source for hard export. The implementation plan should require runtime-only sidecar files for the blocked brief and revision request, no hard deliverable, no successful `research-article.md`, and a deliverables script rejection for absent or blocked article state. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workflow/orchestrator/verification.md`

Fourth, source verification needs to be stricter than "source name matches the evidence ledger." Claude is right to reuse the sibling's `extractEvidenceSourceNames` approach as a starting primitive, but the planning decision requires each `## Sources` entry to carry evidence-ledger fields verbatim: publisher or source owner, title, URL or stable identifier, access status, and usage notes when the source backs a specific claim. The article validator should therefore parse source entries into a richer record and match them against the research-bundle evidence ledger, not only check that a normalized source name appears somewhere. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`; `issues/open/pr-blueprint-phasing/03-deliverable-production/09p-pr-research-article/planning/plan.md`

I agree with Claude's correction that the press release must be excluded from the numeric-support corpus. The press release is continuity context, not factual authority; supported numeric claims should come from `business-context.md`, `selected-angle.md`, `research-bundle.md`, and `research-qa.md`, while `press-release.md` is used only to detect contradictions in campaign name, index/phrase, headline numbers, rankings, and caveat strength. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`

I also agree with Claude on the date resolution: add `deliverable_run_date` to the article runtime artifact and template without a `_schema_version` bump, then have the export script reject `--run-date` or existing notes that fork from that field. The README already documents the press-release precedent and the live research-article template currently lacks the field, so implementation synthesis should record this as the one doc/code tension to resolve in code. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`

Net: adopt Claude's two-script/test harness detail, sidecar-only blocked branch, marker-regex caution, and press-release-as-continuity-only boundary; keep Codex's stricter `## Sources` contract, richer evidence-ledger matching, explicit doc/code tension for `deliverable_run_date`, and "reuse the sibling conventions without copying press-release-only behavior" framing.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-10: Added Codex independent implementation position, recommending a script-owned research article draft/export lane with article-specific structure, citation, calculation, continuity, blocked-branch, and run-date verification.
- 2026-06-10: Added Codex rebuttal addendum, accepting the converged two-script implementation shape while tightening the source footer heading, blocked-data sidecar handling, evidence-ledger verification, and article-specific reuse boundary.

