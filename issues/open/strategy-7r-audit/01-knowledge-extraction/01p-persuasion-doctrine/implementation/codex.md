# Position

Codex's implementation position: do this as a documentation-only extraction with a short implementation-plan migration before any file authoring. The synthesized planning brief is execution-grade, but the implementation brief is still a pending scaffold, so the first implementation-planning act must be to rewrite `implementation/plan.md` from the approved planning decision instead of letting an implementer infer execution order from `planning/plan.md` alone. The lifecycle is already in `I-draft`, so this is the right phase for that position, but the execution contract is not yet ready to run. `issues/.scripts/lifecycle.ts`

The actual implementation should create one host-shaped concept directory at `.claude/skills/_shared/libraries/persuasion-doctrine/`, with three OKF content docs and one host-style `INDEX.md`. The target framework's shared-library home is directory-per-concept in practice, and existing multi-file concept directories use local uppercase `INDEX.md` files. `.claude/skills/_shared/libraries/`; `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`; `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`

The source-to-output map should stay literal: `resonance-model.md` becomes the ordering-law doctrine, `relatability-model.md` becomes the mirror-before-lead doctrine, and `three-brain-blueprint.md` becomes the six-part four-brain page-blueprint doctrine. The source files are small enough that implementation should be a careful manual extraction, not a generator, parser, or abstraction. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/resonance-model.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/relatability-model.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/three-brain-blueprint.md`

# Recommended Direction

Rewrite `implementation/plan.md` first so the implementation contract has concrete surfaces, then execute it in place with no staging directory and no new tooling. The contract should name five workstreams:

1. Create `.claude/skills/_shared/libraries/persuasion-doctrine/`.
2. Author `resonance-model.md`, `relatability-model.md`, and `three-brain-blueprint.md` as OKF concept documents.
3. Author `INDEX.md` as host navigation only: uppercase, no frontmatter, contents-and-spine bullets.
4. Run a preservation pass against the three source files.
5. Run a machinery-exclusion and OKF-conformance verification pass.

For OKF, each component doc should start with YAML frontmatter containing non-empty `type`, plus `title`, `description`, `tags`, and `timestamp`; omit `resource` because these are abstract methodology concepts, not tangible assets. Body structure should use headings, lists, and tables, with source provenance under `# Citations`. This follows the upstream OKF v0.1 spec while preserving the host's uppercase `INDEX.md` convention rather than introducing a strict lowercase OKF `index.md` bundle. https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf

Do not add `SKILL.md`, registration, spawn wiring, runtime injection, validators, schemas, package scripts, or dependencies in this leaf. The framework's skill and library machinery already has places for executable skills and shared validator libraries; this leaf is pure knowledge capture. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/skills/_shared/libraries/`

# Risks

1. **Fidelity loss is the main risk.** The three source files are concise, but the extraction can still lose the ordering law, the seven relatability mechanisms, the FCB quadrant orders, the diffusion/chasm bridge, or the honesty laws if the implementer writes a polished summary instead of a preservation document. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/resonance-model.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/relatability-model.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/three-brain-blueprint.md`

2. **The pending implementation brief can mislead execution.** It still says "Pending planning approval" across the major sections, so a direct `implement-issue` run before migration would have to reconstruct the contract from planning history. The safer implementation-planning stance is to rewrite the brief now, then execute later. `issues/open/strategy-7r-audit/01-knowledge-extraction/01p-persuasion-doctrine/implementation/plan.md`

3. **OKF and host navigation can be conflated.** OKF reserves lowercase `index.md`; this repo's local library convention uses uppercase `INDEX.md`. The component docs should follow OKF, while the local `INDEX.md` remains a host index. `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`; `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`

4. **Machinery text can leak from source.** `three-brain-blueprint.md` includes brand-shell SVG/embed mechanics that the planning decision explicitly excludes. The implementation should carry the doctrine and leave `brain.svg`, `viewBox`, `clipPath`, and region-coordinate mechanics out. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/three-brain-blueprint.md`

# Simpler Alternative

The simplest viable path is a four-file manual extraction plus command-line verification. Do not build an OKF generator, do not add a schema package, and do not create a temporary staging tree. The source corpus is only three markdown files, the target output is four markdown files, and this repo already accepts hand-authored shared-library markdown as canonical knowledge. `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`; `.claude/skills/_shared/libraries/motion-vocabulary/README.md`

