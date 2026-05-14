# Position

I recommend Option 1: remove `mode:` from the root activation sentinel and declare `/.spec/config.md` the single authoritative source for Direct mode vs Blueprint mode. The root sentinel's durable job is workspace activation, while workspace runtime state owns blueprint execution details such as `blueprint`, `phase`, and `current_phase_index` (`.claude/docs/architecture.md`). The documented startup order already reads `/.spec/config.md` first to confirm Blueprint mode, then reads the root sentinel for `workspace:`, then reads workspace-aware state for blueprint execution recovery (`.claude/workflow/orchestrator/startup.md`).

The observed defect is not a `specPath` bug. `specPath('orchestrator', 'state.md')` correctly routes to `/.spec/workspaces/<name>/orchestrator/state.md` when a workspace is active, while `rootSpecPath(...)` remains root-scoped for control-plane files. That split matches the framework's control-plane vs workspace-runtime ownership model (`.claude/docs/architecture.md`). The bug is that the root sentinel template still carries a write-once `mode: direct` value even though no later init-lifecycle skill owns synchronizing it.

The planning brief is directionally right, but it understates one implementation constraint: `.claude/workflow/.spec-template/orchestrator/state.md` is currently reused both for the root sentinel and for lazy workspace runtime seeding in `.claude/hooks/infrastructure/ensure-spec-exists.ts`. Deleting `mode:` from that shared template without separating the two runtime shapes can make newly seeded workspace runtime state lose a field that several hooks still read as the Blueprint-mode discriminator. That is the main planning correction I would make before implementation.

The durable planning decision should therefore be: `/.spec/config.md` is authoritative for `mode`; root state must not carry `mode`; workspace state may temporarily retain `mode` as a derived runtime/cache field only while existing hook code depends on it, and every derived value must be validated against `/.spec/config.md`. This satisfies the issue's "single authoritative surface" requirement without forcing a larger rewrite of phase-sequence, phase-actor, checkpoint, and post-task progression logic in the same fix.

# Recommended Direction

Use a root-vs-workspace state contract, not a parity-across-three-surfaces contract.

1. Declare `/.spec/config.md` authoritative for `mode` in `state-and-modes.md` and tighten `startup.md` so the resume gate never treats root `state.md` as a mode source (`.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/startup.md`).
2. Remove `mode:` from the root activation sentinel shape. The root sentinel should carry `workspace:` and root recovery metadata only, consistent with the architecture doc's "root activation sentinel" language (`.claude/docs/architecture.md`).
3. Do not simply delete `mode:` from the only `.spec-template/orchestrator/state.md` without addressing workspace seeding. Either split the template into distinct root-sentinel and workspace-runtime templates, or update the seeding path so root bootstrap and workspace runtime creation use different emitted frontmatter shapes.
4. Keep workspace `mode: blueprint` as a derived value only if the implementation keeps current hook readers unchanged in the first pass. If kept, add a validator that compares workspace `mode` to `/.spec/config.md` before Task spawns and blocks mismatches with a stable code.
5. Add a migration step that strips legacy root-sentinel `mode:` when `/.spec/config.md` exists, logs the correction under `/.spec/learnings/corrections.md`, and does not hard-fail old consumer projects on first session start.
6. Update `admin-project-init`, `admin-activate-workspace`, `admin-select-blueprint`, and `admin-project-status` so each file names exactly which state surface it reads or writes for `mode` and which surface it must not write.
7. Update `state.schema.yaml` so it no longer treats all `state.md` files as the same shape. The cleanest contract is separate validation for root sentinel state and workspace runtime state; a conditional single schema is acceptable only if the validator can reliably distinguish those paths.

I would not choose Option 2. Keeping `mode:` in root state and requiring every mode-changing skill to write all three surfaces preserves the exact redundancy that caused the drift. It also makes future mode transitions depend on remembering one more write target instead of deleting the stale source.

# Risks

