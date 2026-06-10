# Position

The implementation should treat the synthesized planning brief as the real contract and treat the current implementation brief as stale seed scaffolding. The seed brief still says `journalist-pitch-mm-dd-yyyy.md`, "include public best-practice summary", and "load pitching best-practice guidance"; the planning decision supersedes those with the client-prefixed hard deliverable, the shared `digital-pr-angles` reference library, no new best-practice note, and no new PR-domain writer skill.

Codex's implementation position is to make this a narrow data-led PR package change:

- expand the existing `journalist-pitch.md` runtime template body under its existing three headings;
- add script-owned drafting and hard-deliverable gates beside the existing press-release scripts;
- add focused tests in the existing data-led PR test file or a sibling journalist-pitch test file;
- avoid schema, skill, or library-registration changes unless implementation proves an existing contract cannot represent the result.

The phase is already a `browser-core` checkpoint phase in the blueprint manifest, with `pr-journalist-pitch` scoped to `journalist-pitch` and checkpoint 6 approving the deliverable. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

The hard deliverable contract is `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md`, while the runtime source is `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/journalist-pitch.md`. `.claude/workspaces/seo/data-led-pr-campaign/README.md`

The existing package precedent is script-owned runtime markdown parsing, browser-core prompt dispatch, exact raw fenced-markdown normalization, `research-qa.md` approval gating, placeholder scanning through the shared scanner, and Node test coverage that shells out to the script entrypoints. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs` `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`

# Recommended Direction

Rewrite the implementation plan around three concrete workstreams.

First, update `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md` only in the body. Keep the frontmatter shape and `_schema_version: "1.0.0"` untouched, because the planning decision is a body-internal scaffold expansion rather than a frontmatter contract change. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md` `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json`

The body should keep the existing headings and add operational shape inside them:

- `## Subject Line`: require 3-5 subject line options, including at least one plain evidence-forward option.
- `## Pitch`: require one send-ready 100-200 word body with no visible labels.
- `## Supporting Links`: allow labeled operator-facing rows for press release/article paths, data/visual offers, spokesperson or expert availability, caveats, follow-up timing, beat/geography hooks, and the personalization-field legend.

Second, add a journalist-pitch drafting script beside the press-release script. The lowest-fit path is `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-draft.mjs`, shaped like `press-release-draft.mjs` but with journalist-pitch-specific prompt and validation. It should:

- require `--runtime-root <path>` and `--draft-markdown <path>`;
- optionally accept `--browser-core`, `--chatgpt-target`, and `--prompt-output` like the press-release draft script;
- read `business-context.md`, `selected-angle.md`, `research-bundle.md`, `research-qa.md`, `press-release.md`, and `research-article.md`;
- halt unless `research-qa.md` frontmatter `status` is exactly `approved`;
- compose one ChatGPT prompt that requires exactly one fenced markdown block using `# Journalist Pitch`, `## Subject Line`, `## Pitch`, and `## Supporting Links`;
- accept `REVISION REQUEST:` as a research-gap signal and persist it to `journalist-pitch-revision-request.md`;
- write `.spec/.../journalist-pitch.md` with `produced_by_phase: pr-journalist-pitch`, `consumed_research_qa`, `placeholder_scan: clear`, and a recorded `deliverable_run_date`;
- run deterministic checks before writing: exact heading shape, 3-5 subject lines, 100-200 pitch words, no unresolved placeholders, lowercase mustache personalization tokens only when enumerated under `## Supporting Links`, no backlink or guaranteed-coverage promises, no journalist names/outlet names/contact-list fields, and numeric/data-claim support against the approved input corpus.

