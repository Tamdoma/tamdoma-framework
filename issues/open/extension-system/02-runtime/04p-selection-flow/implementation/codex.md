# Position

Codex recommends treating the current `implementation/plan.md` as an inert placeholder, not as the execution contract. The issue is in `I-draft`, but the implementation brief still says "Pending planning synthesis"; the implementation synthesis must rewrite that brief from the approved planning decision before anything executes. The inherited planning decision is already concrete enough to ground the implementation position: extend `admin-select-blueprint` for initial extension selection, add `admin-select-extensions` for later pre-attach add/remove, and put the shared selection procedure in one named home so both surfaces cannot drift (`issues/open/extension-system/02-runtime/04p-selection-flow/planning/plan.md`).

The lowest-complexity implementation shape is documentation/procedure first, not a new command runner. These admin surfaces are prompt-native skill docs today: `admin-select-blueprint` is a `SKILL.md` procedure with `disable-model-invocation: true` and `user-invocable: true`, not a TypeScript command module (`.claude/skills/admin-select-blueprint/SKILL.md`). Therefore the shared selection core should be a shared skill subroutine document under `.claude/skills/_shared/subroutines/`, with both admin skills required to load it. It should use the existing typed blueprint resolver as the live resolution primitive instead of copying workspace/global fallback logic (`.claude/skills/_shared/subroutines/README.md`; `.claude/hooks/infrastructure/blueprint-resolution.ts`).

My recommended shared home is `.claude/skills/_shared/subroutines/mapping/extension-selection.md`. The `mapping` partition is already an accepted shared-subroutine partition, and the procedure maps a selected blueprint plus workspace state into selected extension ids and optional deltas (`.claude/workflow/skill-shape-contract.md`). The subroutine should own the reusable steps: resolve the active blueprint, read `extension_points[]`, resolve registry manifest descriptions, restrict candidates to the active blueprint's allowlist, define initial-set versus later-delta semantics, and write `selected_extension_ids` / `extension_selection_log` through the validated workspace-state path (`.claude/schemas/blueprint.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`; `.claude/extensions/README.md`).

`admin-select-blueprint` should stay a flat skill rather than becoming partitioned. Its one-time ownership is still blueprint binding: copy selected blueprint to `/.spec/schema.md`, flip `/.spec/config.md` to `mode: blueprint`, and write initial blueprint execution state (`.claude/skills/admin-select-blueprint/SKILL.md`). The implementation should add a new post-binding extension-selection step that calls the shared subroutine in "initial selection" terms, writes the selected set directly, and does not write change-log rows for initial yes answers, matching the planning synthesis and the state schema's "pre-attach changes" wording (`.claude/schemas/state-workspace.schema.yaml`; `issues/open/extension-system/02-runtime/04p-selection-flow/planning/plan.md`).

`admin-select-extensions` should be a new narrow user-invocable admin skill. Its ownership should be only pre-attach add/remove for an already-bound blueprint; it must never copy `/.spec/schema.md`, flip config mode, or reset phase state. It should call the same shared subroutine in "delta" terms, re-read state immediately before writing, consume the 05p boundary predicate, and append exactly one `extension_selection_log` row for each successful add/remove (`.claude/workflow/orchestrator/state-and-modes.md`; `issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`).

The implementation plan should make the 05p predicate a dependency, not reimplement it. The current 05p planning synthesis defines the predicate as the attach point's `after_phase` being phase-complete: log registered, deterministic verification passed, shared-output promotion done when required, and checkpoint approval when the anchor phase is checkpointed. 04p should quote that predicate into the execution plan and into `admin-select-extensions`, but 04p should not own the predicate's definition (`issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`; `.claude/workflow/orchestrator/state-and-modes.md`).

# Recommended Direction

Rewrite the implementation synthesis around four small workstreams:

1. **Shared selection subroutine.** Add `.claude/skills/_shared/subroutines/mapping/extension-selection.md` as the single prompt-native procedure both admin skills use.
2. **Initial ask in `admin-select-blueprint`.** Add one post-binding step that asks over allowed extension offers and writes `selected_extension_ids`.
3. **New `admin-select-extensions` skill.** Add a narrow admin command for pre-attach add/remove deltas.
4. **Targeted verification.** Extend existing state and blueprint tests only where this leaf owns behavior; leave registry-wide and dangling-reference enforcement to `06s-verify-gates`.