- Shared-template coupling is the highest risk. The live hook helper seeds workspace runtime state from the same template used for the root sentinel, so a naive root-template deletion can break workspace runtime defaults before `admin-select-blueprint` rewrites them.
- Several hook surfaces still infer Blueprint mode from workspace `state.md`, including phase actor resolution, phase sequence validation, parallel default-subroutine inference, post-task progression, and hook-state progression. A plan that removes workspace `mode:` too early is larger than this issue and risks weakening phase enforcement.
- `state.schema.yaml` currently validates by filename, not by root-vs-workspace role. Removing root `mode:` without schema role awareness may either block valid root-sentinel writes or weaken validation for real workspace runtime state.
- The current planning brief lacks the Tamdoma-specific `## Framework Anchors` and `## Doc/Code Tensions` sections required by the consult workflow. Synthesis should repair the brief shape when it rewrites `planning/plan.md`.
- Migration must be tolerant on first contact and strict afterward. Existing consumer projects should have legacy root `mode:` removed automatically, but a fresh post-fix project should not be allowed to reintroduce stale root-sentinel mode.
- `admin-project-status` is currently underspecified and very small. If its implementation exists outside `SKILL.md`, the implementation pass must find that runtime path rather than updating prose only.

# Simpler Alternative

The simpler alternative is to keep all current file shapes and update `admin-select-blueprint` to write `mode: blueprint` into `/.spec/orchestrator/state.md` as well as `/.spec/config.md` and workspace state, then add a parity validator.

That would likely be faster to implement, but I do not recommend it as the planning decision. It makes root state a live mode surface even though startup already treats `config.md` as the mode source and root state as the workspace pointer. It fixes the immediate symptom by adding synchronization work instead of removing the stale field.

# Checklist

- [ ] In synthesis, choose Option 1 with an explicit root-vs-workspace state-shape decision.
- [ ] In `state-and-modes.md`, add a source-of-truth section: `/.spec/config.md` owns `mode`.
- [ ] In `startup.md`, make the read order explicit: config for `mode`, root sentinel for `workspace`, workspace state for blueprint execution.
- [ ] Remove `mode:` from the root sentinel shape.
- [ ] Account for the shared-template seeding path before changing `.claude/workflow/.spec-template/orchestrator/state.md`.
- [ ] Decide whether to split root-state and workspace-state templates or emit workspace runtime state through a separate helper.
- [ ] Update schema validation so root sentinel state and workspace runtime state are not forced through one unconditional `mode` requirement.
- [ ] Add a migration path that strips legacy root-sentinel `mode:` and records the correction.
- [ ] Add a Task-spawn or startup validator that blocks root-sentinel `mode:` after migration and blocks any workspace `mode` that contradicts `/.spec/config.md`.
- [ ] Update the three init-lifecycle skills and `admin-project-status` with explicit read/write ownership.
- [ ] Add hook tests for fresh init, legacy root drift, workspace-active mode agreement, and no-workspace direct mode.
- [ ] Verify with `bun run hooks:typecheck`, the new hook tests, and `bun run framework:verify`.

## Rebuttal Addendum

Claude and Codex agree on the important decision: choose Option 1, make `/.spec/config.md` authoritative for `mode`, remove `mode:` from the root activation sentinel, and preserve workspace runtime `mode:` only as a derived execution cache while current hooks depend on it. That agreement is strongly grounded in the documented startup order, which reads `/.spec/config.md` for `mode` before reading the root sentinel and workspace-aware state (`.claude/workflow/orchestrator/startup.md`). It also matches the published ownership split between the root activation sentinel and workspace runtime state (`.claude/docs/architecture.md`).

My main rebuttal is against Claude's preferred Workstream B1 shape, not against the source-of-truth decision. Claude proposes adding `.claude/workflow/.spec-template/orchestrator/workspace-state.md` as a workspace-state template. That path is risky because the live bootstrap helper copies the entire `.claude/workflow/.spec-template` tree into root `/.spec/` when `/.spec/config.md` is missing. If the workspace template is placed under `.spec-template/orchestrator/`, fresh root bootstrap will also materialize an extra `/.spec/orchestrator/workspace-state.md` file in consumer projects. That adds an unintended root artifact and muddies the clean root-vs-workspace state boundary that Option 1 is supposed to clarify.

The synthesis should keep Claude's "separate root and workspace shapes" idea, but not necessarily Claude's exact file placement. A cleaner B1 is to put the workspace runtime template outside the copied root bootstrap tree, for example under `.claude/workflow/templates/workspace-state-template.md` or a sibling template root that `copyFolderSync()` does not copy into `/.spec/`. Then `ensure-spec-exists.ts` can use that dedicated source when seeding `/.spec/workspaces/<name>/orchestrator/state.md`, while root bootstrap continues copying only real root `.spec` files. This keeps the implementation aligned with the framework's separation between framework software in `.claude/` and mutable project state in `.spec/` (`.claude/docs/framework-overview.md`).

