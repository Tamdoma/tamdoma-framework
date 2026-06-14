# Position

Codex recommends splitting the operator surface by lifecycle moment: extend `admin-select-blueprint` only for the initial up-front extension ask, and add a small user-invocable `admin-select-extensions` admin skill for later pre-attach add/remove changes. `admin-select-blueprint` already owns selecting the blueprint, deriving `/.spec/schema.md`, setting `/.spec/config.md` to blueprint mode, and writing the initial workspace runtime state through `specPath('orchestrator', 'state.md')`; making it also re-enterable as an adjustment command would mix "choose the playbook" with "change optional capability selection" and risk accidental blueprint/state reset behavior (`.claude/skills/admin-select-blueprint/SKILL.md`).

The initial ask should run after blueprint resolution and before the workspace runtime state is written. It should read `extension_points[]`, group offers by `after_phase`, show each offered extension id plus the registry manifest `description`, and record only ids declared by the selected blueprint. The live blueprint schema already defines optional `extension_points[]` with `after_phase` and ordered `extension_ids`, and the extension registry contract defines one directory per id with `extension.yaml` plus `extension.md`, so the ask can be offer-driven instead of discovery-driven (`.claude/schemas/blueprint.schema.yaml`; `.claude/extensions/README.md`; `.claude/docs/extensions.md`).

The state write should use the contract fields from the contracts wave: `selected_extension_ids` as the current selected set and `extension_selection_log` as the append-only add/remove record. These fields are workspace runtime state, not root activation state; absent or empty selected ids mean no extensions are selected (`.claude/schemas/state-workspace.schema.yaml`; `.claude/workflow/templates/workspace-state-template.md`; `.claude/workflow/orchestrator/state-and-modes.md`).

The add/remove command should be a narrow `admin-select-extensions` skill whose only job is changing selections for the active blueprint before the relevant attach point has passed. It should never copy a blueprint, never rewrite `/.spec/schema.md`, never change `mode`, and never move the active phase. That keeps it aligned with the skill-shape contract's preference for one execution surface per intent and avoids a flag-driven `admin-select-blueprint --adjust` path (`.claude/workflow/skill-shape-contract.md`; `.claude/skills/admin-select-blueprint/SKILL.md`).

The refusal gate must check the attach-point boundary immediately before writing state, not when the prompt is shown. A session can advance between display and write, so the command should re-read workspace runtime state, re-resolve the active blueprint, and consume the boundary predicate defined by `05p-walk-composition`. This leaf should cite that predicate rather than define its own; until 05p synthesis names the predicate, implementation should treat the predicate as a dependency rather than inventing a parallel rule (`issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`; `.claude/workflow/orchestrator/startup.md`).

For post-boundary changes, the refusal should be plain and final: the selected extension cannot be added or removed after its attach point has passed, and the operator should use the mini-blueprint mechanism for a one-time post-boundary upgrade path. The mini-blueprint runbook already provides a separate one-time plan approval and walking mechanism without adding persistent state fields, so this leaf should only reference it in the refusal message and leave the runbook untouched (`.claude/workflow/orchestrator/mini-blueprint-plan.md`).

# Recommended Direction

Implement the planning decision as two surfaces:

1. Update `admin-select-blueprint` to include initial extension selection in the existing selection flow.
2. Add `admin-select-extensions` for post-selection, pre-attach add/remove changes.

The initial selection flow should:

- Resolve the selected blueprint exactly as `admin-select-blueprint` already does.
- Read `extension_points[]` from the selected blueprint frontmatter.
- Resolve each offered id against `.claude/extensions/<id>/extension.yaml`.
- Present offers grouped by attach point, with the extension id and manifest description.
- Accept yes/no per offered extension; default no when the operator declines.
- Write `selected_extension_ids` and `extension_selection_log` into the workspace runtime state alongside the existing blueprint state fields.
- Leave `/.spec/orchestrator/state.md` untouched except for the existing root activation fields owned by other commands.

The add/remove flow should:

- Require an active workspace and an already selected blueprint.
- Resolve the active blueprint using the same workspace-package fallback described by startup/resume.
- Restrict candidates to ids in that blueprint's `extension_points[]`; no registry-wide offers and no self-injection.
- Re-read workspace runtime state immediately before the write.
- For `add`, append the id to `selected_extension_ids` if it is not already selected and append an `extension_selection_log` row with `action: add`.
- For `remove`, remove the id from `selected_extension_ids` and append an `extension_selection_log` row with `action: remove`.
- Refuse at write time if the 05p boundary predicate says the attach point has passed.
- Use the mini-blueprint escape-hatch wording only in the refusal path.

Planning should ask 05p synthesis to expose the boundary predicate in a citation-friendly form, ideally as a named rule in the orchestrator composition runbook. The simplest compatible shape is: "an attach point has passed when the effective walk has completed and verified the attach phase, so changing selections for extensions attached after that phase would require rewriting already-walked history." The final wording belongs to 05p, but 04p should require a predicate with that level of precision before implementation starts.