The shared subroutine should define two explicit call shapes without becoming a multi-mode user surface:

- `initial selection`: input is the selected blueprint plus operator yes/no answers; output is the replacement `selected_extension_ids` set and no log rows.
- `pre-attach delta`: input is one requested add/remove id; output is updated `selected_extension_ids` plus one `extension_selection_log` row after the write-time boundary check passes.

That gives the implementation a single shared truth while preserving the two operator-facing lifecycle moments.

# Risks

- **Implementation brief is stale.** The current `implementation/plan.md` is still a scaffold. If synthesis copies it forward as-is, implementers will have no execution contract. The first implementation synthesis task is to replace the placeholder with the approved planning decision and this implementation analysis.
- **Wrong shared-home shape.** A TypeScript helper might be useful later, but adding one prematurely would make prompt-native admin skills depend on a runner shape they do not currently have. A shared subroutine document matches existing skill conventions and can still point at `blueprint-resolution.ts` for the typed resolver.
- **Boundary drift.** If `admin-select-extensions` paraphrases the attach-point predicate differently from 05p, add/remove can disagree with resume. The execution plan must quote the 05p predicate exactly and include a regression item for checkpointed anchor phases.
- **State reset blast radius.** Do not implement add/remove as re-invocation of `admin-select-blueprint`. That skill's body is mostly one-time blueprint binding; putting delta behavior there would require "skip the dangerous steps" exceptions.
- **Log semantics regression.** Initial yes answers must not become `extension_selection_log` rows. The log is a pre-attach change log, not a full event stream (`.claude/schemas/state-workspace.schema.yaml`).
- **Verification overreach.** This leaf should not absorb 06s's registry/dangling-id gate. It should preserve a forward handoff for duplicate extension ids across attach points, dangling manifest ids, and invalid extension registry entries.

# Simpler Alternative

Keep the shared selection procedure inline in `admin-select-blueprint` and have `admin-select-extensions` reference that section by heading. I do not recommend it. It would create a fragile cross-file documentation dependency and violates the synthesis requirement for "one named home" more than a shared subroutine does.

A heavier alternative is a typed library under `.claude/skills/_shared/libraries/extension-selection/`. I would only choose that if implementation discovers an existing executable state-write API both skills already invoke. The current admin skill surface is prompt-native, so a shared subroutine is the smaller fit.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer says "Pending planning synthesis" and instead inherits the planning decision.
- [ ] Add `.claude/skills/_shared/subroutines/mapping/extension-selection.md` with the reusable procedure and citations to `blueprint-resolution.ts`, `blueprint.schema.yaml`, `state-workspace.schema.yaml`, and the extension registry docs.
- [ ] Update `admin-select-blueprint/SKILL.md` after its existing blueprint-binding steps to call the shared subroutine for initial extension selection.
- [ ] Ensure initial selection writes `selected_extension_ids` directly and writes no `extension_selection_log` rows.
- [ ] Add `.claude/skills/admin-select-extensions/SKILL.md` as `disable-model-invocation: true` and `user-invocable: true`.
- [ ] In `admin-select-extensions`, require an active workspace and already-bound blueprint; never activate/switch workspace, copy `/.spec/schema.md`, flip config mode, or move phase state.
- [ ] In `admin-select-extensions`, re-read workspace state and re-resolve the active blueprint immediately before state mutation.
- [ ] Quote and consume the 05p attach-point predicate verbatim; refuse at or after the boundary and name `admin-design-mini-blueprint`.
- [ ] Keep offer candidates limited to the active blueprint's `extension_points[].extension_ids`.
- [ ] Add/extend tests around workspace state schema validity, phase advancement preserving selection fields, initial selection versus delta-only log semantics, and skill-shape scan coverage for the new skill/shared subroutine.
- [ ] Run targeted verification: `bun .claude/hooks/tests/test-blueprint-extension-points.ts`, `bun .claude/hooks/tests/test-validate-mode-source.ts`, `bun .claude/hooks/tests/test-phase-advancement.ts`, `bun .claude/hooks/scripts/scan-skill-shape.ts`, and `bun issues/.scripts/lifecycle.ts --self-test`.