Third, add a hard-deliverable script only if implementation wants a separate promotion boundary. My preference is a small `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-deliverables.mjs` rather than mixing promotion into the draft script, because the press-release package already separates draft-time artifact creation from hard-deliverable writing. The pitch version can stay much smaller than `press-release-deliverables.mjs`: read runtime `journalist-pitch.md`, require `research-qa.md` approval, resolve `deliverable_run_date`, write the frontmatter-stripped hard markdown to `seo/deliverables/pr/{client_slug}-journalist-pitch-mm-dd-yyyy.md`, assert placeholder scan clear on both surfaces, and write concise render/checkpoint notes if needed. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`

The tests should be narrow and script-facing:

- prompt mode writes/sends the correct next-step JSON without requiring a real browser;
- draft mode rejects non-fenced output;
- draft mode rejects missing headings or matrix-style multiple pitches;
- draft mode rejects QA status other than `approved`;
- draft mode rejects unsupported numeric claims and unresolved bracket placeholders;
- draft mode allows only lowercase `{{field-name}}` tokens that are listed in the personalization legend;
- deliverable mode writes exactly `{client_slug}-journalist-pitch-mm-dd-yyyy.md` with no frontmatter and reuses the runtime `deliverable_run_date`;
- deliverable mode rejects run-date mismatch if a requested date conflicts with the runtime artifact.

Implementation should also update the implementation `plan.md` during synthesis so the execution checklist no longer says "include public best-practice summary" or the unprefixed output filename. The shared `digital-pr-angles` library is reference-only and not `force_load`ed, and its index maps JT01-JT09 plus journalist filters and pitch output format to this `10p` leaf. `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`

# Risks

- The current implementation brief is behind the planning synthesis. If execution starts from it unchanged, the implementation may create the wrong filename, overbuild a best-practice note, or under-spec the PHASE 20 mold.
- The phrase "validate against the shared header contract" needs a careful implementation reading. Existing runtime templates already include fields beyond the base header (`consumed_research_qa`, `placeholder_scan`, and press-release-specific fields), while `runtime-artifact-header.schema.json` is strict about its own root properties; the safer implementation stance is to preserve the established template/frontmatter precedent and test the required phase fields directly unless a later synthesized execution plan calls for a dedicated journalist-pitch schema. `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`
- Deterministic "no journalist names or outlet names" verification cannot prove that every proper noun is safe. Keep the hard ban in prompt text and add deterministic structural bans for outlet/journalist/contact sections, contact lists, and PHASE 20 matrix artifacts; avoid pretending the script can classify every noun perfectly.
- Over-reusing press-release validation can make the pitch too rigid. Reuse the mechanics, not the PHASE 16 shape checks; the pitch checks should enforce the journalist-pitch body contract, word count, subject-line count, evidence support, and forbidden outreach behavior.
- Lowercase mustache tokens are intentionally allowed, so generic placeholder scanning is necessary but not sufficient. Add a specific mustache-token validator that requires `{{field-name}}` syntax and an explicit legend entry for every token.

# Simpler Alternative

The simpler alternative is one `journalist-pitch-draft.mjs` script that writes both the runtime artifact and the hard deliverable after draft validation. That would be smaller now, but I do not prefer it because it blends draft acceptance with deliverable promotion and diverges from the press-release package's existing two-step script shape. Use it only if synthesis decides the pitch's markdown-only output does not merit a separate promotion boundary.

# Checklist

- [ ] Update the implementation brief before execution so it inherits the synthesized planning decision instead of the original seed scope.
- [ ] Expand `templates/runtime-pack/journalist-pitch.md` body-internal only; do not change frontmatter fields or `_schema_version`.
- [ ] Add a migration note for the journalist-pitch template-body expansion.
- [ ] Add `scripts/journalist-pitch-draft.mjs` beside the press-release draft script.
- [ ] Preserve the existing CLI pattern: `--runtime-root`, `--draft-markdown`, optional `--browser-core`, optional `--chatgpt-target`, optional `--prompt-output`.
- [ ] Require runtime inputs: `business-context.md`, `selected-angle.md`, `research-bundle.md`, `research-qa.md`, `press-release.md`, and `research-article.md`.
- [ ] Gate on `research-qa.md` frontmatter `status: approved`; do not accept proxy statuses.
- [ ] Compose the browser-core prompt with the one-pitch shape, PHASE 20 mold, media-list exclusions, and revision-request behavior.
- [ ] Normalize the raw ChatGPT answer as exactly one fenced markdown block.
- [ ] Reject matrix-style pitch output, extra top-level deliverable types, or missing `# Journalist Pitch` / `## Subject Line` / `## Pitch` / `## Supporting Links`.
- [ ] Enforce 3-5 subject line options.
- [ ] Enforce one 100-200 word pitch body.
- [ ] Enforce no unresolved placeholders through `assertNoPlaceholders`.
- [ ] Add lowercase mustache-token validation and require a personalization legend entry for every token.
- [ ] Enforce no backlink promises, coverage guarantees, media-list fields, outlet-name lists, journalist-name lists, or contact-list sections.
- [ ] Check numeric and data-bearing claims against the approved input corpus.
- [ ] Check pitch text retains selected-angle and QA vocabulary enough to prevent campaign drift.
- [ ] Write runtime `journalist-pitch.md` with resolved frontmatter, `produced_by_phase: pr-journalist-pitch`, `consumed_research_qa`, `placeholder_scan: clear`, and a recorded `deliverable_run_date`.
- [ ] Add `scripts/journalist-pitch-deliverables.mjs` unless synthesis chooses the one-script alternative.
- [ ] Write hard markdown to `seo/deliverables/pr/{client_slug}-journalist-pitch-mm-dd-yyyy.md`, frontmatter-stripped.
- [ ] Reuse the runtime `deliverable_run_date`; reject conflicting requested dates.
- [ ] Add script tests for draft normalization, QA gating, shape validation, claim support, placeholder/mustache behavior, banned outreach artifacts, and hard deliverable naming.
- [ ] Run the focused data-led PR script tests.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test` only if lifecycle state or issue scripts are touched; this implementation should not need that.
- [ ] After both implementation consultant positions and rebuttals exist, synthesize `implementation/plan.md` before execution.

## Rebuttal Addendum

Claude's position is directionally strong and mostly lands in the same implementation lane: paired scripts beside the press-release gates, no new PR-domain skill, no schema bump, template-body expansion only, research QA approval before drafting, and focused script tests. That should be the synthesis baseline.

I would tighten four parts before they become execution contract.

First, "mirror the press-release execution pattern exactly" should mean "reuse the proven mechanics," not "copy every press-release affordance." The press-release pair proves the right local primitive: script-owned browser-core prompt dispatch, fenced markdown import, QA gating, placeholder scanning, run-date reuse, frontmatter stripping, and shell-out tests. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs` `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs` But journalist pitch is markdown-only and has no print template, PDF render, styling provenance, or `pdftotext` lane, so the implementation plan should explicitly reuse the mechanics while keeping pitch-specific deliverable work smaller. `.claude/workspaces/seo/data-led-pr-campaign/README.md`