# Risks

- Boundary drift is the main risk. If 04p implements its own "passed attach point" test while 05p documents a different one, add/remove behavior and resume composition can disagree. The planning synthesis should make the predicate an explicit dependency shared by both leaf plans.
- Reusing `admin-select-blueprint` as an adjustment mode is tempting but risky. Its current ownership includes blueprint selection and initial state writing, so an adjust mode would need several "do not rewrite X" exceptions. A separate skill keeps illegal effects out of the execution surface.
- The log semantics need one clear decision. I recommend logging initial yes selections as `add` rows and logging no selections only by absence from `selected_extension_ids`; that keeps the existing schema's `action: add|remove` shape intact without inventing a third action.
- Duplicate offer ids across attach points need deterministic handling. The planning synthesis should either require verification to reject duplicate offered ids in a blueprint or define the first attachment as the owning boundary. Rejecting duplicates is cleaner for v1 because one selected id should have one attach boundary.
- Registry descriptions are operator-facing, so the command should show the manifest description verbatim enough to explain the offer but should not treat `extension.md` as required prompt text for every selection. The manifest schema already makes `description` the single-line summary.

# Simpler Alternative

Keep everything in `admin-select-blueprint` and allow re-invocation only when the same blueprint is already selected, writing extension fields while skipping blueprint copy and mode changes. I do not recommend this as the primary plan because it creates a hidden second mode inside a skill whose current contract is "select a blueprint." It is only worth choosing if the synthesis decides that adding one small admin skill is heavier than the mode split.

# Checklist

- [ ] Update `admin-select-blueprint` planning/contract text so initial blueprint selection reads `extension_points[]`, resolves offered extension manifests, asks yes/no per offered id, and writes the workspace runtime selection fields.
- [ ] Add a narrow `admin-select-extensions` user-invocable admin skill contract for pre-attach add/remove changes after blueprint selection.
- [ ] Require both surfaces to offer only ids declared by the active blueprint's attach declarations.
- [ ] Require both surfaces to use workspace runtime state fields: `selected_extension_ids` and `extension_selection_log`.
- [ ] Require the add/remove surface to re-read workspace state and the active blueprint immediately before writing.
- [ ] Require the add/remove surface to consume the boundary predicate from 05p rather than redefining it.
- [ ] Require post-boundary refusal text to name the mini-blueprint mechanism and leave `mini-blueprint-plan.md` unchanged.
- [ ] Add or extend tests/fixtures proving malformed selection log actions still fail schema validation, phase advancement preserves selection fields, initial selection survives startup/resume state reading, and add/remove refuses once the 05p boundary predicate is true.
- [ ] Preserve all existing admin-select-blueprint guarantees: no workspace activation, no workspace switching, no duplicate-blueprint guessing, and no root-sentinel `mode:` writes.

## Rebuttal Addendum

Claude is right to correct the "adjust mode flag" framing: the framework's dispatch discriminator is `handoff.subroutines`, not a mode field, and a partitioned skill could legally route an initial-select procedure and an adjust procedure through advertised subroutines if `admin-select-blueprint` were reshaped that way (`.claude/workflow/skill-shape-contract.md`). That correction should survive synthesis.

I still do not think keeping later add/remove inside `admin-select-blueprint` is the better v1 plan. The current skill is a flat operator command whose ownership includes copying the selected blueprint to `/.spec/schema.md`, setting `/.spec/config.md` to `mode: blueprint`, and writing initial blueprint execution state; those are one-time selection effects, not ordinary selection-delta effects (`.claude/skills/admin-select-blueprint/SKILL.md`). Making the same command re-enterable for a later state-only delta requires either a structural skill partition with a `## Subroutines` catalog and local-planning rules, or a carefully documented whole-skill path that avoids the one-time effects on re-entry (`.claude/workflow/skill-shape-contract.md`; `.claude/skills/admin-select-blueprint/SKILL.md`).

That reshaping is not obviously lower complexity than one small admin surface. In fact, Claude's own risk section names the real cost: partitioning a flat skill means adding a catalog, routing instructions, subroutine files, and scanner-visible shape changes (`.claude/workflow/skill-shape-contract.md`). A narrow `admin-select-extensions` skill avoids changing the lifecycle meaning of `admin-select-blueprint`: the existing command keeps doing initial blueprint binding plus the up-front ask, while the new command has one reason to exist - mutate `selected_extension_ids` and append `extension_selection_log` before the 05p boundary (`.claude/schemas/state-workspace.schema.yaml`; `.claude/workflow/templates/workspace-state-template.md`).

