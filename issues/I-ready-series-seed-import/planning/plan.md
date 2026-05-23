# Planning Brief — Series Seed Import

## User Intent Snapshot

**Requested change:** Teach the standard and Tamdoma issue-lifecycle skills (`seed-issue`, `tamdoma-seed-issue`, `consult-issue`, `tamdoma-consult-issue`) to honor the `issue-series-structure.md` contract end-to-end so a complex seed report is materialized into a series folder with numbered phase subfolders and leaf `P-draft-*.md` seeds, instead of collapsing into a single oversized issue folder. Mirror the edits across both installed skill roots (`.claude/skills/` and `.codex/skills/`) so Claude and Codex behave identically.

**Outcome sought:** When a root seed report at `issues/P-draft-<systemic-slug>.md` carries a structured `### Issue Series Breakdown` block inside `## Recommended Direction`, running `consult-issue` (or `tamdoma-consult-issue`) on that report produces `issues/<series-slug>/SERIES.md`, numbered phase subfolders `NN-<phase-slug>/`, and one flat `P-draft-<leaf-slug>.md` seed inside each phase folder — while the parent root seed is preserved as the canonical intent record and not replaced by a full issue folder. When the seed lacks a breakdown, the current single-issue import path remains the default.

**Why this matters now:** `issue-series-structure.md` defines the complex-series shape and explicitly names `consult-issue` as the skill that materializes it, but the live standard and Tamdoma `consult-issue` skills only contain a single-issue portable seed-import flow. There is no branch that detects a series breakdown, no series-folder writer, no leaf-seed emitter, no `SERIES.md` writer. In parallel, the live standard and Tamdoma `seed-issue` skills describe the seed as exactly one root-level report and do not document a complex-series authoring lane, so seed authors have no deterministic shape to feed `consult-issue` even if it tried to consume one. The framework's documented lifecycle for oversized work is dead-on-arrival until both sides of the contract are wired through.

**Constraints and exclusions:**
- Not a new issue runner. The materialization branch lives inside the existing consult skills and runs without subagents.
- Not a change to implement/check/merge semantics. Once leaf seeds exist, each is imported through the unchanged single-issue path.
- Not a move of the issue lifecycle out of `issues/`. The series folder lives at `issues/<series-slug>/`, siblings to the existing single-issue roots.
- Not a replacement of the dual-consult process. Each leaf seed still goes through the normal Claude+Codex planning and implementation cycle when consulted.
- Not a verbosity addition to ordinary single-issue seeds. The complex-series authoring lane is an opt-in shape used only when the seed declares one.
- Not a per-leaf confirmation prompt. Deterministic breakdown means no interactive approval per leaf during materialization.
- Not an import of the unrelated parts of `issue-series-structure.md` (halt semantics, runtime promotion behavior, parallel-execution mandate) into implement/check/merge. Only the complex-issue decision rule and the folder-shape contract apply.
- Not a new top-level `## ` section in either consult skill — the materializer text nests inside the existing `## Portable Seed Report Import Flow` either as expanded numbered steps or as a `### Complex Series Materialization Sub-Flow` subsection. One operator entry point for seed import is preserved.
- Not durable verification fixtures under `issues/` — `issues/` is the mutable lifecycle working surface. Canonical fixture inputs live under `.claude/skills/_fixtures/series-import/`; scratch dry-run output may transiently land under `issues/` during a walkthrough.
- Not lifecycle-skill changes for per-leaf `SERIES.md` state updates. The materializer writes `SERIES.md` once with every leaf at `P-draft`; later state synchronization (when leaves advance to `P-synth`, `I-ready`, etc.) is an explicit follow-up dependency on implement/check/merge skills, out of scope for this issue.
- Standard and Tamdoma variants must stay behaviorally aligned — the Tamdoma variants add framework grounding sections but must not diverge on the import branching logic itself.

**Decision trigger:** Planning synthesis is complete; all six planning forks resolved. The next durable step is operator approval to advance to `I-draft-series-seed-import` and begin the implementation phase.

## Scope