Second, the required eight `###` subsections under `## Supporting Links` are a useful draft shape, but too rigid as a hard contract unless synthesis chooses them deliberately. The planning decision says labeled operator-facing rows are allowed under `## Supporting Links`; it does not require a fixed subsection taxonomy or fixed order. Requiring every subsection on every pitch risks forcing empty or synthetic rows just to satisfy structure, which cuts against the placeholder-free deliverable rule. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md` `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs` The safer contract is: require the personalization legend and required consumed-output references, allow the other support rows when applicable, and test against the planning-owned categories without making absent non-applicable rows fatal.

Third, the library `INDEX.md` status flip should not be a blocking implementation deliverable for this leaf. The shared library says `10p` remains an open phase until this leaf reconciles the pitch slice, and the index currently carries open rows for JT01-JT09, journalist filters, pitch output format, and proof patterns. `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md` Updating those rows after the implementation lands may be reasonable, but it touches shared methodology bookkeeping, not the runtime pitch delivery path. The implementation synthesis should either mark it as a post-implementation bookkeeping step with exact ownership or omit it from the executable checklist. It should not block the script/template/test work.

Fourth, the evidence-forward subject-line check should not require a numeric claim in every valid campaign. The source and planning brief are data-led, and numeric support checks are good for any number that appears, but "plain and evidence-forward" can also be a named ranking, contrast, local finding, or method-backed fact. `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md` The deterministic gate should require at least one subject line to draw from the approved corpus and should run numeric-claim support when digits appear; it should not reject a valid non-numeric evidence subject just because no digit appears.

I also prefer a softer personalization-token parity rule. Claude is right that lowercase mustache tokens must be parsed separately because the shared scanner intentionally does not catch them. `.claude/skills/_shared/subroutines/detection/placeholder-scanning.mjs` Every used token should be declared in the Supporting Links legend, and every token must be lowercase kebab. But exact parity in both directions can make an operator-facing legend less useful if it lists optional send-time fields. If synthesis wants exact parity, it should state that the legend is "used fields only"; otherwise the safer check is "all used fields declared, no undeclared token usage, no all-caps bracket placeholders."

So my rebuttal position is: adopt Claude's paired-gate implementation and many of the concrete test lanes, but keep the contract scoped to the planning decision rather than letting implementation convenience harden optional support rows, shared-library bookkeeping, or numeric-only subject evidence into blockers.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-10: Added Codex's independent implementation position from the synthesized planning brief and live data-led PR package surfaces.
- 2026-06-10: Added Codex's implementation rebuttal against Claude's independent position.