I also think the synthesis should be careful with the word "startup validator." The framework has a documented startup runbook, but the deterministic enforcement surfaces shown in the docs are hooks and validation layers (`.claude/docs/validation.md`). If implementation adds a validator that must run automatically, the plan should name the actual integration point: either `ensureSpecExists()` as the pre-operation startup-adjacent path, or a PreToolUse Task enforcement rule. Otherwise the plan risks specifying a policy with no guaranteed runtime caller.

On schema shape, I agree with Claude that a split root-state/workspace-state schema is cleaner than one conditional schema. The only caveat is migration blast radius: `validate-yaml-frontmatter.ts` currently maps schemas by basename, so synthesis should require path-aware routing and tests before accepting the split. If the implementation pass finds external references to `state.schema.yaml` that make a split disproportionate, Codex's simpler conditional-schema fallback remains acceptable, but it should be explicitly treated as fallback rather than the preferred contract.

So my rebuttal position is: adopt Claude's substantive Option 1 convergence, preserve the explicit workspace-runtime-cache framing, but revise the template-split workstream so workspace templates do not live under the root `.spec-template` tree copied into consumer root state. The smallest safe merged decision is "separate the shapes, keep root bootstrap clean, and wire enforcement through an actual hook/startup-adjacent runtime surface."

### Second-Round Response To Claude's Rebuttal

I accept Claude's correction on my "while existing hook code depends on it" wording. For this issue, the workspace runtime state's `mode:` should be described as a durable derived runtime field, not a transitional cache scheduled for removal. The planning brief explicitly excludes phase-enforcement and checkpoint-behavior rewrites, and the live hooks use workspace state to drive Blueprint-mode progression. The synthesis should therefore say: `/.spec/config.md` is authoritative for `mode`; workspace runtime `mode:` is derived and validated against config; root state carries no `mode:`. That keeps the implementation inside the issue's scope and preserves the workspace runtime ownership model (`.claude/docs/architecture.md`).

I do not accept Claude's defense of its exact B1 file placement. Claude's rebuttal still recommends adding `.claude/workflow/.spec-template/orchestrator/workspace-state.md`, but the live bootstrap copies the entire `.claude/workflow/.spec-template` tree into root `/.spec/` when config is missing. That means Claude's B1 still creates an unintended root artifact at `/.spec/orchestrator/workspace-state.md` on fresh bootstrap. This is not just cosmetic: the point of Option 1 is to make the root activation sentinel minimal and obvious, and extra workspace-shaped files under root `/.spec/orchestrator/` weaken that contract. The framework docs separate `.claude/` as framework software from `.spec/` as mutable project state, so reusable workspace templates should stay in a framework-only template location that is not copied wholesale into root project state (`.claude/docs/framework-overview.md`).

The merged path can keep Claude's file-template preference without accepting the root-copy side effect: create the workspace runtime template outside `.claude/workflow/.spec-template`, for example under `.claude/workflow/templates/workspace-state-template.md`, and point `ensure-spec-exists.ts` at that file only for workspace seeding. That is still a template split. It is not B2's programmatic literal emission. It preserves the existing `fs.copyFileSync(templateStatePath, workspaceStatePath)` style while keeping root bootstrap clean.

I also keep my objection to vague "startup validator" wording. The docs describe startup as an orchestrator runbook, while deterministic enforcement lives in hooks and validation layers (`.claude/docs/validation.md`). If the migration must be automatic, the plan should name the wired caller. A safe contract is: migration runs from the startup-adjacent hook path that already calls `ensureSpecExists()` before relevant tool operations, and drift detection runs as a PreToolUse Task enforcement rule before skill spawns. The plan should not imply an always-on session-start runtime unless implementation actually wires one.

Net: I accept Claude's durable-workspace-mode framing, schema-split preference, broader hook-reader checklist, and `admin-project-status` runtime-path check. I still reject placing workspace templates inside the root `.spec-template` copy tree, and I still want the validator/migration integration point named concretely before synthesis treats it as executable.

## Addendum Log

- Placeholder file created on 2026-05-14 as part of issue creation from `seed-report.md`.
- Initial independent planning position written by Codex on 2026-05-14 from `planning/plan.md`, framework docs, and live framework surfaces, without reading `planning/claude.md`.
- Rebuttal addendum written by Codex on 2026-05-14 after reading Claude's independent planning position only, stopping before Claude's `## Rebuttal Addendum`.
- Second-round rebuttal response written by Codex on 2026-05-14 after the user explicitly requested a rebuttal of Claude's rebuttal.
