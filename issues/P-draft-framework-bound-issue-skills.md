# Seeded Framework Issue

## Source Material

The context-anchor methodology adopted in this issue is drawn from a published external pattern. Anyone building or modifying the Tamdoma variants must consult these references during the implementation pass and cite them as the source of the methodology in any new `SKILL.md` and in any planning or implementation `plan.md`. Use the concepts only; cite the URLs as the source, and do not attribute the work to its author by name in prose.

- https://www.aihero.dev/grill-with-docs
- https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/SKILL.md

Scope reminder: only the context-anchoring concepts (docs-first grounding, terminology challenge, live-surface verification, durable capture) are in scope. The user-interview / `AskUserQuestion` / forced question-loop concepts from the same source are explicitly excluded; see `## Constraints And Exclusions`.

## User Intent Snapshot

The issue category skills should talk in the language of the Tamdoma framework itself.

The current global issue skills (`seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, and `explain-issue`) already encode the issue workflow, but they are not explicitly bound to the framework documentation and live framework contracts under `.claude/`. The desired direction is to create Tamdoma-specific global skill variants that preserve the existing issue lifecycle while grounding issue diagnosis, planning, implementation, review, merge, and explanation in `.claude/docs/reference-index.md`, the referenced framework docs, and the relevant live framework files.

Architecture decision: keep these as global user skills only. Do not create local framework-native `admin-` or `meta-` skills for this issue.

Only the context-anchoring concepts from the referenced `grill-with-docs` pattern are in scope. The user explicitly excluded the `AskUserQuestion` / interview-loop portion for now.

## Observed Symptom

The global issue skills can operate on Tamdoma framework issues, but their instructions are mostly workflow-native rather than framework-language-native. They tell the agent how to create, consult, implement, check, merge, and explain issue artifacts, but they do not consistently require the agent to:

- start from `.claude/docs/reference-index.md`;
- use framework docs as the vocabulary map;
- cross-check docs against live framework files;
- name doc/code/user-language mismatches as framework-language tensions;
- preserve resolved terminology and unresolved tensions inside issue artifacts.

This makes it possible for an issue to be procedurally valid while still drifting away from the framework's own concepts, naming, contracts, and documentation map.

## Expected Behavior

There should be Tamdoma-specific global issue skills installed for both Codex and Claude, copied from the existing base issue skills and modified only in the new variants. These variants must remain copies of the originals with a surgical augmentation layer for the linked context-anchoring methodology. They should preserve the current issue workflow, file model, lifecycle states, assistant ownership rules, output standards, support scripts, and verification expectations while adding a framework context anchor layer.

Expected skill names:

- `tamdoma-seed-issue`
- `tamdoma-consult-issue`
- `tamdoma-implement-issue`
- `tamdoma-check-issue`
- `tamdoma-merge-issue`
- `tamdoma-explain-issue`

Expected install roots:

- `C:/Users/ijura/.codex/skills/`
- `C:/Users/ijura/.claude/skills/`

The new skills should use `.claude/docs/reference-index.md` as the first framework lookup surface, then read only the relevant linked docs and live repo files needed for the issue. They should store resolved framework language and unresolved mismatches in issue artifacts, not by directly editing framework docs unless an implementation plan explicitly requires that.

## Violated Framework Intent

The framework is skill-first and documentation-indexed. Its own docs say skill discovery and framework lookup should be grounded in live skill contracts, docs, and the reference index rather than a second stale description layer.

The current issue skills partially satisfy the issue lifecycle, but they do not make the framework documentation and reference index a required language anchor. That leaves a gap between:

- the workflow state machine carried by issue folder prefixes;
- the framework contracts documented under `.claude/docs/`;
- the live framework surfaces under `.claude/skills`, `.claude/workflow`, `.claude/hooks`, `.claude/schemas`, and related roots;
- the terms used in issue plans and consultant positions.

## Framework Context Anchors

Initial anchors for the later consult pass:

- `.claude/docs/reference-index.md` is the required first lookup surface for framework files, purposes, and related docs.
- `.claude/docs/llm-context.md` is the canonical agent-facing quick reference for the framework's vocabulary and skill inventory; treat it as the closest framework analog to a `CONTEXT.md` glossary.
- `.claude/docs/framework-overview.md` is the canonical hierarchy reference (Workspace > Blueprint > Phase > Skill > Subroutine) and the three-zone model (`.claude/` engine, `.spec/` memory, root output).
- `.claude/docs/concepts.md` is the minimal glossary of core terms (Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, Verification gate script).
- `.claude/docs/architecture.md` documents folder ownership boundaries, deliverable placement rules, and hook enforcement areas.
- `.claude/docs/semantic-routing.md` documents catalog-only skill discovery and the role of `SKILL.md` descriptions.
- `.claude/docs/creating-components.md` documents framework-native skill shape, naming, kit/library structure, input manifests, and validation expectations.
- `.claude/docs/naming-convention.md` documents skill naming constraints and category prefixes.
- `.claude/docs/validation.md` documents the layered quality gate stack (checklists, schemas, handoff, placeholder detection, state machine, deterministic verification) used as evidence by review and check work.
- `.claude/docs/phase-lifecycle.md` documents the per-phase execution loop (skill run, log, deterministic verification, shared promotion, checkpoint or auto-advance).
- `.claude/workflow/skill-shape-contract.md` documents the durable framework skill contract, subroutine dispatch shape, and `handoff.subroutines` semantics.
- `.claude/skills/_principles/principles-*.md` carry per-category quality standards used as evidence in review findings.
- Existing global skill copies live under `C:/Users/ijura/.codex/skills/*-issue/` and `C:/Users/ijura/.claude/skills/*-issue/`.

Important language decision:

- Use only the context-anchoring part of `grill-with-docs`: docs-first grounding, terminology challenge, live surface verification, and durable capture.
- Do not import its user-interview mechanism, `AskUserQuestion`, or a forced question loop. That is explicitly deferred.

## Per-Skill Anchor Map

Different lifecycle steps must ground against different doc surfaces. Each Tamdoma variant should treat the following as its primary anchor surface and pull additional docs from `.claude/docs/reference-index.md` as the issue demands.

- `tamdoma-seed-issue` -> `framework-overview.md`, `architecture.md` to pin ownership classification and surface the framework boundary the symptom touches.
- `tamdoma-consult-issue` -> `reference-index.md` across all eleven top-level sections (Skills, Principles, Shared, Documentation, Workflow, Guides, Schemas, Agents, Hooks, Root Artifacts, Integration Docs); plus `llm-context.md` and `framework-overview.md` for vocabulary anchoring during synthesis.
- `tamdoma-implement-issue` -> the `Related Docs` column of `reference-index.md` for every file the implementation touches; plus `naming-convention.md` and `skill-shape-contract.md` whenever a new skill, subroutine, or schema field is added.
- `tamdoma-check-issue` -> `validation.md`, `naming-convention.md`, `skill-shape-contract.md`, and `_principles/principles-*.md`; severity-ordered findings cite these as evidence rather than naming a generic concern.
- `tamdoma-merge-issue` -> `reference-index.md` (mandatory pre-merge audit covering every added, renamed, or removed file), plus `system-diagrams.md` when flow diagrams may have drifted.
- `tamdoma-explain-issue` -> `concepts.md`, `framework-overview.md`, and `llm-context.md`; the "How the system actually works" section pulls canonical definitions from these three rather than paraphrasing.

## Activation And Out-Of-Tamdoma Fallback

The Tamdoma variants must not run their context-anchor methodology in non-Tamdoma repos. Without an explicit activation rule, the LLM may pick a Tamdoma variant inside a consumer project because the description matches the user's wording.

Activation signal:

- Treat the working directory (or, when an active issue worktree exists, the worktree's main checkout) as Tamdoma context only when both of these markers are present:
  - `.claude/docs/reference-index.md`
  - `.claude/workflow/orchestrator.md`

Fallback rule:

- When activation markers are absent, the Tamdoma variant must defer to the generic original (`seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `explain-issue`) and produce no Tamdoma-specific anchor capture.
- Do not stop work or refuse the request; simply reduce to the original's behavior.
- For `tamdoma-seed-issue`, which by design runs inside a consumer project, the activation rule applies to the framework checkout the seed report binds to: the seed must resolve a real Tamdoma framework checkout on disk and read its docs from there. If no Tamdoma framework checkout is reachable, the variant defers to the generic `seed-issue`.

## Anchor Capture Format

Augmentation must record framework anchors in a fixed shape inside issue artifacts so subsequent lifecycle steps can rely on the structure. Without this, every issue invents its own format and durable capture softens.

Required structure inside `planning/plan.md` and `implementation/plan.md`:

- A `## Framework Anchors` section listing every consulted framework doc by repo-relative path, one per line, grouped by `reference-index.md` section (Skills / Principles / Documentation / Workflow / Schemas / Hooks / etc.). Anchors carried forward from a prior phase remain listed.
- A `## Doc/Code Tensions` section listing any unresolved mismatch where a framework doc and the corresponding live framework file disagreed during the agent's grounding pass. Each entry names the doc path, the live file path, and a one-sentence description of the tension. Empty list when no tensions exist.

Required structure inside `claude.md` and `codex.md`:

- Inline citations against the `## Framework Anchors` list when a `# Recommended Direction` bullet asserts a framework contract or convention. Cite by doc path; do not paraphrase the doc's claim without naming the doc.

Required structure inside the seed report (`issues/P-draft-<slug>.md`):

- A `## Framework Context Anchors` section (the section already used by this seed) plus a `## Doc/Code Tensions` section, both seeded during the initial seed pass.

## Reference-Index Update Ownership

Every issue that adds, renames, or removes a framework file must keep `.claude/docs/reference-index.md` in sync. Distributing this responsibility across lifecycle steps without a single owner per stage causes drift; the following ownership map names exactly one responsible step at each stage.

- `tamdoma-implement-issue` writes the `reference-index.md` row update during implementation, in the same edit pass that adds, renames, or removes the affected file. Implementation is incomplete without the index update.
- `tamdoma-check-issue` flags missing or stale `reference-index.md` rows as a severity-ordered finding and routes the issue back to `C-fix` until the row exists.
- `tamdoma-merge-issue` performs a final pre-merge audit of `reference-index.md` against the changed file set; if any added, renamed, or removed file lacks a matching row update, merge halts. This audit is mandatory and not advisory.

## Why This Is Framework-Owned

This is framework-owned because the defect is in the framework's agent workflow layer, not in any consumer project.

The framework can fix the problem by adding Tamdoma-specific global issue skills that bind the existing issue lifecycle to the framework documentation map and live contracts. No consumer-app internals are needed to define or validate the new behavior.

The affected surfaces are framework/operator tooling surfaces:

- global Codex skills;
- global Claude skills;
- issue lifecycle files under `issues/`;
- framework docs and reference index used as grounding evidence.

## Broken Systemic Contract

The issue workflow currently has a procedural contract but lacks a Tamdoma language-anchor contract.

Broken contract:

> When an agent opens, plans, implements, reviews, merges, or explains a Tamdoma framework issue, it should ground its wording and decisions in the framework's own docs index, linked docs, and live code surfaces before introducing or normalizing framework language.

Without that contract, an issue can be syntactically valid but semantically detached from the framework's documented concepts.

## Scope Of The Framework Problem

In scope:

- Create Tamdoma-specific copies of the full issue skill family for both global Codex and global Claude skill roots.
- Preserve the current base issue skills unchanged.
- Preserve copied skill behavior unless a change is strictly required to add the framework context-anchor methodology.
- Preserve assistant-specific ownership differences between Codex and Claude skill copies.
- Add a shared framework context-anchor section to the Tamdoma variants.
- Require `.claude/docs/reference-index.md` as the first framework lookup step.
- Require issue artifacts to capture relevant docs, live surfaces, resolved terminology, and unresolved doc/code tensions.
- Add validation that the new skills contain the required anchor language and do not contain the deferred questioning behavior.

Out of scope:

- Do not implement the new skills as part of this seed.
- Do not change existing non-`tamdoma-*` issue skills.
- Do not create framework-native `.claude/skills/` repo skills for this first pass.
- Do not edit `.claude/docs` directly as part of the anchoring behavior.
- Do not add `AskUserQuestion`, `request_user_input`, or a forced interview loop.
- Do not redesign the issue lifecycle prefixes or dual-consult workflow.
- Do not reopen local-vs-global placement unless the user explicitly changes this decision.

## Recommended Direction

Create a consult issue that plans the Tamdoma-specific global issue skill suite as a narrowly scoped copy-and-modify operation.

Recommended implementation direction for the later issue:

1. Copy each existing issue skill from `C:/Users/ijura/.codex/skills/<base-skill>/` to `C:/Users/ijura/.codex/skills/tamdoma-<base-skill>/`.
2. Copy each existing issue skill from `C:/Users/ijura/.claude/skills/<base-skill>/` to `C:/Users/ijura/.claude/skills/tamdoma-<base-skill>/`.
3. Treat the copied folders as the baseline. Do not rewrite, restructure, simplify, normalize, or re-author the copied workflows.
4. Update only the new `tamdoma-*` `SKILL.md` files, and only where needed to add the framework context-anchor methodology.
5. Keep all original procedural sections intact unless the context-anchor augmentation needs a local insertion point.
6. Add frontmatter descriptions that make the Tamdoma framework-doc anchor discoverable.
7. Add a compact shared `Framework Context Anchor` rule block to each Tamdoma issue skill.
8. Add seed/consult/check/explain-specific artifact instructions so language anchors are recorded in issue files.
9. Preserve merge scripts and existing support resources exactly when copied.
10. Validate the new skills with the skill-creator `quick_validate.py` script and targeted text scans.

## Acceptance Criteria

- New global Codex skill folders exist for all six `tamdoma-*` issue skills.
- New global Claude skill folders exist for all six `tamdoma-*` issue skills.
- Existing base issue skills remain unchanged.
- Each `tamdoma-*` skill is recognizably a copy of its source skill with only framework context-anchor additions plus the required `name:` and description updates.
- Every new `SKILL.md` has `name:` set to its `tamdoma-*` name.
- Every new `SKILL.md` description mentions Tamdoma framework issues and the docs/reference-index anchor.
- Every new `SKILL.md` includes a framework context-anchor rule that starts from `.claude/docs/reference-index.md`.
- The Tamdoma seed skill requires a `Framework Context Anchors` section in seeded reports.
- The Tamdoma consult skill requires framework anchors in planning and implementation `plan.md` briefs.
- The Tamdoma implement skill requires implementation work to read and honor the plan's framework anchors.
- The Tamdoma check skill reviews framework-language drift and unrecorded doc/code tension as part of contract compliance.
- The Tamdoma merge skill keeps documentation/index maintenance anchored in `.claude/docs/reference-index.md`.
- The Tamdoma explain skill explains issues using framework docs plus live repo evidence.
- No new skill imports the deferred question-loop behavior.
- Each Tamdoma variant's terminal-facing response keeps the original `My last operation:` / `Next step:` footer pattern unchanged and adds exactly one new line: `Grounding: <comma-separated framework doc paths consulted this turn>`. The Grounding line lists `none` when no framework docs were consulted that turn.
- Each Tamdoma variant carries a `## Per-Skill Anchor Map` reference (or equivalent inline guidance) that names its primary anchor surface from `.claude/docs/`.
- Each Tamdoma variant detects Tamdoma context via the activation markers (`.claude/docs/reference-index.md` AND `.claude/workflow/orchestrator.md`) and defers to the generic original when markers are absent.
- The Codex copy and the Claude copy of every Tamdoma variant are byte-identical except where a verified, named divergence point exists in the corresponding base skill; the copy operation preserves that divergence verbatim and introduces no new divergence.
- Issue artifacts produced by the Tamdoma variants conform to the `## Anchor Capture Format` section structure (`## Framework Anchors`, `## Doc/Code Tensions`, inline citations in consultant files).
- `tamdoma-implement-issue` updates `.claude/docs/reference-index.md` whenever an issue adds, renames, or removes a framework file; `tamdoma-check-issue` flags missing or stale rows; `tamdoma-merge-issue` halts merge if the index is out of sync with the changed file set.
- Validation includes `quick_validate.py` against all new skill folders plus scans for required and forbidden terms.

## Constraints And Exclusions

- Keep diffs minimal and limited to new `tamdoma-*` global skill folders when implementation occurs.
- Do not mutate the current base issue skills.
- Do not rewrite copied workflows for style, clarity, brevity, or consistency.
- Do not invent new framework docs or edit `.claude/docs` unless a later issue plan explicitly adds that as implementation scope.
- Do not add broad fallback behavior.
- Do not add a user-questioning protocol from the linked pattern.
- Do not normalize differences between the current Codex and Claude skill copies unless the difference blocks the Tamdoma context-anchor behavior.
- Do not introduce new Codex-vs-Claude divergence points in the Tamdoma variants beyond what already exists in the corresponding base skills.
- Do not run the context-anchor methodology in non-Tamdoma repos. Activation markers (per `## Activation And Out-Of-Tamdoma Fallback`) gate the methodology; in their absence, defer to the generic original.
- Do not let the Tamdoma variants edit `.claude/docs/` during the seed, planning, consultant, or check stages. Doc edits to `reference-index.md` happen only inside `tamdoma-implement-issue` and only when the implementation contract requires them.
- Do not convert this into a framework-native `.claude/skills` repo feature in the first implementation pass.

## Sanitized Evidence Summary

The existing global issue skills encode a useful Tamdoma issue lifecycle, including seeded reports, dual-consult planning, implementation execution, review addendums, merge cleanup, and beginner-safe explanations. The framework docs already provide a reference index and related documentation for skill routing, skill creation, naming, validation, workflow shape, and live framework surfaces.

The missing systemic link is that the issue skills do not consistently force issue language and decisions through that framework documentation map. The desired repair is to create Tamdoma-specific global issue skill copies that make `.claude/docs/reference-index.md` the first lookup surface and record framework-language anchors inside issue artifacts.

The user explicitly wants the context-anchoring concept from the linked `grill-with-docs` pattern, not its `AskUserQuestion` behavior.