- Add a **complex-series authoring lane** to standard `seed-issue` SKILL.md and to `tamdoma-seed-issue` SKILL.md so seed authors know when to declare a series, what fields the breakdown must carry, and how those fields are integrated into `## Recommended Direction` without growing ordinary single-issue seeds.
- Add a **complex-series import branch** to standard `consult-issue` SKILL.md and to `tamdoma-consult-issue` SKILL.md inside the existing `## Portable Seed Report Import Flow`. The branch fires after the root seed is read and after the duplicate-state guard runs, but before any single-issue scaffold is created. It forks on whether a valid breakdown is present.
- Define the **deterministic breakdown schema** as a fenced YAML block headed by the literal marker `### Issue Series Breakdown` inside the seed's `## Recommended Direction`. The schema uses snake_case keys inside the fence; surrounding markdown headings remain title-case. Required fields: `series_slug`, ordered `phases:` list, each phase entry carrying `phase_folder` (`NN-<phase-slug>`), `leaves:` list of `{leaf_slug, leaf_file, summary, scope, acceptance}`, three explicit `parallelization_claim` sub-fields (`files_disjoint`, `runtime_independent`, `acceptance_independent`), optional `dependency_barrier`, optional `is_integration_phase`.
- Define the **series-folder materializer**: create `issues/<series-slug>/`, write `SERIES.md` indexing every phase and leaf with current state prefix (`P-draft` at materialization time), create each numbered phase subfolder, write each flat `P-draft-<leaf-slug>.md` seed restating only that leaf's context with a `Parent seed:` reference back to the root.
- Preserve the **single-issue default**: when no `### Issue Series Breakdown` marker is present, both variants of `consult-issue` continue using their existing portable seed-import behavior unchanged. When the marker is present but the YAML block is malformed or missing required fields, halt with a structured error listing the offending fields. Do not fall through to single-issue import on malformed breakdowns — that would produce wrong-shape outputs for an operator who explicitly authored a series.
- Preserve the **parent seed**: the root `issues/P-draft-<systemic-slug>.md` stays on disk and is not converted into a full issue folder. No `planning/` or `implementation/` subfolders are created at the root level for the parent seed.
- **Extend the duplicate-state guard** to inspect unprefixed series folders (`issues/<series-slug>/`) alongside the existing prefixed-issue-root scans. A series-slug collision with an existing series folder must be caught pre-materialization, not after the folder is half-written.
- Add **Tamdoma-variant alignment**: `tamdoma-seed-issue` carries the same complex-series authoring rule inside its existing framework-anchor sections; `tamdoma-consult-issue` carries the same complex-series import branch with the framework `Grounding:` line covering any framework docs consulted during materialization. Each Tamdoma-materialized leaf seed carries its own compact `## Framework Anchors` and `## Doc/Code Tensions` capture so the leaf is independently consultable later. `SERIES.md` remains a state index only — no framework grounding lives there.
- Add **Tamdoma `Grounding:` footer determinism on materialization turns**: activation is determined once at the start of the turn per `## Activation And Fallback`, and the materialization sub-flow inherits that determination. The footer lists only framework doc paths consulted during the turn (typically `.claude/docs/reference-index.md` from the activation check). `issue-series-structure.md` is a root artifact, not a framework doc, so it belongs in `## Framework Anchors` / `### Root Artifacts`, never in the `Grounding:` footer.
- Add **verification artifacts** under `.claude/skills/_fixtures/series-import/`: at least one fixture root seed with a deterministic breakdown that materializes into a known series shape, and one ordinary root seed that exercises the unchanged single-issue path. Scratch output during a walkthrough may transiently land under `issues/`; canonical inputs and expected-tree manifests live under `.claude/`.
- Update **`.claude/docs/reference-index.md`** to add a Root Artifacts row for `issue-series-structure.md`. The live reference index does not currently register that file (see Findings #1 below), and the contract this issue wires through must be discoverable through the framework's lookup map.

## Non-Goals

- Not adding a series-runner orchestrator. There is no skill that walks through phases and launches leaves — operators continue running `consult-issue` against each leaf seed by hand, optionally in parallel worktrees.
- Not changing the dual-consult shape. The leaf-seed import path produces the same `planning/` + `implementation/` folder shape that already exists.
- Not changing implement, check, or merge skills in this issue. Halt semantics, promotion criteria, and merge flow remain whatever the existing skills define. Per-leaf `SERIES.md` state updates are an explicit follow-up dependency.
- Not building a parallel-execution gate. The parallelization claim in the breakdown is a writer-author assertion the import respects, not a runtime mutex.
- Not validating the breakdown semantically (e.g., "are these phases truly disjoint?"). The import accepts the parallelization-claim sub-fields as authored; semantic validation is the seed-author's responsibility.
- Not deleting the root seed after materialization. It remains as the canonical intent record.
- Not turning ordinary single-issue seeds into series seeds. The breakdown is opt-in only.
- Not promoting the existing `D-merge-*` flow into the series folder. Series-level merge is out of scope; each leaf merges through its own existing path.
- Not adding a runtime parser script, CLI, or package command. These skills are prompt-native instruction files; the materializer runs through the LLM, not through repo-native runtime code.

## Deliverables

1. **`seed-issue` SKILL.md update** in **both** `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md` **and** `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md`: a new authoring sub-section (integrated into the existing `## Report Structure` or `## Output Contract` section) documenting when a root seed becomes a complex-series seed, what fields the breakdown carries, and how the `### Issue Series Breakdown` marker plus fenced YAML block is placed inside `## Recommended Direction`. Locked breakdown schema enumerated as the fields the import branch will parse.
2. **`tamdoma-seed-issue` SKILL.md update** in **both** `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md` **and** `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md`: same authoring lane carried through behind the existing framework-anchor sections, with no change to the framework-grounding contract and no change to the seed grill gate scope (the gate still excludes `## Recommended Direction`, so the breakdown is authored post-grill).
3. **`consult-issue` SKILL.md update** in **both** `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` **and** `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`: a complex-series detection step inside the existing `## Portable Seed Report Import Flow` between current step 7 (reconcile same-slug duplicates) and current step 8 (create `issues/P-draft-<slug>/`), plus a materialization body that fires when detection succeeds. The body lives either as expanded numbered steps inside the existing 17-step list (8a–8h) or as a single `### Complex Series Materialization Sub-Flow` subsection nested under `## Portable Seed Report Import Flow`. No new top-level `##` section is introduced. The existing ordinary path runs unchanged when detection fails.
4. **`tamdoma-consult-issue` SKILL.md update** in **both** `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md` **and** `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md`: the same import-branch detection and materialization body, with the framework `Grounding:` footer behavior documented explicitly (activation determined once at start of turn; materialization inherits; `Grounding:` lists only `.claude/docs/`, `.claude/workflow/`, `.claude/skills/_principles/` paths read during the turn).
5. **Breakdown schema lock** (one durable text block, embedded literally in all eight skill files): the exact field list and ordering the seed must write and the consult must read. Fenced YAML block with snake_case keys, headed by the literal marker `### Issue Series Breakdown`. Wherever it lives, the eight skill files must reference the same lock so drift is detectable by file-level diff. A drift-detection convention (e.g., a checked-in script or a manual cross-file diff step recorded in the implementation plan) is in scope to specify.
6. **`SERIES.md` template**: the structure `consult-issue` writes when materializing a series. Indexed by phase, each leaf row carries `state` (initial `P-draft`), `slug`, `file path`, parallelization claim, dependency barrier note. The template lives inside the consult skill so a single authoritative writer exists. `SERIES.md` carries no framework anchors — it is a state index only.
7. **Leaf-seed template** (merged shape from two rebuttal rounds): the structure of the per-leaf `P-draft-<leaf-slug>.md` file the materializer writes. Required sections: `## User Intent Snapshot`, `## Observed Symptom` (one line, leaf-scoped), `## Expected Behavior` (one line, leaf-scoped), `## Scope Of The Leaf`, `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, plus `Parent seed:` reference back to `issues/P-draft-<systemic-slug>.md`. Systemic sections (`## Violated Framework Intent`, `## Broken Systemic Contract`, `## Sanitized Evidence Summary`) stay in the parent seed. Tamdoma variant additionally writes `## Framework Anchors` and `## Doc/Code Tensions` on each leaf so the leaf is independently consultable. The materializer authors each section from the breakdown's per-leaf fields (`summary`, `scope`, `acceptance` are confirmed source from the seed author); it does not invent prose.
8. **Duplicate-state guard extension**: documented in the consult skills as part of the import branch — extend the existing guard to inspect `issues/<series-slug>/` directories alongside the existing prefixed-issue-root scans before materialization.
9. **Verification artifacts under `.claude/skills/_fixtures/series-import/`**: one fixture complex root seed with a deterministic breakdown (e.g., 3 phases, 2 parallel leaves in phase 1, 1 leaf in phase 2, 1 integration leaf at the end), one ordinary fixture root seed, plus an expected-tree manifest documenting the materializer output. A reviewer walkthrough or dry-run trace lives alongside the fixtures.
10. **`.claude/docs/reference-index.md` Root Artifacts row** for `issue-series-structure.md`. The live reference index does not currently register that file; this issue makes the contract discoverable through the framework's lookup map.
11. **Follow-up issue note** logged in the implementation `addendum log`: per-leaf `SERIES.md` state updates require `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue` to learn about the series index. That work is a follow-up dependency on the series contract being live and is out of scope for this issue.

## Inputs Reviewed

- Seed report: `issues/P-draft-series-seed-import.md` (imported via the `## Portable Seed Report Import Flow`).
- `issue-series-structure.md` — the structural reference for `consult-issue` series materialization: filesystem layout, naming rules, parallelization rules, the `seed-issue -> consult-issue` handoff description, halt-and-failure semantics, the `SERIES.md` index expectation, and the worked example.
- `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md` — current standard seed skill in both installed roots: confirms exactly one root report output, three-word slug constraint, ownership filter, the existing report structure (which currently has no series-breakdown lane), and the seed grill gate scope (which currently excludes `## Recommended Direction`).
- `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md` — current Tamdoma seed variant in both installed roots: same report structure plus the Tamdoma framework-anchor sections (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`).
- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` — current standard consult skill in both installed roots: confirms the existing `## Portable Seed Report Import Flow` (17 steps), the single-issue scaffold, the canonical file model, the substantive consultant file rule, the duplicate-state guard, the active worktree rule, and the issue-state sync rule. None mention series materialization.
- `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md` — current Tamdoma consult variant in both installed roots: confirms framework-anchor map, activation behavior, anchor capture format, and that its portable seed import flow mirrors the standard skill plus framework-grounding wrappers.
- `.claude/docs/reference-index.md` — confirms `framework-overview.md`, `llm-context.md`, `architecture.md` are the vocabulary anchors, and confirms that `issue-series-structure.md` is **not** currently registered under Root Artifacts (this is an inherited error in the seed report and the original planning brief; see Findings #1).
- `.claude/docs/framework-overview.md` and `.claude/docs/architecture.md` — confirm `issues/` is the mutable working surface for the consult/implement/check/merge lifecycle, and that durable fixtures belong under `.claude/`.
- Live `issues/` folder listing — confirms zero same-slug duplicates for `series-seed-import` and no active worktree for this slug.

## Findings

1. **The reference-index claim inherited from the seed report is wrong, and synthesis corrects it.** The seed report and the original planning brief both stated that `.claude/docs/reference-index.md` "registers `issue-series-structure.md` under Root Artifacts." The live Root Artifacts table contains `README.md`, `CLAUDE.md`, `package.json`, `integrations/_internal/http-runner/`, `tsconfig.hooks.json`, `tsconfig.skills.json`, and `tsconfig.tests.json` — but not `issue-series-structure.md`. The implementation plan must add that row so the contract this issue wires through is discoverable through the framework's lookup map.

2. **The contract gap is symmetric across both lifecycle ends.** `issue-series-structure.md` describes a two-skill collaboration: the seed embeds the breakdown, the consult materializes it. Both ends are missing in the live skills. Fixing only one half (e.g., only the consult side) leaves the contract dead because seed authors have no canonical shape to write. Fixing both halves in the same change is the minimal-divergence way to honor the documented contract.

3. **The detection branch belongs inside the existing `## Portable Seed Report Import Flow`, not as a sibling top-level section.** Both consult skills already structure seed import as a 17-step flow. The complex-series branch is one fork after step 7 (the duplicate-slug reconciliation). Inserting it as a sibling top-level `## Series Materialization Flow` (or `## Complex Series Materialization`) would create two parallel entry points and tempt operators to invoke them separately; folding it into the existing flow keeps one canonical entry. The materializer body lives either as expanded numbered steps (8a–8h) inside the existing 17-step list or as a `### Complex Series Materialization Sub-Flow` subsection nested under the existing `##` section.

4. **The breakdown schema must be deterministic enough to parse without escalation.** The locked schema is a fenced YAML block headed by the literal marker `### Issue Series Breakdown`. snake_case YAML keys inside the fence; title-case markdown headings around it. Required fields: `series_slug`, ordered `phases` list, per-phase `phase_folder` / `leaves` / `parallelization_claim` (three sub-fields) / optional `dependency_barrier` / optional `is_integration_phase`; per-leaf `leaf_slug`, `leaf_file`, `summary`, `scope`, `acceptance`. If the marker is missing, the single-issue path runs unchanged. If the marker is present but the YAML doesn't parse or fields are missing, the consult skill halts with a structured error listing the offending fields — it does not silently fall through, because that would produce wrong-shape outputs for an operator who explicitly authored a series.

5. **The parent seed must remain a sibling artifact, not be relocated into the series folder.** `issue-series-structure.md` says the parent seed is the canonical intent record and is never deleted. The live convention places the seed at `issues/P-draft-<systemic-slug>.md` (sibling to series folders). If the materializer moved the seed into `issues/<series-slug>/SEED.md` or similar, that would diverge from the documented layout. The materializer must leave the seed file untouched in place.

6. **Each leaf seed must restate enough context to be consultable on its own.** `issue-series-structure.md` calls this out: "Each downstream seed restates only the minimum context needed for that one piece of work, and references the parent seed for cross-cutting decisions." The leaf template is therefore a real report (with `## User Intent Snapshot`, leaf-scoped `## Observed Symptom`, leaf-scoped `## Expected Behavior`, `## Scope Of The Leaf`, `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`) — not a stub, not a full systemic clone of the parent. Systemic sections (`## Violated Framework Intent`, `## Broken Systemic Contract`, `## Sanitized Evidence Summary`) stay in the parent. The materializer authors each leaf section from the breakdown's per-leaf fields (`summary`, `scope`, `acceptance`); it does not invent prose.

7. **`SERIES.md` is a state index, not a planning brief, and stays free of framework grounding.** The index tracks per-leaf state prefixes (`P-draft`, `I-ready`, `C-ready`, `D-merge`) per the existing state machine. At materialization, every leaf is `P-draft`. Framework anchors and doc/code tensions live in each leaf seed (Tamdoma variant) and in the parent seed, not in `SERIES.md`. This preserves clean separation between state-tracking and planning grounding.

8. **The materializer writes `SERIES.md` once at materialization; per-leaf state updates are a follow-up dependency.** Per-leaf state advances (e.g., `P-draft -> P-synth` when planning consultants are done on a leaf) are owned by later lifecycle skills (`tamdoma-implement-issue`, `tamdoma-check-issue`, `tamdoma-merge-issue`). Coupling `consult-issue` to state changes it doesn't drive would force consult to re-enter the series folder on every leaf advance, which fights the active-worktree rule. Teaching the later lifecycle skills about `SERIES.md` is a follow-up issue dependency on this contract being live — logged explicitly so it is not silently absorbed.

9. **Tamdoma variants must not diverge on the import branching logic.** The framework-grounding wrappers (`## Framework Context Anchor`, `## Activation And Fallback`, `## Anchor Capture Format`) are additive. The actual `## Portable Seed Report Import Flow` body must remain word-for-word equivalent between standard and Tamdoma variants on the new branching steps. Tamdoma adds: per-leaf `## Framework Anchors` and `## Doc/Code Tensions` written by the materializer, and `Grounding:` footer behavior on the materialization turn (activation determined once at start of turn; materialization inherits).

10. **The seed grill gate excludes `## Recommended Direction`, so the series breakdown is written post-grill.** Both seed variants' grill gates scope to upstream problem-definition sections and explicitly exclude `## Recommended Direction`. The complex-series authoring rule must be careful not to expand the grill's scope; it adds a deterministic post-grill authoring step, not a new grilling facet.

11. **The duplicate-state guard needs a small extension to catch unprefixed series-folder collisions.** The existing guard inspects "every issue-state prefix" for a given slug (`P-draft-foo`, `P-synth-foo`, etc.). A series folder is `<series-slug>/`, which is not prefixed. The guard must also inspect for `issues/<series-slug>/` directories. Both rebuttal rounds independently agreed on this — elevated from "residual risk" to hard implementation requirement.

12. **The parallelization claim is three explicit assertions, not one prose line.** `issue-series-structure.md` says "two issues are safe to live in the same batch only if all of the following hold: disjoint files, independent runtime, independent acceptance test." The locked schema records all three sub-fields (`files_disjoint`, `runtime_independent`, `acceptance_independent`), so the seed author cannot hide one when authoring. Both rebuttal rounds independently agreed on this — elevated from "residual risk" to hard implementation requirement.

13. **Verification fixtures belong under `.claude/skills/_fixtures/series-import/`, not under `issues/`.** `.claude/docs/framework-overview.md` and `.claude/docs/architecture.md` name `issues/` as the mutable working surface for the consult/implement/check/merge lifecycle — operationally a scratch space, not a fixture surface. Durable fixture inputs live under `.claude/`; scratch dry-run output may transiently land under `issues/` during a walkthrough.

14. **Implementation scope covers eight skill files, not four.** Each agent reads its own installed skill copy: Claude from `C:\Users\ijura\.claude\skills\...`, Codex from `C:\Users\ijura\.codex\skills\...`. Mirroring only one root would leave series authoring working under one agent and silently falling back to single-issue import under the other.

15. **The single-issue fallback is the safety net, but only when the marker is absent.** If `### Issue Series Breakdown` is not present, default to the existing single-issue path. If the marker is present but the YAML is malformed, halt with a structured error rather than fall through — silent fallthrough would produce wrong-shape outputs for an operator who explicitly authored a series.

## Decision

All six planning forks resolved across two rebuttal rounds. No remaining fork meets the `User choice required` bar.

**Resolved forks:**

- **Fork 1 (locked schema location):** Literal embedding in all eight skill files (both `.claude/skills/` and `.codex/skills/` for each of the four skills). Drift between eight files is loud to catch via diff; centralizing into `issue-series-structure.md` would force that root artifact to carry prescriptive authoring vocabulary, and centralizing into a new `.claude/docs/issue-series-schema.md` would add a doc surface to maintain. The implementation plan specifies a drift-detection convention (script or manual cross-file diff) so drift is detectable, not just possible to introduce.

- **Fork 2 (leaf-seed template shape):** Merged compact-but-complete shape. Sections: `## User Intent Snapshot`, leaf-scoped `## Observed Symptom`, leaf-scoped `## Expected Behavior`, `## Scope Of The Leaf`, `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, plus `Parent seed:` reference. Systemic sections stay in the parent. Tamdoma variant adds `## Framework Anchors` and `## Doc/Code Tensions` on each leaf so leaf is independently consultable.

- **Fork 3 (detector position):** Between current step 7 (reconcile same-slug duplicates) and current step 8 (create `issues/P-draft-<slug>/`) of the existing `## Portable Seed Report Import Flow`. The detector runs before any scaffold is created so no scaffold is thrown away.

- **Fork 4 (trigger signal):** Literal `### Issue Series Breakdown` heading inside `## Recommended Direction`, followed by a fenced `yaml` block. Markdown-native, reviewable, deterministic. snake_case keys inside the fence; title-case markdown headings outside. Halt with structured error on malformed marker; do not fall through to single-issue path.

- **Fork 5 (Tamdoma anchor capture surface):** Per leaf seed, not on `SERIES.md`. Each Tamdoma-materialized leaf seed carries compact `## Framework Anchors` and `## Doc/Code Tensions` so the leaf is independently consultable when a later operator opens it. `SERIES.md` stays a state index only.

- **Fork 6 (`SERIES.md` update ownership):** `consult-issue` writes it once at materialization with every leaf at `P-draft`. Later lifecycle skills (`tamdoma-implement-issue`, `tamdoma-check-issue`, `tamdoma-merge-issue`) are responsible for updating per-leaf state when leaves advance. That lifecycle wiring is an explicit follow-up dependency on this issue being live, logged as a known out-of-scope item.

**Elevated requirements** (both rounds independently converged):

- Duplicate-state guard extended to inspect unprefixed `issues/<series-slug>/` directories alongside prefixed-issue-root scans.
- Parallelization claim split into three explicit sub-fields (`files_disjoint`, `runtime_independent`, `acceptance_independent`) inside the YAML schema.

**Inherited corrections from seed report and original planning brief** (synthesis applies these):

- `.claude/docs/reference-index.md` does not currently register `issue-series-structure.md`. Add the Root Artifacts row in implementation.
- Verification fixtures move from the originally-proposed `issues/_fixtures/series-import/` to `.claude/skills/_fixtures/series-import/`.
- Implementation scope expands to both installed skill roots (`.claude/skills/` and `.codex/skills/`), eight skill files total.

**Held positions** (both rounds left these standing):

- Tamdoma `Grounding:` footer behavior on materialization turns: activation is determined once at start of turn; materialization inherits; `Grounding:` lists only `.claude/docs/`, `.claude/workflow/`, `.claude/skills/_principles/` paths read during the turn; root artifacts like `issue-series-structure.md` belong in `## Framework Anchors` not `Grounding:`.
- Halt-on-malformed-breakdown rather than fall-through to single-issue path.

## Dependencies

- This issue depends on no other issue being merged first.
- Per-leaf `SERIES.md` state updates are a downstream follow-up dependency on this issue being live: `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue` will need to learn about the series index. That work is its own issue, not in scope here.

## Detailed Checklist

### Workstream 1 — Breakdown schema lock

- [ ] Author the locked schema text as a fenced `yaml` block, headed by the literal marker `### Issue Series Breakdown`.
- [ ] Required YAML fields: `series_slug` (string), `phases` (ordered list); each phase entry carries `phase_folder` (string `NN-<phase-slug>`), `leaves` (list of `{leaf_slug, leaf_file, summary, scope, acceptance}`), `parallelization_claim` (object with `files_disjoint`, `runtime_independent`, `acceptance_independent` sub-fields), optional `dependency_barrier` (string), optional `is_integration_phase` (boolean).
- [ ] Use snake_case keys inside the fence; title-case markdown headings outside.
- [ ] Embed the schema literally in all eight skill files: `.claude/skills/{seed-issue,tamdoma-seed-issue,consult-issue,tamdoma-consult-issue}/SKILL.md` and `.codex/skills/{seed-issue,tamdoma-seed-issue,consult-issue,tamdoma-consult-issue}/SKILL.md`.
- [ ] Specify a drift-detection convention: either a checked-in script that diffs the eight embeddings or a manual cross-file diff step recorded in the implementation plan's regression checklist. Decision deferred to implementation phase based on whether a script surface fits the repo's existing testing patterns.

### Workstream 2 — Standard `seed-issue` authoring lane

- [ ] Add a complex-series authoring sub-section to both copies of `seed-issue` SKILL.md, integrated into the existing `## Report Structure` or `## Output Contract` flow.
- [ ] Document the rule: when the seed describes a problem too large for one consult cycle, the author MAY write an `### Issue Series Breakdown` block inside `## Recommended Direction`.
- [ ] Document that the seed remains exactly one root file — no per-leaf seed files are written by the seed skill itself.
- [ ] Document the halt-on-malformed-breakdown behavior so authors expect a structured error if they author a near-valid breakdown.
- [ ] Preserve the existing seed grill gate scope so `## Recommended Direction` remains outside the grill.
- [ ] Preserve the existing single-issue authoring path as the default.

### Workstream 3 — Tamdoma `tamdoma-seed-issue` authoring lane

- [ ] Mirror Workstream 2 inside both copies of `tamdoma-seed-issue` SKILL.md without changing the framework-anchor sections.
- [ ] Confirm `## Framework Context Anchors` and `## Doc/Code Tensions` still fire on every Tamdoma seed report, including complex-series seeds.
- [ ] Confirm the Tamdoma seed report's `Grounding:` footer line continues to list only framework doc paths consulted that turn — the breakdown's contents are not framework docs.

### Workstream 4 — Standard `consult-issue` import branch

- [ ] Insert a detection step inside `## Portable Seed Report Import Flow` between current step 7 and current step 8 in both copies of `consult-issue` SKILL.md.
- [ ] Express the materializer body as expanded numbered steps (8a–8h) inside the existing 17-step list OR as a `### Complex Series Materialization Sub-Flow` subsection nested under the existing `## Portable Seed Report Import Flow`. Do not introduce a new top-level `##` section.
- [ ] Implement the branching: marker absent -> continue single-issue path; marker present and parses -> hand off to materializer; marker present and malformed -> halt with structured error listing offending fields.
- [ ] Implement the materializer steps: create `issues/<series-slug>/`, write `SERIES.md`, create each `NN-<phase-slug>/`, write each `P-draft-<leaf-slug>.md`.
- [ ] Use the merged leaf-seed template from Fork 2 for each leaf write.
- [ ] Extend the existing `## Duplicate-State Guard` text to inspect unprefixed `issues/<series-slug>/` directories alongside prefixed-issue-root scans.
- [ ] Preserve the parent seed file in place.
- [ ] Do not create `planning/` or `implementation/` subfolders for the parent seed.
- [ ] Confirm the single-issue path is byte-identical for ordinary seeds (no regression in scaffold output).

### Workstream 5 — Tamdoma `tamdoma-consult-issue` import branch

- [ ] Mirror Workstream 4 inside both copies of `tamdoma-consult-issue` SKILL.md.
- [ ] Document the `Grounding:` footer determinism rule: activation determined once at start of turn; materialization inherits; footer lists only `.claude/docs/`, `.claude/workflow/`, `.claude/skills/_principles/` paths read during the turn; root artifacts belong in `## Framework Anchors` not `Grounding:`.
- [ ] Apply Fork 5: each Tamdoma-materialized leaf seed carries compact `## Framework Anchors` and `## Doc/Code Tensions` sections; `SERIES.md` carries none.
- [ ] Confirm the Tamdoma activation-and-fallback rule still defers to the base skill when activation markers are absent (series materialization is layered on top of the base import flow, not a separate gate).

### Workstream 6 — Verification

- [ ] Create `.claude/skills/_fixtures/series-import/` and seed it with `complex-seed/P-draft-fixture-complex.md` (deterministic breakdown: 3 phases, 2 parallel leaves in phase 1, 1 leaf in phase 2, 1 integration leaf at the end) and `ordinary-seed/P-draft-fixture-ordinary.md` (no breakdown).
- [ ] Author an expected-tree manifest alongside each fixture documenting the materializer output.
- [ ] Walk through the complex fixture: confirm materializer emits `issues/<series-slug>/`, `SERIES.md`, every numbered phase subfolder, every leaf `P-draft-<leaf-slug>.md`, parent seed preserved, no parent planning/implementation folders created.
- [ ] Walk through the ordinary fixture: confirm materializer is bypassed and the existing single-issue scaffold is created unchanged.
- [ ] Walk through a malformed-marker case: confirm the consult skill halts with a structured error listing offending fields rather than falling through to single-issue path.
- [ ] Confirm all three walkthroughs execute identically under both `consult-issue` and `tamdoma-consult-issue` (activation markers present for the Tamdoma path).
- [ ] Confirm walkthrough behavior matches across `.claude/skills/` and `.codex/skills/` installed roots (Claude and Codex behave identically).
- [ ] Record the walkthroughs as a reviewer-checkable trace document or fixture README under `.claude/skills/_fixtures/series-import/`.

### Workstream 7 — Documentation alignment

- [ ] Add a Root Artifacts row for `issue-series-structure.md` in `.claude/docs/reference-index.md` (per Findings #1).
- [ ] Confirm `issue-series-structure.md` itself does not need an edit (the schema lives in the skills, not in the structure doc).
- [ ] Confirm no other framework doc (`framework-overview.md`, `architecture.md`, `llm-context.md`) needs an edit for series shape — they currently describe `issues/` generically and remain accurate.
- [ ] Log the follow-up dependency in the implementation plan's addendum log: `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue` need to learn about `SERIES.md` per-leaf state updates; that is its own future issue.
- [ ] Record any inadvertent doc/code tension under `## Doc/Code Tensions` in the implementation plan if a divergence surfaces during execution.

## Acceptance Criteria

- Both copies of `seed-issue` SKILL.md (`.claude/skills/` and `.codex/skills/`) document the complex-series authoring lane with the locked breakdown schema; ordinary single-issue seed authoring is unchanged.
- Both copies of `tamdoma-seed-issue` SKILL.md carry the same authoring lane while preserving framework-anchor sections and grill-gate scope.
- Both copies of `consult-issue` SKILL.md detect a valid `### Issue Series Breakdown` during portable seed import (between current step 7 and step 8) and materialize the series folder (`SERIES.md` + numbered phase subfolders + flat leaf seeds) without introducing a new top-level `##` section.
- Both copies of `tamdoma-consult-issue` SKILL.md perform the same detection and materialization, with `Grounding:` footer behavior documented explicitly (activation determined once at start of turn; materialization inherits; root artifacts excluded from the footer).
- Ordinary root seed imports continue to produce the current single canonical issue folder shape unchanged.
- Complex root seed imports produce: `issues/<series-slug>/SERIES.md`, `issues/<series-slug>/NN-<phase-slug>/` for every declared phase, flat `P-draft-<leaf-slug>.md` files inside each phase subfolder following the merged leaf-seed template.
- Tamdoma-materialized leaf seeds carry compact `## Framework Anchors` and `## Doc/Code Tensions` sections; `SERIES.md` does not.
- Sibling leaf seeds are placed in the same phase folder only when the breakdown's parallelization claim asserts `files_disjoint`, `runtime_independent`, and `acceptance_independent` (all three).
- The final integration phase, when present, is last in the phase ordering.
- The parent root seed remains at `issues/P-draft-<systemic-slug>.md` and is not converted into a `planning/` + `implementation/` issue folder.
- The duplicate-state guard inspects unprefixed `issues/<series-slug>/` directories alongside prefixed-issue-root scans before materialization.
- A malformed `### Issue Series Breakdown` block halts the consult skill with a structured error listing offending fields; it does not fall through to single-issue import.
- Verification fixtures live under `.claude/skills/_fixtures/series-import/` and cover three scenarios: complex-series materialization, ordinary single-issue import, malformed-breakdown halt.
- `.claude/docs/reference-index.md` registers `issue-series-structure.md` under Root Artifacts.
- Standard and Tamdoma variants behave identically on the detection-and-materialization branch (Tamdoma adds framework-anchor capture on leaves and `Grounding:` footer determinism only).
- The same behavior reproduces across `.claude/skills/` and `.codex/skills/` installed roots.

## Done Means

The two seed skills (in both installed roots) can author a deterministic complex-series breakdown inside a single root seed report. The two consult skills (in both installed roots) can detect that breakdown and materialize the series folder + phase subfolders + leaf seeds without touching the parent seed and without spawning subagents. An operator can run a `consult-issue` (or `tamdoma-consult-issue`) invocation against either fixture and get the expected output shape on the first try, regardless of which agent is running. Ordinary single-issue seeds continue to import as before with byte-identical scaffold output. The locked breakdown schema is recorded in eight skill files with a documented drift-detection convention so future drift is detectable. The parent seed remains the canonical intent record. `.claude/docs/reference-index.md` registers `issue-series-structure.md` so the contract is discoverable through the framework's lookup map. The follow-up dependency for per-leaf `SERIES.md` state updates is logged as a known out-of-scope item for the implementation phase.

## Framework Anchors

### Skills

- `seed-issue` (global standard, both installed roots) — current SKILL.md confirms single-root-report contract, ownership filter, report structure, and seed grill gate scope.
- `tamdoma-seed-issue` (global Tamdoma variant, both installed roots) — current SKILL.md confirms framework anchor sections, activation behavior, anchor capture format.
- `consult-issue` (global standard, both installed roots) — current SKILL.md confirms `## Portable Seed Report Import Flow` (17 steps), canonical file model, substantive consultant file rule, duplicate-state guard, active worktree rule, issue state sync rule.
- `tamdoma-consult-issue` (this skill, both installed roots) — confirms framework anchor map, activation behavior, anchor capture format.

### Documentation

- `.claude/docs/reference-index.md` — required first lookup surface; vocabulary anchoring under `Documentation`. Does **not** currently register `issue-series-structure.md`; the implementation plan adds that row.
- `.claude/docs/framework-overview.md` — vocabulary anchoring for skills, subroutines, phases, lifecycle; confirms `issues/` is mutable lifecycle working state.
- `.claude/docs/architecture.md` — names `issues/` as the mutable working surface for the consult/implement/check/merge lifecycle; confirms durable fixtures belong under `.claude/`.
- `.claude/docs/llm-context.md` — vocabulary anchoring for the framework's own terms.

### Workflow

- None consulted in this planning grounding pass; the issue-series structure lives outside `.claude/workflow/`.

### Principles

- None consulted in this planning grounding pass.

### Root Artifacts

- `issue-series-structure.md` — the structural reference for `consult-issue` series materialization. The contract this issue wires through. Not yet registered in `.claude/docs/reference-index.md` Root Artifacts table — that registration is an implementation deliverable.

## Doc/Code Tensions

- `issue-series-structure.md` states that `consult-issue` converts a complex seed report into a series folder with phase subfolders and leaf seed reports, but the live standard and Tamdoma `consult-issue` SKILL.md files (in both installed roots) describe only single-issue portable seed import. The live behavior does not match the documented contract. Resolution: the implementation phase wires the contract through both consult skills in both installed roots (Workstreams 4 and 5).
- `issue-series-structure.md` expects the seed's `## Recommended Direction` to embed a full proposed series breakdown, but the live standard and Tamdoma `seed-issue` SKILL.md files (in both installed roots) describe only single-root-report authoring with no series-breakdown lane. The live behavior does not match the documented contract. Resolution: the implementation phase adds the authoring lane to both seed skills in both installed roots (Workstreams 2 and 3).
- `.claude/docs/reference-index.md` does not register `issue-series-structure.md` under Root Artifacts, despite that file being a published framework contract referenced by name in the seed report. The seed report and the original planning brief inherited an incorrect claim that the row already existed. Resolution: the implementation phase adds the Root Artifacts row so the contract is discoverable through the framework's lookup map (Workstream 7).
- `issue-series-structure.md` says `consult-issue` writes and updates `SERIES.md` as states change, but live state transitions are split across `consult-issue`, `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue`. Promising live state updates without touching the later state-owning skills would leave a quiet doc/code tension. Resolution: this issue scopes the materializer to write `SERIES.md` once at materialization with every leaf at `P-draft`; per-leaf state updates by later lifecycle skills are logged as an explicit follow-up dependency in the implementation plan's addendum log (Workstream 7).
- `issue-series-structure.md` lives at the repository root (Root Artifacts), not under `.claude/docs/`. The Tamdoma `Grounding:` footer line excludes root artifacts by current rule. The Tamdoma variants surface citations to this file via `## Framework Anchors` / `### Root Artifacts` instead of via `Grounding:`. Resolution: documented inline in this brief and re-stated explicitly in the import-branch text the implementation phase writes.

## Addendum Log

- 2026-05-23: Issue created via `tamdoma-consult-issue` `## Portable Seed Report Import Flow` from `issues/P-draft-series-seed-import.md` seed report. Planning brief authored from the seed plus framework grounding via `.claude/docs/reference-index.md`, current `seed-issue`, `tamdoma-seed-issue`, `consult-issue` SKILL.md files, and `issue-series-structure.md`. Claude's independent planning position written in the same turn per `## Portable Seed Report Import Flow` step 15.
- 2026-05-23: Codex independent planning position written from `planning/plan.md`, live standard/Tamdoma skill files in both Claude and Codex installed skill roots, `issue-series-structure.md`, `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, and `.claude/docs/architecture.md`.
- 2026-05-23: Claude planning rebuttal addendum written. Conceded five points to Codex (reference-index drift, fixture placement, Fork 5 anchor placement, both-skill-roots scope, YAML-in-fence schema format) and refined Fork 2 leaf-seed shape; held positions on the `Grounding:` footer behavior and the duplicate-state guard extension.
- 2026-05-23: Codex planning rebuttal addendum written. Pushed back on Claude's proposed `## Complex Series Materialization` top-level heading (brief's scope constraint forbids new `##` sections), independently ratified Claude's duplicate-state guard extension and three-claim parallelization format, and reaffirmed the reference-index correction.
- 2026-05-23: Operator-invoked deeper-debate round. Claude planning rebuttal-of-rebuttal conceded the `##`-heading violation (replace with `###` nesting or numbered-step dissolution), flagged three round-1 pre-concessions that Codex's rebuttal landed against blindly, and reaffirmed two independently-ratified risk callouts as hard implementation requirements.
- 2026-05-23: Codex planning rebuttal-of-rebuttal accepted Claude's round-1 concessions as settled, agreed on snake_case YAML keys inside the fence with title-case markdown headings outside, held firm on the `##`-heading prohibition, and confirmed the `Grounding:` footer determinism and the `SERIES.md` write-once-then-follow-up-dependency scope.
- 2026-05-23: Planning synthesis. All six forks resolved across two rebuttal rounds. Three inherited-error corrections (reference-index drift, fixture relocation, both-skill-roots scope) applied. Two risk callouts (duplicate-state guard extension, three-explicit-claim parallelization) elevated to hard implementation requirements. One heading-shape correction (no new top-level `##`) and one naming convention (snake_case YAML keys inside fence, title-case headings outside) finalized. `plan.md` rewritten as one coherent decision brief; consultant files preserved as-is.