## Rebuttal Addendum

Claude's implementation position is right to sharpen three risks my independent pass underweighted: the extension registry is currently inert, there is no existing extension-id-to-manifest resolver, and the resume proof cannot honestly be claimed end-to-end until the fixture extension leaf supplies a real registry entry (`.claude/extensions/README.md`; `.claude/docs/extensions.md`). Those should be carried into synthesis as execution-plan constraints, not left as implicit acceptance debt.

I disagree with Claude's proposed physical home for the shared prompt procedure. The live framework distinguishes `.claude/shared/` as shared assets and rendering/data primitives, while `.claude/skills/_shared/subroutines/` is explicitly the shared procedure home for reusable skill-internal patterns (`.claude/docs/reference-index.md`; `.claude/skills/_shared/subroutines/README.md`; `.claude/skills/_shared/common-boilerplate.md`; `.claude/workflow/skill-shape-contract.md`). The current `.claude/shared/` directory contains asset/catalog families such as background patterns, logo templates, and section catalogs, not admin-skill procedures. Putting `extension-selection` there would create exactly the parallel placement convention this issue is trying to avoid. The synthesis should keep the shared selection procedure at `.claude/skills/_shared/subroutines/mapping/extension-selection.md`.

Claude's `extension-resolution.ts` point is directionally good but should be treated as a plan fork, not silently promoted into this leaf. The current planning synthesis binds 04p to a shared "resolve active blueprint -> read extension_points[] -> write selection fields" home and specifically names `blueprint-resolution.ts` as the existing resolver to reuse for the blueprint half; it does not assign 04p ownership of a new typed extension registry resolver (`issues/open/extension-system/02-runtime/04p-selection-flow/planning/plan.md`; `.claude/hooks/infrastructure/blueprint-resolution.ts`). Because 05p and 06s also need registry resolution, the implementation synthesis should either assign a small shared `extension-resolution.ts` owner explicitly or keep the manifest read inside the one shared markdown subroutine as the temporary single home. What it must not do is let each leaf hand-roll `.claude/extensions/<id>/extension.yaml` reads.

Claude's "fixture-gated proof tail" should become an execution-plan distinction. 04p can still implement the selection mechanism and validate it with a temporary or fixture-shaped manifest, because the schema and registry layout are already defined (`.claude/schemas/extension.schema.yaml`; `.claude/extensions/README.md`). But the terminal acceptance wording should not say the real grouped-offer and resume proof are complete until 07s contributes the registry fixture. I would phrase this as mechanism-complete in 04p, integration-proven in 07s, with 04p documenting the exact re-read path through workspace `state.md` (`.claude/workflow/orchestrator/state-and-modes.md`; `.claude/workflow/templates/workspace-state-template.md`).

Claude also caught a useful state-write confirmation: `admin-select-blueprint`'s illustrative state block still names `active_skill`, while `state-workspace.schema.yaml` requires `active_agent`, `blocked`, and `last_updated` (`.claude/skills/admin-select-blueprint/SKILL.md`; `.claude/schemas/state-workspace.schema.yaml`). I do not think 04p should broaden into a state-schema migration, but the implementation plan must require confirming the actual validated write surface before adding `selected_extension_ids`. If the current admin skill prose is stale against the validator, the 04p edit should update only the touched state-write recipe enough that the extension fields land in the schema-governed workspace runtime state without widening the issue.

Net: accept Claude's fixture, resolver, timestamp, and state-write risks; reject `.claude/shared/` as the shared prompt-procedure home; and keep this leaf narrow. The implementation synthesis should produce a plan that starts by rewriting the placeholder `implementation/plan.md`, then adds the `_shared/subroutines/mapping/extension-selection.md` procedure, extends `admin-select-blueprint`, adds `admin-select-extensions`, records the 05p predicate verbatim, and explicitly marks registry-backed proof as dependent on 07s.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Codex wrote the independent implementation position from the placeholder `implementation/plan.md`, the approved planning synthesis, and live framework surfaces without reading `implementation/claude.md`.
- 2026-06-14: Codex wrote the implementation rebuttal against Claude's independent implementation position, accepting the resolver/fixture/state-write risks while rejecting `.claude/shared/` as the shared procedure home.
