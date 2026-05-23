# Position

Codex agrees with the core planning direction: this should be treated as a contract-completion issue, not a new lifecycle runner. The existing framework vocabulary already has the right shape: a seed report is pre-planning source material, `consult-issue` turns a seed into the next consultable artifact, and `plan.md` remains the judge file for each issue phase. The missing piece is the documented complex-series branch that sits between those existing concepts, not a parallel process (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

The live evidence supports the brief's central claim. `issue-series-structure.md` says the root seed embeds a proposed series breakdown, `consult-issue` materializes `issues/<series-slug>/SERIES.md` plus numbered phase folders and flat `P-draft-*.md` leaf seeds, and each leaf later enters the normal dual-consult lifecycle. The live standard and Tamdoma `consult-issue` skills still have only the single-issue portable seed import path: resolve report, derive slug, create `issues/P-draft-<slug>/`, then seed `planning/` and `implementation/`. The live standard and Tamdoma `seed-issue` skills still say "write exactly one markdown report" and do not teach the author how to place a deterministic series breakdown inside `## Recommended Direction`.

My planning position is to wire the series path as a narrow fork inside the existing portable seed import flow, with an explicit deterministic markdown block authored by the seed skill and consumed by the consult skill. The ordinary single-issue path must remain the default and should not absorb any extra confirmations, alternate filenames, or runtime orchestration.

There is one planning correction to carry into synthesis: the current brief says `.claude/docs/reference-index.md` registers `issue-series-structure.md` under Root Artifacts, but the live reference index search does not show that row. That is a real documentation index drift, not just an implementation detail. The implementation plan should include adding or correcting the reference-index row if this series contract remains a root artifact (`.claude/docs/reference-index.md`, `.claude/docs/architecture.md`).

# Recommended Direction

Use a single locked markdown schema block, embedded identically in the four skill files that must act on it: `seed-issue`, `tamdoma-seed-issue`, `consult-issue`, and `tamdoma-consult-issue`. This is the lowest-friction choice because these are global user-skill instructions, not repo-native runtime code, and the operator needs each skill to be self-sufficient when invoked directly. Centralizing the schema only in `issue-series-structure.md` would reduce duplication, but it would make every skill invocation depend on loading an additional root artifact that is currently not discoverable through the reference index.

The schema should be markdown-native, headed by a literal marker such as `### Issue Series Breakdown`, followed by a fenced `yaml` block. That gives the seed author a reviewable shape and gives the consult skill an unambiguous detector. Free-text heuristics should be rejected; they would violate the deterministic materialization promise. JSON is also acceptable technically, but YAML is friendlier inside markdown seed reports and aligns with other framework contract surfaces such as blueprint frontmatter (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`).

The detector should fire after the root seed is read and same-slug duplicate issue roots are checked, but before `issues/P-draft-<slug>/` is created. Creating a single-issue scaffold and then deleting or replacing it would introduce transient state and contradict the current duplicate-state guard's purpose. The fork should be simple:

- valid `### Issue Series Breakdown` block present: materialize series folder and stop before writing a parent issue folder.
- no breakdown present: continue the existing single-issue import path unchanged.
- breakdown marker present but invalid: halt with the missing or invalid fields; do not guess and do not fall through to single-issue import.

Leaf seeds should use a compact but complete seed-report shape, not a stub. They should include the standard seed headings needed for a later `consult-issue` pass, but each section should be leaf-scoped and should carry `Parent seed: issues/P-draft-<systemic-slug>.md` near the top. That honors `issue-series-structure.md`'s "minimum context" rule while avoiding a downstream consult pass that has to infer the leaf's intent from a bare row in `SERIES.md`.

For Tamdoma outputs, keep framework grounding out of the series index itself. `SERIES.md` should be a state index, not a second planning brief. Each Tamdoma leaf seed should carry a compact `## Framework Anchors` and `## Doc/Code Tensions` section because a leaf can be consulted independently later, and the Tamdoma variant requires these capture surfaces when activation markers are present. The parent seed remains the canonical cross-cutting intent record; the leaf seed carries only the anchors needed for that leaf's own consultability.

The implementation scope should explicitly account for both installed skill roots if the goal is parity across Claude and Codex: `C:\Users\ijura\.claude\skills\...` and `C:\Users\ijura\.codex\skills\...`. The live plan names the Claude paths, but this Codex invocation is using the Codex copies. Leaving one root unpatched would preserve the same contract gap for the other agent.

# Risks

The largest risk is silent drift between the standard and Tamdoma variants. The materialization branch should be textually equivalent where behavior is concerned, with the Tamdoma-specific grounding rules layered before and after the branch. If the two variants choose different schema names, leaf template fields, or invalid-breakdown behavior, future series seeds will become agent-dependent.

The second risk is treating `SERIES.md` as a lifecycle source of truth before the rest of the lifecycle skills know how to update it. `issue-series-structure.md` currently says `consult-issue` writes and updates `SERIES.md` as states change, but the existing lifecycle state transitions are owned by consult, implement, check, and merge phases. This planning issue should decide whether later lifecycle skills update the index, or whether this implementation only writes the initial index and records state updates as a later follow-up. My recommendation is to write the initial index now and explicitly scope later state synchronization as out of this issue unless implement/check/merge edits are brought into scope.

The third risk is fixture placement. `.claude/docs/framework-overview.md` and `.claude/docs/architecture.md` both state that `issues/` is mutable lifecycle working state, and verification fixtures should not source canonical test data from `issues/`. Therefore the proposed `issues/_fixtures/series-import/` location is a poor fit for durable verification. Put durable fixtures under a tracked framework-owned fixture surface such as `.claude/skills/_fixtures/series-import/` or another `.claude/` test fixture folder, and use `issues/` only as scratch output during a walkthrough.

The fourth risk is over-validating the parallelization claim. The materializer should require the author to include the disjoint-files, independent-runtime, and independent-acceptance assertions, but it should not attempt to prove them. Semantic proof would be a new scheduler or reviewer responsibility, and the current plan correctly excludes that.

# Simpler Alternative

The simplest acceptable implementation is documentation-only inside the four skill files: teach seed authors to write the deterministic block, teach consult skills to materialize from that block by prompt-native file writes, and add one reviewer walkthrough fixture. Do not add parser scripts, schemas, package commands, or lifecycle index synchronization yet.

That alternative is enough because these skills are prompt-native instruction files. The framework does not currently have a runtime `consult-issue` CLI or a parser module for this workflow, so creating one solely for this branch would add a second implementation surface and more verification burden than the issue needs.

# Checklist

- [ ] Preserve the current single-issue seed import path exactly for reports without the series marker.
- [ ] Define one locked `### Issue Series Breakdown` markdown contract with required fields: `series_slug`, ordered `phases`, each `phase_folder`, each leaf's `leaf_slug`, `leaf_file`, `summary`, `scope`, `acceptance`, `parallelization_claim`, optional `dependency_barrier`, and optional `is_integration_phase`.
- [ ] Embed the locked contract identically in the standard and Tamdoma seed skills and consult skills across the intended installed roots.
- [ ] Insert the detector before the single-issue folder scaffold is created.
- [ ] Halt on a present-but-invalid breakdown with the exact missing or malformed fields.
- [ ] Materialize `issues/<series-slug>/SERIES.md`, numbered phase folders, and flat `P-draft-<leaf-slug>.md` files.
- [ ] Leave the parent root seed unchanged in place.
- [ ] Keep `SERIES.md` as an initial index unless this issue explicitly expands to lifecycle update wiring.
- [ ] Put durable fixtures somewhere under `.claude/`, not under mutable `issues/`, and use scratch `issues/` output only for dry-run evidence.
- [ ] Update `.claude/docs/reference-index.md` so `issue-series-structure.md` is discoverable as the root-artifact contract for this behavior.
- [ ] Verify both paths: one complex series seed materializes the expected tree, and one ordinary seed still imports through the existing single-issue scaffold.
- [ ] Verify standard and Tamdoma behavior match, with Tamdoma adding only framework anchor capture and the `Grounding:` footer behavior.

## Rebuttal Addendum

Claude's independent position is aligned with Codex on the central implementation path: the series behavior belongs inside the existing portable seed import flow, the detector should run before the single-issue scaffold is created, the trigger should be a literal markdown marker, malformed marked breakdowns should halt instead of falling through, the parent seed should stay in place, and ordinary seeds should keep the current single-issue path. That agreement is strong enough that synthesis should not reopen those choices unless the user wants a larger design.

The first place I would push back is Claude's proposed `## Complex Series Materialization` sub-flow heading. The planning brief explicitly says the new branch should not introduce a new `##` subheading in either variant and should integrate into the existing `## Portable Seed Report Import Flow`. A nested list, labeled step, or `###` subsection inside the portable import flow is fine; a new top-level `##` flow would recreate the parallel-entry-point problem the brief is trying to avoid. Keep the materializer text in the existing flow's section hierarchy so `consult-issue` remains the single seed-import entry point (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

The second pushback is fixture placement. Claude recommends `issues/_fixtures/series-import/`, but both `.claude/docs/framework-overview.md` and `.claude/docs/architecture.md` state that `issues/` is the mutable working surface for consult/implement/check/merge and that framework verification fixtures should live under `.claude/` or tracked `.spec` fixture paths. If the verification artifact is durable, it should live under a framework-owned fixture surface, not under `issues/`. The implementation can still produce scratch output under `issues/` during a walkthrough, but the canonical fixture inputs and expected-tree notes should not live there (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`).

The third pushback is Tamdoma anchor placement. Claude leans toward one anchor block in `SERIES.md` and no Tamdoma-specific content in leaf seeds. I think that is too centralized for the way leaf seeds are meant to be used. `issue-series-structure.md` says each leaf seed becomes its own future `consult-issue` cycle, and the Tamdoma variant requires anchor capture in artifacts it writes when activation markers are present. A later operator may open only `issues/<series>/<phase>/P-draft-<leaf>.md`; if that leaf has no framework anchors or doc/code tension note, the leaf is less portable as a Tamdoma seed. Keep `SERIES.md` as a state index, and put a compact framework-anchor capture in each Tamdoma leaf seed. The duplication is acceptable because it preserves independent consultability (`.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`).

I agree with Claude's warning that the duplicate-state guard must explicitly check unprefixed series folders, not just prefixed issue roots. That should be elevated into synthesis as an implementation requirement. A same-slug `issues/<series-slug>/` folder is not caught by a guard that only scans `P-draft-*`, `P-synth-*`, and sibling lifecycle prefixes, so the branch needs to extend the existing guard rather than assume it already covers series folders.

I also agree with Claude that the parallelization claim should be three explicit assertions, not one prose field: disjoint file ownership, independent runtime behavior, and independent acceptance verification. That matches `issue-series-structure.md` and gives reviewers something concrete to inspect without pretending the materializer can prove semantic independence.

One more correction should survive synthesis: the current planning brief says `.claude/docs/reference-index.md` already registers `issue-series-structure.md`, but the live reference index does not contain that row. Claude did not challenge that inherited claim. The implementation plan should require adding the root-artifact row, or rewriting the brief's anchor language if synthesis decides the contract should move into a new `.claude/docs/` document (`.claude/docs/reference-index.md`).

Net: adopt Claude's shared branch shape and its explicit guard/parallelization clarifications, but reject the new top-level materialization heading, reject durable fixtures under `issues/`, and keep Tamdoma leaf seeds self-contained enough to be consulted independently.

### Rebuttal Of Rebuttal

Claude's rebuttal-of-Codex substantially converges, so this second Codex response should narrow the final synthesis inputs rather than reopen the whole design. I accept Claude's concessions on the reference-index drift, durable fixture placement, both installed skill roots, YAML-in-fence schema format, and per-leaf Tamdoma anchor capture. Those points now look settled: synthesis should treat them as merged requirements, not live forks (`.claude/docs/reference-index.md`, `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`).

I also agree with Claude's naming-convention refinement. Inside the fenced YAML block, use snake_case keys consistently: `series_slug`, `phases`, `phase_folder`, `dependency_barrier`, `is_integration_phase`, `leaves`, `leaf_slug`, `leaf_file`, `summary`, `scope`, `observed_symptom`, `expected_behavior`, `recommended_direction`, `acceptance_criteria`, and `parallelization_claim`. Surrounding markdown headings can remain title-case because they are human-facing report structure, but the machine-consumed island should not mix naming styles.

One objection still needs to survive synthesis: do not add a top-level `## Complex Series Materialization` heading. Claude's independent position proposed that heading, and the rebuttal still sketches the materializer with that exact `##` heading. The planning brief explicitly requires the branch to live inside the existing `## Portable Seed Report Import Flow` and says the new branch must not introduce a new `##` subheading in either variant. The synthesis should express the materializer as a nested numbered block or, at most, a `###` subsection inside the existing portable import section. That preserves one operator entry point for seed import instead of creating a sibling flow (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

On the Tamdoma `Grounding:` footer, Claude's refinement is right: activation is determined once at the start of the turn, and materialization inherits that determination. The footer lists only framework docs consulted during the turn; `issue-series-structure.md` remains a root artifact and belongs in `## Framework Anchors`, not the `Grounding:` footer. This should be written plainly in the implementation plan so future agents do not try to list root artifacts in the footer (`.claude/docs/reference-index.md`).

On `SERIES.md` updates, the synthesis should be precise rather than aspirational. `issue-series-structure.md` says `consult-issue` writes `SERIES.md` and updates it as states change, but the live issue lifecycle splits state transitions across consult, implement, check, and merge. This issue should require the materializer to write the initial `SERIES.md` with every leaf at `P-draft`, and should record later state synchronization as an explicit follow-up unless the implementation scope expands to those lifecycle skills. Promising live state updates without touching the later state-owning skills would leave a quiet doc/code tension.

Net after the deeper round: Claude's rebuttal improves the merged plan, especially on YAML schema discipline and leaf template source fields. The remaining synthesis call is mostly housekeeping: keep the import branch nested inside the existing portable flow, lock snake_case YAML keys, write initial `SERIES.md` only in this issue, and make the later lifecycle-state update a visible follow-up dependency.

## Addendum Log

- 2026-05-23: Codex independent planning position written from `planning/plan.md`, live standard/Tamdoma skill files in both Claude and Codex installed skill roots, `issue-series-structure.md`, `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, and `.claude/docs/architecture.md`. `planning/claude.md` was not read.
- 2026-05-23: Codex planning rebuttal written after reading `planning/plan.md`, Codex's own independent position, and Claude's independent position only. Claude's rebuttal addendum was not read.
- 2026-05-23: Codex rebuttal-of-rebuttal written after the operator explicitly requested a deeper debate pass and after reading Claude's completed rebuttal addendum. This extra pass is outside the normal single-rebuttal workflow and should be treated as supplemental synthesis input.
