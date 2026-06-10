# Planning Brief — add-fork-plugins

Issue root: `issues/open/add-fork-plugins/`
Status: Grill complete (2026-06-10); awaiting both consultant independent positions.

## User Intent Snapshot

- **Requested change:** Introduce the **extension system**: optional, registry-resident phase bundles ("extensions") that blueprints expose at declared **extension points**, selected by the operator up front at blueprint selection, inserted into the phase walk, and able to contribute explicit named inputs/subroutines to downstream phases. The originally separate "fork system" collapses into this mechanism for v1 (insert-or-skip), with a declared seam for future divergent-branch choice.
- **Outcome sought:** A blueprint can offer "does the client need a CMS?"; on "yes," the wordpress-style extension's phases join the walk and downstream phases (e.g., `dev-build-astro`) receive the extension's declared subroutine/input contributions through normal handoffs.
- **Why this matters now:** Blueprints are strictly linear; optional client capabilities currently require authoring combinatorial near-duplicate blueprints.
- **Constraints and exclusions:** Must not overcomplicate the mental model (workspace → blueprint → phase → skill → subroutine adds one concept: extension). Existing blueprints stay valid with zero edits. Real WordPress skill work is out of scope.
- **Decision trigger:** Operator approval of the planning synthesis after both consultant positions plus one rebuttal round.

## Scope

Operator-locked decisions from the 2026-06-10 grill (binding inputs to the consultant positions):