If the implementer wants extra confidence, use short one-off shell checks only: `rg` for excluded machinery tokens, `rg` for required doctrine terms, and a local YAML-frontmatter parse using the project's existing shell/runtime rather than adding dependencies. That keeps the work aligned with the issue's "knowledge only" boundary. `.claude/docs/framework-overview.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before execution; remove all "Pending planning approval" placeholders and add concrete target surfaces.
- [ ] Create `.claude/skills/_shared/libraries/persuasion-doctrine/`.
- [ ] Write `resonance-model.md` with OKF frontmatter and structural markdown covering old -> limbic -> new, the three-layer gate table, old-brain priming checklist, recon-corpus tagging rubric, downstream R2/R3/R4 use, and "frame before you inform."
- [ ] Write `relatability-model.md` with OKF frontmatter and structural markdown covering mirror-before-lead, recognition before persuasion, all seven mechanisms, the relatability test, relatability-vs-resonance table, phase-use notes, and anti-patterns.
- [ ] Write `three-brain-blueprint.md` with OKF frontmatter and structural markdown covering the six-part four-brain-system model, trust decomposition, lead-with-Relevance rationale, FCB grid, diffusion/chasm bridge, VOC-sourced-copy rule, and cite-then-translate discipline.
- [ ] Write `INDEX.md` uppercase with no frontmatter; list the three component docs and name the ordering-law through-line without adding 07s cross-library coherence.
- [ ] Omit `resource` from all three OKF frontmatter blocks; these docs describe abstract methodology concepts.
- [ ] Do not create `SKILL.md`, lowercase `index.md`, scripts, package config, schema files, or registration wiring in `persuasion-doctrine/`.
- [ ] Run a fidelity check against all three source files: every required law, table, mechanism, caveat, and rubric from the planning checklist appears in the new docs.
- [ ] Run a machinery-exclusion scan against the output directory for `inputs`, `produces`, `handoff`, `clipPath`, `viewBox`, `brain.svg`, injection wiring, and skill/spawn frontmatter keys.
- [ ] Run an OKF frontmatter check confirming each component doc starts with parseable YAML and a non-empty `type`.
- [ ] Confirm no strict lowercase `index.md` exists in the new directory.

## Rebuttal Addendum

Claude's implementation position is directionally right on the execution mechanics: fidelity loss is the real hazard, `three-brain-blueprint.md` is the riskiest source because the excluded SVG/embed mechanics sit close to in-scope doctrine, and the verification lanes should be separated into machinery scan, OKF frontmatter parse, and source-to-target fidelity trace. That should be adopted into the synthesized implementation plan. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/three-brain-blueprint.md`; `issues/open/strategy-7r-audit/01-knowledge-extraction/01p-persuasion-doctrine/planning/plan.md`

The gap is that Claude's position starts at file authoring, while the live implementation brief is still a pending scaffold. That is not a harmless paperwork issue: `implement-issue` is supposed to execute `implementation/plan.md`, and this one still says "Pending planning approval" across its scope, deliverables, execution structure, regression checklist, and grounding anchors. The synthesis should therefore make the first step an implementation-plan migration, then fold Claude's fidelity-first execution order into that migrated plan. `issues/open/strategy-7r-audit/01-knowledge-extraction/01p-persuasion-doctrine/implementation/plan.md`; `issues/.scripts/lifecycle.ts`

I would also soften two of Claude's implementation constraints before synthesis. First, "preserve the source body structure verbatim" is too strong: the output needs source-faithful doctrine, not source-identical prose, because OKF asks for structural markdown and the planning decision requires stripping machinery and organizing provenance under `# Citations`. Faithful transcription should preserve every law, table, rubric, test, caveat, and relationship, while allowing heading normalization and local wording needed to remove engine coupling. `issues/open/strategy-7r-audit/01-knowledge-extraction/01p-persuasion-doctrine/planning/plan.md`; https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf

Second, the proposed "no body H1 except `# Citations`" rule is unnecessary and risks creating a local style rule that neither the host library convention nor OKF requires. OKF says the body is standard markdown and names `# Citations` as a conventional heading; it does not require every other body heading to be H2. The implementation plan can simply require structural markdown plus a `# Citations` provenance section, leaving heading depth to the final docs' readability. https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf

Net: adopt Claude's fidelity-first verification detail, keep my plan-migration gate, and avoid turning incidental formatting preferences into acceptance criteria. The synthesized implementation plan should be a conservative four-file extraction contract: migrate `implementation/plan.md`; create the directory; author the three OKF content docs; author host-style `INDEX.md`; verify fidelity, OKF conformance, machinery exclusion, and absence of `SKILL.md`/lowercase `index.md`.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Initial independent implementation position: recommended migrating the pending implementation brief first, then executing a four-file documentation-only extraction into `.claude/skills/_shared/libraries/persuasion-doctrine/` with OKF component docs and a host-style `INDEX.md`.
- Implementation rebuttal addendum: accepted Claude's fidelity-first execution lanes, kept the implementation-plan migration as a hard pre-execution gate, and rejected unnecessary verbatim-body / H1-only formatting constraints.
