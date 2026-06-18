# Position

Codex position: proceed with implementation planning, but treat the current implementation brief as a stale scaffold that must be rewritten during implementation synthesis before execution. The lifecycle state is already `I-draft`, while `implementation/plan.md` still says "Pending planning approval"; the implementation contract should inherit the synthesized planning decision before anyone runs `implement-issue`.

The actual implementation should be a single documentation extraction: create `.claude/skills/_shared/libraries/7r-journey-canon.md` as one flat shared-library markdown file. The repository already uses `.claude/skills/_shared/libraries/` for reusable knowledge libraries, and the only current top-level flat-file precedent there is `html-artifact-fidelity.md`. `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/`; `.claude/skills/_shared/libraries/html-artifact-fidelity.md`.

The source of truth is split: take the 17-phase order from the `phases:` array in the source blueprint frontmatter, and take stage meaning from the body prose. That split is important because the body is readable methodology while the frontmatter is the reliable ordering surface. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`.

The implementation should not create a framework skill, subroutine, schema, blueprint, verifier, or new grouping folder. This leaf is knowledge extraction only; the framework docs distinguish `.claude/` as the engine surface and shared libraries as reusable support material, and the planning decision chose one flat shared-library artifact rather than machinery. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`.

# Recommended Direction

Write the final artifact manually and structurally, not by copying the blueprint wholesale. Use lift-and-strip as the fidelity method, then deliver the result as a compact reference with these sections:

- Purpose and boundary.
- Canon at a glance.
- 17-phase spine table.
- Checkpoint model.
- Scope-bearing phases.
- Dependency map.
- Operating laws.
- Cross-reference stubs.

The 17-phase spine table is the core deliverable. It should include every phase in canonical order, grouped by R-stage, with columns for phase, R-stage, customer threshold or method intent, scope lens, checkpoint kind, and methodology output. The R0 rows should explicitly say prelude / method intent / no threshold rather than leaving the question cell blank. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`.

Keep checkpoint semantics two-tiered. The source frontmatter marks five checkpoint booleans, but the prose names four R-boundary commitment checkpoints and then frames `report-build` separately as the commercial close. The canon should therefore distinguish commitment checkpoints from the report-build commercial-close gate. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`.

Translate the dependency map from `phase-input-map.json` into reader-facing prose or a table, preserving report-build's fan-in over the prior-R outputs plus the external pricing catalog. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/7r-journey/phase-input-map.json`.

Use named forward stubs for the 01p persuasion mechanism and 02p substrate section 7 channel map. Do not cite sibling output paths or headings that may not exist yet, because this leaf is parallel in the same knowledge-extraction wave and 07s owns coherence resolution.

# Risks