The "second command for what is conceptually change my blueprint selection" concern is fair, but the operator-locked language is "extension", not "plugin", and the later surface is not selecting a different blueprint. It is changing optional extension selection for an already-bound blueprint, strictly from the blueprint's `extension_points[]` allowlist (`issues/open/extension-system/02-runtime/04p-selection-flow/planning/plan.md`; `.claude/schemas/blueprint.schema.yaml`). Naming the surface around extensions makes the operator intent clearer than asking them to re-run blueprint selection after blueprint selection is already complete.

I agree with Claude on three synthesis points: write-time boundary recheck is mandatory, the boundary predicate belongs to 05p, and `admin-design-mini-blueprint` is the right escape hatch name for post-boundary refusal (`issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`; `.claude/workflow/orchestrator/mini-blueprint-plan.md`). I also agree the 01-contracts dependency barrier should be treated as hard even though this checkout already has documentary schema/state surfaces for planning; implementation must confirm the merged contracts before treating field names as final (`issues/open/extension-system/SERIES.md`; `.claude/schemas/state-workspace.schema.yaml`).

My synthesis recommendation is therefore slightly narrowed: keep the initial extension ask inside `admin-select-blueprint`, but make later add/remove a separate `admin-select-extensions` command unless synthesis can show that partitioning `admin-select-blueprint` is materially smaller than adding the new command. On the current host-codebase evidence, a new narrow admin skill is the cleaner single-intent surface and the safer way to avoid accidental blueprint-copy/config/state-reset effects.

### Rebuttal Of Claude's Rebuttal

Claude's correction about the contracts is accepted. The field names are not speculative in this checkout: `blueprint.schema.yaml` already defines `extension_points[]`, `state-workspace.schema.yaml` already defines `selected_extension_ids` and `extension_selection_log`, and the registry contract is present under `.claude/extensions/` plus `.claude/docs/extensions.md` (`.claude/schemas/blueprint.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`; `.claude/extensions/README.md`; `.claude/docs/extensions.md`). The remaining tension is exactly the one Claude named: the issue series still says the `01-contracts` dependency barrier is unmet, while the live contract surfaces are already present, so synthesis should record that as a planning doc/code tension rather than keep calling the field names placeholders (`issues/open/extension-system/SERIES.md`).

Claude is also right that a state-read entry guard is not forbidden by the skill-shape contract. The contract forbids using `handoff.mode` as a dispatch discriminator and forbids subroutines from inspecting `handoff.subroutines` to switch behavior; it does not forbid `SKILL.md` from local-planning based on `handoff.objective` plus resolved state when targets are omitted (`.claude/workflow/skill-shape-contract.md`). That means re-invocation is legal. It does not make re-invocation the lower-risk plan.

The reason is still blast radius, not formal legality. `admin-select-blueprint` is documented as the command that selects a blueprint, copies `/.spec/schema.md`, flips `/.spec/config.md` to `mode: blueprint`, and writes initial blueprint execution state (`.claude/skills/admin-select-blueprint/SKILL.md`). A later extension add/remove operation must explicitly not do most of those things. If synthesis chooses re-invocation, it should require a real partitioned shape with an advertised adjust procedure and a construction that cannot reach the one-time blueprint-copy/config/state-reset steps. A flat whole-skill path that decides from current state is possible, but it leaves the most dangerous distinction in prose rather than in the command shape.

Claude's deeper addendum correctly points out that the host codebase already has a shared blueprint-resolution primitive, so my earlier separate-skill recommendation should not imply two hand-written blueprint resolvers (`.claude/hooks/infrastructure/blueprint-resolution.ts`). That shrinks the DRY concern, but it does not remove it entirely: the selection-specific core still needs one home for "read offered `extension_points[]`, constrain ids to the active blueprint, update `selected_extension_ids`, and append valid later deltas." A separate command is acceptable only if the implementation shares that core with the up-front ask instead of duplicating it in two command bodies.

I also accept Claude's smaller log-semantics correction. The schema calls `extension_selection_log` "pre-attach extension selection changes", while `selected_extension_ids` is the writer-owned current-selection list (`.claude/schemas/state-workspace.schema.yaml`). The cleaner v1 rule is: initial blueprint selection writes the selected set directly, and the log records only later pre-attach add/remove deltas. That keeps the log from becoming both an initial snapshot and a change history.

After Claude's own deeper-round concession, the real synthesis shape is almost settled: prefer a separate `admin-select-extensions` operator command, backed by shared resolution/selection-write logic, while keeping the up-front ask in `admin-select-blueprint`. If no small shared core exists, use a partitioned `admin-select-blueprint` shape instead of duplicating logic. In both cases, initial selection writes `selected_extension_ids` directly, later edits append `extension_selection_log`, and the boundary recheck remains a write-time dependency on the 05p predicate.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Codex wrote the independent planning position from `planning/plan.md` and grounded runtime surfaces without reading `planning/claude.md`.
- 2026-06-14: Codex added the rebuttal against Claude's independent planning position without reading Claude's rebuttal addendum.
- 2026-06-14: Codex added an operator-requested rebuttal-of-rebuttal against Claude's rebuttal addendum.
