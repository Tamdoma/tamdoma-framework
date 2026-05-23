# Position

Codex agrees with the planning brief's core diagnosis: content completeness is currently documented as a universal `design-create-mockup` obligation, but the executable rule is attached to selected subroutines and to `data-section` markup. That violates the framework shape where a blueprint phase can select exact subroutine targets, or omit targets and delegate local planning, while still expecting the skill-wide contract to hold (`.claude/workflow/skill-shape-contract.md`). The fix should move production-blocking enforcement to an explicit phase-boundary verification phase, because deeper fidelity checks are modeled as adjacent `test-verify` phases after risky transformations, not as hidden hook behavior or open-ended review (`.claude/docs/phase-lifecycle.md`; `.claude/docs/validation.md`).

The right home is `test-verify/verify/mockup-content-coverage`, backed by a shared deterministic library under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`. This matches the framework's hierarchy of workspace, blueprint, phase, skill, and subroutine, and it reuses the existing `test-verify` role for narrow cross-reference checks instead of adding a parallel peer skill (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/docs/validation.md`). The library should mirror the repo's existing `humanizer-validator` pattern: an `INDEX.md`, fixture corpus, strongly typed Bun scripts, and small reusable parsing modules.

The plan should keep the existing in-skill census only as local authoring guidance unless it is converted to call the new shared algorithm. Leaving `Paragraph Census (BLOCKING)` as a `data-section`-bound rule in the design subroutines while adding a phase-boundary verifier would preserve the same doc/code tension in a quieter form. The production-blocking authority should be singular: the `test-verify` phase fails or passes coverage, and the design skill may run advisory local checks while building.

# Recommended Direction

Implement the issue as a verifier-first framework change:

1. Add `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` with `INDEX.md`, `kit/fixtures/`, `scripts/lib/`, a CLI runner, and a fixture runner. Use the existing shared validator layout as the local pattern, not a prose-only library.
2. Parse writer deliverables from the current `write-content` contract: read `manifest.yaml`, prefer `units[]` entries, resolve each `path`, strip YAML frontmatter, truncate at `<!-- METADATA -->`, honor section markers, skip fenced code blocks, and emit prose paragraphs with source file and line numbers. The verifier may support legacy `pages[]` only if existing runtime artifacts require it, but the new contract should target the live manifest shape.
3. Parse mockup HTML with an HTML parser already available in the project dependencies, not regex. Strip scripts, styles, and comments, then build both a normalized whole-document corpus and per-element excerpts from text-bearing elements.
4. Match by deterministic normalized substring containment for the first implementation. Do not add LLM judgment, semantic equivalence, or edit-distance thresholds unless later fixtures prove substring matching is too brittle and the threshold is explicitly documented.
5. Add `<!-- mockup-skip: <reason> -->` as a writer-side suppression marker immediately above a paragraph. Empty reason after trim must halt/fail the verifier, mirroring the existing `pv-skip` strictness without refactoring unrelated humanizer code.
6. Add `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`, update `test-verify/SKILL.md`, and have the subroutine call the shared runner through the handoff inputs. The log should group results by writer file and paragraph: `MATCHED`, `MISSING`, or `SKIPPED`, with citations.
7. Rebind `.claude/skills/design-create-mockup/SKILL.md`: the Universal Rules row should name the verifier as the authoritative executable owner, the Final Verification section should mention the phase-boundary verifier, and the existing subroutine census text should be demoted or redirected to the shared algorithm.
8. Insert the verifier phase immediately after every blueprint phase that invokes `design-create-mockup`, before the operator checkpoint is satisfied and before design audit output is treated as enough to advance. This aligns with checkpoint behavior where adjacent verification phases belong before user review (`.claude/docs/phase-lifecycle.md`).
9. Update `.claude/docs/reference-index.md` in the existing `## Shared` table for the new library, update the `design-create-mockup` and `test-verify` rows, and keep related docs honest.
10. Wire fixture verification into `package.json` and `framework:verify`, because the repo already treats fixture-backed shared validators as part of deterministic verification (`.claude/docs/architecture.md`; `.claude/docs/validation.md`).