- The current `implementation/plan.md` is not executable yet. It still carries pending scaffold text, so a direct execution pass would be running from the planning brief rather than from an implementation contract.
- The largest content risk is a machinery leak: copying `skill:` names, `checkpoint:` booleans, phase-contract rows, handoff-hook details, or source skill names into the final canon would violate the engine-free boundary.
- The second content risk is over-normalizing the table until it hides the actual source semantics. R0 is a method prelude, R1-R7 are threshold questions, R4 is belief/worldview framing, and report-build is not an R-boundary commitment checkpoint.
- The dependency section can drift if it is summarized from memory. It should be checked directly against `phase-input-map.json`, especially the `report-build` consumed-artifact list. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/7r-journey/phase-input-map.json`.

# Simpler Alternative

The smallest acceptable execution is one new markdown file with a single 17-phase table, a short checkpoint note, a short dependency note, and the explicit forbidden-token scan. I do not recommend stopping there because the planning decision already requires operating laws, roadmap, scope lenses, and forward stubs; omitting those would make the artifact too thin to serve 07s, 08s, and 10s.

# Checklist

- [ ] First synthesize `implementation/plan.md` so it no longer says "Pending planning approval" and instead carries the concrete execution contract from `planning/plan.md`.
- [ ] Create `.claude/skills/_shared/libraries/7r-journey-canon.md` as one flat markdown file.
- [ ] Source the phase order from the blueprint frontmatter `phases:` array.
- [ ] Source the phase meanings, threshold language, operating fuel, roadmap, checkpoint prose, and operating laws from the body prose.
- [ ] Build a 17-phase spine table with explicit R0 method-intent/no-threshold cells.
- [ ] Encode the two checkpoint kinds separately: four commitment boundaries plus report-build commercial close.
- [ ] Present the four scopes as methodology lenses, not skill-disambiguation machinery.
- [ ] Translate `phase-input-map.json` into a dependency map, including report-build fan-in.
- [ ] Add named-target forward stubs for 01p and 02p only; do not add live sibling output paths.
- [ ] Run a machinery-leak scan against the final file for `phases:`, `skill:`, `checkpoint:`, `Phase Contracts`, `Skill Coverage`, handoff-schema rows, hook failure codes, and source skill names.
- [ ] Verify that `.claude/skills/_shared/libraries/7r-journey-canon.md` does not already exist before writing, then verify after writing that the file contains the full order, scopes, checkpoint split, dependency map, roadmap, operating laws, and forward stubs.

## Rebuttal Addendum

Claude's implementation position is directionally right and should be absorbed into the implementation synthesis rather than treated as a competing path. It confirms the same host-codebase fit: the canon is a pure knowledge artifact, so the flat shared-library file shape is the correct local convention, not a framework skill, subfolder library, verifier package, schema, or blueprint extension. `.claude/skills/_shared/libraries/`; `.claude/skills/_shared/libraries/html-artifact-fidelity.md`; `.claude/docs/llm-context.md`.

The useful correction in Claude's position is that the machinery-leak risk is column-specific, not just token-specific. My independent position already required a forbidden-token scan, but Claude is right that the implementation plan should name the table's likely leak channels before execution: the methodology-output column, scope cells, checkpoint markers, and cross-reference stubs. The scan catches obvious engine tokens such as `skill:`, `checkpoint:`, Phase Contracts rows, handoff hook terms, and source skill names, while the human review must also verify that output cells use concept names instead of filenames or skill names. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`.

I also agree with Claude's build-order recommendation with one constraint: use it as an execution sequence inside the synthesized `implementation/plan.md`, not as a new artifact architecture. Table-first authoring is practical because the 17-phase table becomes the backbone for the checkpoint, scope, dependency, and operating-law sections. That should not expand into a script, generated table pipeline, custom validator, or separate checklist file; the issue's settled scope is still one manually authored markdown library. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`; `.claude/docs/framework-overview.md`.

Claude's expanded forbidden-token list should be adopted, with a small synthesis cleanup. The implementation contract should include the obvious key and machinery tokens (`phases:`, `skill:`, `checkpoint:`, `scope:` as a YAML key, Phase Contracts, Skill Coverage, hook/enforcement identifiers, and the source skill names), plus a separate cross-reference leak check for live `_shared/libraries/` paths and finalized sibling-output paths. Keeping those as two checks makes the intent clearer: the first prevents blueprint machinery from entering the canon, and the second protects the series' files-disjoint promise for 01p and 02p. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`; `issues/open/strategy-7r-audit/01-knowledge-extraction/03p-journey-canon/planning/plan.md`.

The one thing I would not carry forward from Claude's position is line-number dependence as an implementation contract. The plan can cite the live source surfaces and the exact source sections, but execution should not rely on line numbers staying stable in a source file outside this repo. The safer contract is section-and-claim based: order from the frontmatter `phases:` array, meaning from `## Phase Intent`, dependencies from `phase-input-map.json`, and operating laws from the opening thesis plus `## Constraints`. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/7r-journey/phase-input-map.json`.

Net: synthesis should merge Claude's sharper gate and table-build details into the execution brief while preserving my original blocker: `implementation/plan.md` is still a stale scaffold and must be rewritten before `implement-issue` runs. Once synthesized, the implementation plan should say: create one flat `7r-journey-canon.md`, author the spine table first, use two checkpoint marker kinds, use explicit R0 prelude cells, keep scope lenses methodological, translate report-build fan-in directly from `phase-input-map.json`, add only named forward stubs for 01p/02p, then run both the token scan and the human leak review. `issues/open/strategy-7r-audit/01-knowledge-extraction/03p-journey-canon/implementation/plan.md`.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added from the synthesized planning brief and grounded source surfaces; rebuttal remains pending until the peer implementation position exists.
- Codex rebuttal addendum added. Accepted Claude's table-first execution sequence and sharper leak gates, while keeping the scope to one flat manually authored shared-library document and requiring synthesis of the stale implementation plan before execution.