1. **One mechanism, seamed.** v1 ships insert-or-skip only ("attach extension or don't"). The declaration shape must leave a clean seam for a future divergent-branch variant (choose bundle A vs. bundle B) without redesign.
2. **Registry residency.** Extension definitions live once in a cross-blueprint registry (exact path for consultants; precedent: `.claude/browser-packs/<id>/` with id-resolution verification). Blueprints declare attach points by extension id. No self-injection and no auto-discovery: a blueprint only offers extensions it names.
3. **Multi-phase bundles using the existing phase shape.** An extension contributes an ordered list of ordinary phase entries (same fields blueprints use today, including `checkpoint:`, `scope:`, and verify phases), governed by the existing `phase-decomposition-rules.md`. Confirmed: the framework has no lettered sub-phase mechanism; `scope:`-disambiguated sibling phases are the existing decomposition idiom and bundles reuse it.
4. **Explicit named downstream contributions.** An extension declares exactly which later phase gets which appended `subroutines:` entries and `inputs:` keys (e.g., append `integration/integrate-wordpress` to the page-assembly phase). Contributions ride the existing handoff lanes; validated at attach time.
5. **Skill-owned, extension-referenced subroutines.** Downstream integration subroutines (e.g., `integrate-wordpress`) are authored into the consumer skill's own `subroutines/` tree as normal skill content when the extension is built; the extension definition references them and verification checks on-disk existence (same rule mini-blueprint walking enforces for non-empty `subroutines:`). No runtime mutation of skills.
6. **Up-front selection with bounded mutability.** Extension selection happens at blueprint selection (`admin-select-blueprint` surface). The operator may later add or remove a blueprint-allowed extension any time **before** the walk reaches its attach point. After the attach point has passed (or the run finished), the documented escape hatch is the existing mini-blueprint mechanism (`admin-design-mini-blueprint` transient `## Phase Plan` walk), unmodified.
7. **State residency.** Selected extension ids and late add/remove changes are recorded in workspace runtime state frontmatter (`.spec/workspaces/<name>/orchestrator/state.md`) via an additive schema bump to `state-workspace.schema.yaml`, so resume, crash recovery, and `admin-project-status` read them natively.
8. **Blocking verification, all four checks.** `framework:verify` gains blocking coverage: (a) every blueprint attach-point id resolves to a registered extension; (b) every extension definition validates against a new extension schema; (c) extension phases carry their own Phase Contracts rows spliced into `contracts-verify.ts` coverage; (d) every referenced downstream subroutine exists on disk in the consumer skill.
9. **This issue ships mechanism + fixture.** Deliverable is the extension machinery proven by one hand-authored minimal fixture extension that exercises insertion, downstream contribution, state recording, and all four verify checks.
10. **`meta-create-extension` is a named follow-up, designed-for here.** The authoring skill (plans an extension, proposes which consumer skills need which integration subroutines by reading the blueprint's downstream phases, and drives the existing `meta-update-skill-subroutines` to scaffold them) lands as a follow-up issue — the operator anticipates this work may materialize as an issue series given overall complexity. This brief must shape the mechanism so that follow-up needs no rework.
11. **Naming.** The concept is **extension** (extension point, extension registry). "Plugin" is reserved for the existing CSS/JS plugin-class contract. Exact blueprint/schema field names are consultant territory.

## Non-Goals

- No real `dev-build-wordpress` or any production extension content (fixture only).
- No divergent-branch forking in v1 (seam only).
- No nesting in v1: extensions cannot require other extensions, and extension-contributed phases cannot host attach points — but the definition format must leave room for future nesting (operator-directed: "make the system nestable in the future").
- No retro-insertion: attaching after the attach point passed is out of mechanism scope (mini-blueprint escape hatch instead).
- No removal of an extension whose phases already executed (manual cleanup territory).
- No modification of the mini-blueprint contract (`mini-blueprint-plan.md` stays untouched; it is referenced read-only as the late-upgrade escape hatch).
- No changes to the existing CSS/JS `plugin-class-catalogue.json` contract or its vocabulary.
- No `meta-create-extension` implementation in this issue (design-for only).

## Deliverables

- Synthesized planning decision brief (this file).
- Mechanism design covering: extension definition format and registry location; blueprint attach-point declaration (additive `blueprint.schema.yaml` fields); selection flow at `admin-select-blueprint`; pre-attach add/remove flow; workspace state recording (additive `state-workspace.schema.yaml` fields); orchestrator walk composition (how the effective phase sequence is derived from blueprint + selected extensions); downstream contribution merge rules into handoffs; the four blocking `framework:verify` checks; fixture extension specification; the future-seam notes for divergent forks, nesting, and `meta-create-extension`.

## Inputs Reviewed

- `.claude/docs/framework-overview.md` — execution hierarchy, checkpoints, blueprint mental model.
- `.claude/docs/reference-index.md` — full index sweep (complete).
- `.claude/schemas/blueprint.schema.yaml` — phase item fields; no conditional construct exists; `browser_packs:` additive-field precedent.
- `.claude/workspaces/global/blueprints/_template.md` — authoring shape, Sub-Phase Conventions (`scope:` siblings), Phase Contracts tables.
- `.claude/docs/phase-lifecycle.md` — linear core flow, checkpoint gate semantics.
- `.claude/workflow/phase-decomposition-rules.md` — SPLIT/NO-SPLIT rules; confirms no lettered sub-phase mechanism exists.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — transient one-execution phase walks; subroutine on-disk validation rule; designated late-upgrade escape hatch.
- `.claude/docs/browser-packs.md` — registry precedent: id-resolution, "no content in the blueprint," additive schema field, `framework:verify` resolution checks, promotion ladder.
- `issues/config.yaml`, `issues/.scripts/lifecycle.ts` — lifecycle law for this issue.
- Grill answers, operator, 2026-06-10 — recorded in Scope above.

## Findings

1. **Blueprints are static and linear.** The orchestrator walks frontmatter `phases:` in order; only parallel cohorts (`parallel-with`) and checkpoint pauses deviate. No conditional construct exists anywhere.
2. **The registry pattern is proven in-repo.** Browser packs document the failure mode of inline residency ("near-duplicate copies") and the cure: one definition home, id references in blueprints, additive schema field, blocking id-resolution in `framework:verify`. The extension registry copies this shape.
3. **Mini-blueprints are the existing dynamic-phase primitive** — transient, operator-approved, walked once, deliberately non-persistent. The extension system is its persistent declarative cousin and must not modify it; it additionally serves as the post-attach-point upgrade escape hatch.
4. **Phase Contracts verification assumes a knowable phase set.** `contracts-verify.ts` checks every blueprint phase boundary; extension phases must carry contract rows spliced into coverage (locked as blocking check c).
5. **Downstream effects ride existing lanes.** Phase `inputs:` (copied into handoffs) and `subroutines:` (ordered execution allowlist) suffice for extension contributions; no new runtime channel.
6. **Subroutine authoring tooling already exists.** `meta-update-skill-subroutines` adds/updates partitioned skill subroutines and dispatch tables with a blocking Phase Contracts impact gate; the follow-up `meta-create-extension` composes with it rather than inventing skill mutation.
7. **No lettered sub-phase mechanism exists.** Decomposition is expressed as `scope:`-disambiguated sibling phases per `phase-decomposition-rules.md`; extension bundles reuse that idiom.
8. **State durability surfaces exist.** Workspace runtime state, Workspace Resume State, and crash-resume runbooks re-derive the walk; with up-front selection recorded in state frontmatter, the effective sequence is reconstructible at any boundary.

## Decision Framing

Operator-locked (not open for consultant re-litigation, though consultants may flag evidence-backed hazards): the eleven Scope decisions above.

Open for the consultants to resolve:

- Registry path and packaging (workspace-scoped like `.claude/workspaces/<ws>/extensions/<id>/` vs. top-level `.claude/extensions/<id>/`), and the definition file format (frontmatter manifest + prose doc, mirroring `pack.yaml`/`pack.md`?).
- Blueprint field names for attach points and allowed extensions (e.g., `extension_points:` / `extensions:`), and the fork-seam field shape that keeps divergent choice and nesting open.
- Extension schema contents: phase list shape, downstream-contribution declaration grammar, Phase Contracts row carriage, future-seam fields.
- How the orchestrator composes the effective sequence (materialized once into state at selection vs. derived on each walk step) and how the attach-point boundary for late add/remove is detected.
- Where the four verify checks live (extend `contracts-verify.ts` vs. new script registered in `framework:verify`).
- Selection UX at `admin-select-blueprint` and the add/remove admin surface (new admin skill vs. extending an existing one).
- Whether this issue should be re-materialized as an issue series (mechanism leaf/leaves + `meta-create-extension` leaf) per the operator's note, or stay a single issue with a named follow-up.

## Detailed Checklist

- [x] Grill answers integrated into this brief (2026-06-10).
- [ ] Claude independent planning position written (`planning/claude.md`).
- [ ] Codex independent planning position written (`planning/codex.md`).
- [ ] Both rebuttal addendums written.
- [ ] Synthesis rewrite of this brief into one decision contract.
- [ ] Operator approval to advance to implementation planning.

## Acceptance Criteria

- One blueprint declares one extension point offering the fixture extension; selecting "no" yields the unchanged baseline walk; selecting "yes" inserts the fixture's phases at the declared point and the named downstream phase's handoff visibly carries the contributed subroutine and inputs.
- Selections (and a pre-attach-point add/remove) are recorded in workspace state frontmatter and survive session-boundary resume: the effective sequence is reconstructible from state alone.
- `framework:verify` blocks on: unresolvable attach-point ids, schema-invalid extension definitions, missing Phase Contracts coverage for extension phases, and missing on-disk downstream subroutines — proven by fixture pass/fail cases.
- All existing blueprints validate unchanged; all new schema fields are additive (`blueprint.schema.yaml`, `state-workspace.schema.yaml`).
- The mental model gains exactly one new concept (extension); docs updated accordingly (`framework-overview.md` quick-reference row, `concepts.md`, reference index).
- The definition format demonstrably leaves seams for: divergent-branch choice, nesting, and `meta-create-extension` authoring — each documented as a future-seam note, none implemented.

## Done Means

Planning synthesis approved by the operator with every real fork resolved; implementation planning can begin (or series re-materialization is chosen instead).

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/docs/browser-packs.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- **"Plugin" term collision — resolved.** Issue language originally used "plugin"; the live codebase reserves it for CSS/JS plugin classes (`.claude/skills/_shared/constants/plugin-class-catalogue.json`, `dev-build-astro` Check 15, `test-verify` `verify/css-output-coverage`). Operator-resolved term: **extension** (2026-06-10 grill). The issue slug `add-fork-plugins` predates the rename and is retained.
- **"Fork" has no codebase counterpart — narrowed.** Nearest constructs are `parallel-with` cohorts (concurrency, not choice) and `checkpoint: true` gates (pause, not branch). Operator-resolved: v1 is insert-or-skip only; "fork" survives only as the documented future seam for divergent-branch choice.
- **"Sub-phase (1a/1b)" vocabulary — resolved against live surface.** No lettered sub-phase mechanism exists; `.claude/workflow/phase-decomposition-rules.md` plus `scope:`-disambiguated sibling phases are the existing idiom, and extension bundles adopt it.
- **Mini-blueprint non-goals vs. extension persistence.** `mini-blueprint-plan.md` forbids persistent plan artifacts and new schema fields *for itself*; the extension system is a separate persistent mechanism and additionally uses mini-blueprints (unmodified) as the post-attach-point upgrade escape hatch.

## Addendum Log

- 2026-06-10: Issue created from operator intent; planning grill pass invoked; grill questions issued.
- 2026-06-10: Grill round complete — operator answers across scope, triggers, acceptance, non-goals, and rollout integrated in place; concept renamed plugin → extension.