# Risks

Highest risk: pairing writer files to mockup files incorrectly. The plan should not rely on filename guessing alone. The verifier should use the design phase handoff and writer manifest as the source of truth, then apply explicit pairing rules for homepage variants versus page mockups.

Second risk: under-counting writer prose. Current writer output uses frontmatter, `<!-- section: id -->` comments, H2/H3 structure, and a required metadata boundary. The extractor must preserve real body paragraphs while excluding metadata, headings-as-structure, tables, and non-prose list scaffolding. A loose markdown splitter would either fail valid mockups or miss dropped paragraphs.

Third risk: false confidence from keeping the old census wording. If `build/variant-builder`, `build/page-builder`, and the finalizers still claim a blocking `data-section` census, future operators may treat that local check as equivalent to the verifier. The implementation should make the old checks explicitly non-authoritative or shared-algorithm-backed.

Fourth risk: blueprint ordering. Existing blueprints place `design-create-mockup` before design impeccable audit phases. Missing content is a more basic validity failure than design smell, so content coverage should run before or as the first adjacent verifier after the mockup phase.

Fifth risk: expanding scope into hook enforcement. Hooks already perform deterministic deliverable checks, but semantic/fidelity checks are modeled as explicit verification phases (`.claude/docs/validation.md`). A posttool hook on every mockup write would make iterative design brittle and is outside the issue.

# Simpler Alternative

The smallest acceptable version is a `test-verify` subroutine plus one shared Bun runner with fixtures, leaving the in-skill census steps in place but changing their wording to advisory and naming the verifier as authoritative. That is preferable to deleting all census references or building a new peer skill.

I would not start by refactoring existing humanizer validator parsing helpers into a generic markdown package. The skip-marker and metadata-boundary behavior can be mirrored in the new library, and broader DRY cleanup can wait until both validators prove they need a common base.

# Checklist

- [ ] Keep `test-verify` as the verifier home; reject a new peer skill unless synthesis finds a missing capability in the current testing skill.
- [ ] Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md`.
- [ ] Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/` with typed writer extraction, HTML extraction, normalization, matching, report, and skip-marker modules.
- [ ] Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts`.
- [ ] Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts`.
- [ ] Add fixture cases for pass, fail, suppression honored, empty reason fail, metadata boundary, no `data-section`, variant fan-out, page mockups, and apply-change residue.
- [ ] Use `write-content` manifest `units[]` as the current writer inventory contract; document any legacy compatibility separately if needed.
- [ ] Strip writer metadata at `<!-- METADATA -->` before paragraph extraction.
- [ ] Track writer paragraph source file, start line, end line, normalized text, original excerpt, and optional skip reason.
- [ ] Parse mockup HTML through a structured HTML parser from existing dependencies.
- [ ] Treat `script`, `style`, comments, and non-rendered metadata as non-content.
- [ ] Emit PASS only when every unsuppressed writer paragraph is found in every required mockup target for its pairing group.
- [ ] Emit FAIL for missing paragraphs, empty suppression reasons, malformed pairings, unreadable writer files, unreadable mockup files, or incomplete writer manifests.
- [ ] Add `test-verify/subroutines/verify/mockup-content-coverage.md` in the existing concise subroutine style.
- [ ] Update `test-verify/SKILL.md` frontmatter description and subroutine catalog.
- [ ] Update `design-create-mockup/SKILL.md` Universal Rules and Final Verification sections.
- [ ] Demote or redirect `data-section` paragraph census language in the design mockup build/finalize subroutines so it no longer presents itself as the production-blocking rule.
- [ ] Update all blueprints that invoke `design-create-mockup` with an adjacent `test-verify` phase using `verify/mockup-content-coverage`.
- [ ] Place the new verifier before the design checkpoint is considered satisfied.
- [ ] Update `.claude/docs/phase-lifecycle.md` if its existing "after every design-prefixed phase" wording is not considered precise enough for mockup content coverage.
- [ ] Update `.claude/docs/reference-index.md` rows for the new shared library, `test-verify`, and `design-create-mockup`.
- [ ] Wire the fixture runner into `package.json` and `framework:verify`.
- [ ] Run the new fixture script directly.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Codex largely agrees with Claude's independent position. Claude correctly identifies the same root cause: a skill-wide content invariant is currently bound to selected `design-create-mockup` subroutines and a `data-section` census, while the framework permits exact selected-subroutine dispatch and omitted-target local planning (`.claude/workflow/skill-shape-contract.md`). Claude is also right that the durable home is a `test-verify` phase immediately after `design-create-mockup`, because deeper semantic or fidelity checks belong in explicit verification phases rather than implicit hook behavior (`.claude/docs/phase-lifecycle.md`; `.claude/docs/validation.md`).

The main place I would tighten Claude's recommendation is the mockup HTML extraction implementation. Claude's risk section says performance can be handled through "lightweight regex-based text extraction (no full DOM parse needed)". I disagree. The issue exists because markup conventions made the old check silently conditional. A regex extractor risks creating a new markup-shaped condition in a different costume. The repo already has HTML parsing dependencies available, including `node-html-parser` and `parse5`, and other fixture-backed framework scripts already use parser-based post-render verification patterns. The synthesized plan should require a structured HTML parser for the production verifier, with fixtures covering inline tags, nested text-bearing nodes, comments, scripts, styles, and no `data-section` attributes. Regex can remain acceptable only inside narrow fixture assertions, not as the core extraction engine.

I also want synthesis to be more precise than Claude on writer manifest shape. Claude says page-mockup mode should match `[page-type].html` to content files via `content_path/manifest.yaml`, but its writer extraction section still frames the algorithm as "split the writer markdown file" and the existing planning brief mentions pair-by-pair checks in general terms. The implementation plan should name the manifest contract explicitly: read `manifest.yaml`, prefer the current `write-content` `units[]` inventory, resolve each unit `path`, and strip content at the required `<!-- METADATA -->` delimiter before paragraph extraction. Legacy `pages[]` support should be added only if implementation finds live fixtures or runtime artifacts that still require it. This keeps the verifier bound to the real upstream content deliverable rather than filename guesses (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`).

On the in-skill census, I agree with Claude's staged approach but would word the contract more strongly. Keeping the existing census as early authoring feedback is fine. Keeping any "BLOCKING" or "authoritative" implication in those subroutine files is not. The synthesis should require one of two states: either those steps call the shared library and are no longer `data-section` dependent, or their text is demoted clearly to advisory self-checks whose failures prompt local repair but whose production authority belongs to `test-verify/verify/mockup-content-coverage`. Otherwise the old doc/code tension survives under a new phase-boundary layer.

Claude's blueprint recommendation is directionally right, but synthesis should make ordering explicit. Existing blueprints place `design-create-mockup` next to design impeccable audit phases. Missing writer content is a validity failure before it is a design-quality failure, so `mockup-content-coverage` should run as the first adjacent verification phase after `design-create-mockup`, before any design-audit phase is treated as sufficient checkpoint evidence. This follows the checkpoint model where adjacent verification phases that belong before user review run before the checkpoint gate is satisfied (`.claude/docs/phase-lifecycle.md`).

Finally, I would not carry forward Claude's proposed "configurable minimum paragraph length" without pinning it as a constant in the shared library and fixtures. The issue's user intent says no LLM judgment and substring/text-similarity matching only. A loose configurable threshold can become policy drift. If synthesis keeps a minimum text length, it should be a documented constant with fixture coverage, not an operator-tunable setting.

Net: Claude's plan is the right backbone. Codex recommends synthesis adopt Claude's `test-verify` and advisory-census direction, but harden it with parser-based HTML extraction, manifest-first writer pairing, unambiguous demotion of old `data-section` census authority, verifier-before-design-audit ordering, and pinned non-prose threshold semantics.

## Addendum Log

- 2026-05-23: Codex independent planning position written from `planning/plan.md`, framework docs, and live framework surfaces only. Claude's planning file was not read.
- 2026-05-23: Codex rebuttal addendum written after reading Claude's independent position only up to `## Rebuttal Addendum`; Claude's rebuttal section was not read.
