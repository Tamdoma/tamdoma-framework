# Planning Brief — framework-update-reconciliation

## User Intent Snapshot

**Requested change:** Make "pull upstream framework changes" a single, reliable, token-efficient operation that leaves the project's runtime state consistent with the framework it now runs on — not just a code sync that silently leaves orchestrator state pointing at an obsolete blueprint contract.

**Outcome sought:** A contract-bearing upstream merge (blueprint/skill/schema/orchestrator change) can never complete the update flow while leaving runtime state quietly diverged from the merged contract. Either every active workspace's runtime state is reconciled to the new contract, or the flow hard-blocks with an explicit reconcile instruction.

**Why this matters now:** A real merge changed a blueprint's phase structure (a manual deploy step became a multi-phase automated lane; downstream phases renumbered) while a workspace was mid-blueprint. The reconciliation owner never ran (no update log existed anywhere), so a later reader trusted stale workspace runtime state and reported an obsolete "next step." This is a shared framework capability, so the failure reproduces for any project that merges a contract-changing revision mid-blueprint.

**Constraints and exclusions:** Do **not** fuse the deterministic merge step and the reasoning-heavy reconciliation step into one skill. Compose the existing units behind one gated entrypoint, keeping them separable and independently runnable. Exclude the one-off repair of the specific project's stale state that exposed this.

**Decision trigger:** Planning is approved when the direction for the gated entrypoint, the reconciliation re-targeting (which state surface), the merge-range hand-off, and the deterministic-vs-reasoning split are agreed, and the open forks below are resolved or escalated.

## How The System Actually Works (Grounded)

The framework update path today is three separable, manually-invoked admin skills with no orchestration binding them:

- `admin-pre-update-check` — reports uncommitted `.claude/` edits before a pull. Advisory only.
- `admin-fetchmerge` — deterministic VCS step: ensures the `tamdomasource` remote, `git fetch`, `git merge tamdomasource/main --allow-unrelated-histories -X theirs`, resolves conflicts to upstream, reports changed files, and **ends at "Remind user to `git push origin main` when ready."** No reconciliation trigger, no hand-off, no "next step: reconcile" surface. (`.claude/skills/admin-fetchmerge/SKILL.md`)
- `admin-schema-sync` — version-aware schema update applier (patch auto / minor diff / major migration guide). Thin. (`.claude/skills/admin-schema-sync/SKILL.md`)
- `admin-apply-framework-update` — the reconciliation owner. Reads a handoff JSON, diffs a git commit range, builds skill-rename and phase-rename maps, and rewrites orchestrator `state.md` so completed-phase skill references, remaining phases, and phantom phases align with the merged blueprint — without touching deliverables or changing the current phase index. (`.claude/skills/admin-apply-framework-update/SKILL.md`)

Three independent contract gaps combine into the systemic failure:

1. **No binding / no gate.** `admin-fetchmerge`'s contract terminates at "code merged." It neither triggers nor hard-gates reconciliation, and does not even surface reconciliation as a required next step.
2. **Skippable manual owner.** `admin-apply-framework-update` is a separate, reasoning-heavy, manually-invoked skill with nothing orchestrating it onto the merge that necessitates it. It is easy to skip and was skipped.
3. **Wrong state target + fragile change-set bound.** Its declared input contract is `state_path: /.spec/orchestrator/state.md` (the root state) with an optional `commit_range` defaulting to `HEAD~10..HEAD` (a guessed look-back window, not the real merge range).

## Findings (Live-Surface Grounding)

- **Gap 1 confirmed.** `admin-fetchmerge` step 3 "Summary" ends at "Remind user to `git push origin main` when ready." There is no reconciliation hand-off. (`.claude/skills/admin-fetchmerge/SKILL.md`)
- **Gap 3a confirmed and sharpened — wrong state surface.** `admin-apply-framework-update` declares `state_path` = `/.spec/orchestrator/state.md` and its algorithm (Steps 3–5) reads `blueprint`, `phase`, `current_phase_index`, completed phases, and active reset/revision blocks from that file. But the live orchestrator contract says the root file is only an activation sentinel: *"`/.spec/orchestrator/state.md` is the root activation sentinel. It records root-scoped activation fields such as `workspace:` and must not carry `mode:`"* and *"`/.spec/workspaces/<name>/orchestrator/state.md` is workspace runtime state… determines the active phase and the next valid skill."* (`.claude/workflow/orchestrator/state-and-modes.md`, lines 5, 12, 14). So the reconciliation skill targets a file that, per the current contract, no longer holds the phase/blueprint runtime it tries to reconcile. The defect is stronger than the seed's "root-only scope" framing: it is a **wrong-target** error, not merely an under-coverage error. The live runtime source the orchestrator and readers consult is per-workspace `state.md`, and there can be multiple active workspaces.
- **Gap 3b confirmed — guessed change set.** `commit_range` defaults to `HEAD~10..HEAD` and is used for the diff in Step 1 and the blueprint-old-ref diff in Step 4. The merge step knows the exact merge range but does not pass it. (`.claude/skills/admin-apply-framework-update/SKILL.md` Input Validation + Steps 1, 4)
- **Doc gap confirmed.** `.claude/docs/commands.md` Command Overview lists `admin-pre-update-check`, `admin-schema-sync`, and `admin-fetchmerge`, and the "Update Commands" section documents only `/admin-fetchmerge` (ending at "Prefers the canonical upstream framework version on conflicts"). `admin-apply-framework-update` appears nowhere in `commands.md`; it is only in `.claude/docs/reference-index.md` (with Related Docs `---`). The user-facing update surface omits reconciliation entirely. (`.claude/docs/commands.md`, `.claude/docs/reference-index.md` line 12)
- **Deterministic-vs-reasoning split is plausible.** `admin-apply-framework-update`'s Steps 2/4/5 already define mechanical maps (skill renames, phase re-indexing via `current_phase_index` anchoring, phantom-phase detection) with explicit `MANUAL ATTENTION` escape hatches for ambiguous renames and invariant violations. Those mechanical parts are script-shaped; the reasoning model is genuinely needed only for the ambiguous cases the skill already isolates. The framework convention is TS connectors under skill `scripts/` run by Bun with no build step (CLAUDE.md; e.g. the many `scripts/run-*.ts` connectors in `reference-index.md`), so a deterministic reconciliation core has an existing home pattern.
- **Compose vs merge — host-codebase fit.** Each update unit is its own `admin-*` SKILL.md with `disable-model-invocation: true` + `user-invocable: true`; the framework already routes user-facing admin work through individual command skills (`.claude/docs/commands.md`). Fusing the deterministic merge with the reasoning reconciliation would erase the clean "code merged" checkpoint and pay reasoning cost on every merge including no-ops. Composition behind one gated entrypoint matches the existing one-skill-per-command convention.

## Scope

In scope (systemic):
- The end-to-end update flow as a contract: pre-update guard → fetch/merge → (conditional) schema sync → state reconciliation → consolidated report.
- The binding (or absence of binding) between the merge step and the reconciliation step.
- The reconciliation owner's state-target scope: re-target from root sentinel to the active workspace runtime state(s) that actually govern execution.
- How the reconciliation owner bounds the change set it analyzes (guessed `HEAD~10..HEAD` vs the real merge range).
- The documentation contract for the update flow in `commands.md`, which omits reconciliation from the user-facing update surface.

Out of scope (local, excluded):
- Repairing the one project's stale workspace state that exposed this (one-off operational fix).
- The specific blueprint's deploy-lane content or any project's deployment work.

## Non-Goals

- Do not physically merge `admin-fetchmerge` and `admin-apply-framework-update` into one skill.
- Do not change phase or `current_phase_index` during reconciliation (that remains the orchestrator's job; reconciliation edits runtime state references/remaining-phase tables only).
- Do not modify completed deliverables during reconciliation.
- Do not regress the existing `MANUAL ATTENTION` escape hatches for ambiguous renames or post-reconcile invariant violations.

## Deliverables

- One user-facing gated entrypoint that orchestrates the existing units in order and is surfaced in `commands.md`.
- A deterministic post-merge delta scan that classifies whether the merge's changed paths contain structural deltas (skills, blueprints, schemas, orchestrator contract).
- A hard-gate behavior: structural delta → reconciliation runs or the flow hard-blocks with an explicit instruction; never silently skipped.
- A merge-range hand-off so reconciliation consumes the actual merge change set instead of `HEAD~10..HEAD`.
- Reconciliation re-targeted to iterate every active workspace orchestrator `state.md` (the governing runtime surface), not the root sentinel.
- A deterministic reconciliation core (rename mapping, phase re-indexing, phantom detection) with the reasoning model reserved for the already-isolated ambiguous cases.
- A consolidated update report.
- Updated `commands.md` "Update Commands" surface listing reconciliation as a required step.

## Inputs Reviewed

- Seed report: `issues/open/framework-update-reconciliation.md` (imported pre-planning source).
- `.claude/skills/admin-fetchmerge/SKILL.md`
- `.claude/skills/admin-apply-framework-update/SKILL.md`
- `.claude/skills/admin-pre-update-check/SKILL.md`
- `.claude/skills/admin-schema-sync/SKILL.md`
- `.claude/docs/commands.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/workflow/orchestrator/state-and-modes.md`
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml`

## Decision Framing (Open Forks)

1. **Where does the gated entrypoint live?** Options: a new `admin-*` orchestrator skill (e.g. `admin-update`/`admin-framework-update`) that composes the existing units; or extend `admin-fetchmerge` with a post-merge gate that hands off to reconciliation. Known constraint: must not fuse the deterministic and reasoning units; must keep each unit independently invocable.
2. **What is the authoritative reconciliation state target?** Grounding shows the root `state.md` is only an activation sentinel and per-workspace `state.md` governs runtime. Fork: re-point reconciliation solely at per-workspace states and iterate all active workspaces, or reconcile root sentinel fields (e.g. `workspace:`) *and* iterate workspace runtime states. This needs an explicit answer because it changes the reconciliation skill's input contract and acceptance test.
3. **How is "active workspace" enumerated?** Iterate all `/.spec/workspaces/*/orchestrator/state.md`, or only those with `workflow_state` indicating an in-flight blueprint? Affects the acceptance test ("verified on a project with at least one non-root workspace mid-blueprint").
4. **Delta-scan ownership.** Deterministic script in the entrypoint vs inside the reconciliation skill's existing Step 1. The "skip reconciliation on no structural delta" efficiency win is independent of the compose-vs-merge decision and should sit at the gate.

## Detailed Checklist

### Workstream A — Gated entrypoint + binding
- [ ] Decide entrypoint home (Fork 1) following the one-skill-per-command `admin-*` convention.
- [ ] Entrypoint orchestrates: pre-update guard → fetch/merge (deterministic, no model) → deterministic delta scan → conditional schema sync + reconciliation → one consolidated report.
- [ ] Units remain separable and independently invocable (`disable-model-invocation: true`, `user-invocable: true` per existing admin skills).
- [ ] Capture the exact merge range from the fetch/merge step for hand-off.

### Workstream B — Deterministic front-gate
- [ ] After merge, scan the merge's changed paths for structural deltas (skills, blueprints, schemas, orchestrator contract).
- [ ] No structural delta → skip reconciliation entirely; zero reasoning-model invocation; report "no-op."
- [ ] Structural delta present → reconciliation must run or hard-block with an explicit reconcile instruction; never silently skipped.

### Workstream C — Reconciliation re-target + change-set hand-off
- [ ] Re-target reconciliation off the root sentinel onto the governing workspace runtime `state.md` (Fork 2), iterating every active workspace (Fork 3).
- [ ] Reconciliation consumes the real merge range, not `HEAD~10..HEAD`.
- [ ] Preserve "never change phase/`current_phase_index`," "never modify deliverables," and the `MANUAL ATTENTION` escape hatches.
- [ ] Update `admin-apply-framework-update` Input Validation block and Steps 3–6 to the new state target and range source.

### Workstream D — Deterministic reconciliation core
- [ ] Move skill-rename mapping, phase re-indexing, and phantom-phase detection into deterministic script-owned logic (TS connector under the skill's `scripts/`, Bun-run, per framework convention).
- [ ] Reserve the reasoning model for the already-isolated ambiguous-rename / invariant-violation cases.

### Workstream E — Documentation contract
- [ ] Update `.claude/docs/commands.md` "Update Commands" to present reconciliation as a required step of the update flow.
- [ ] Cross-check `reference-index.md` Related Docs for `admin-apply-framework-update` (currently `---`).

### Verification / regression
- [ ] No-op merge completes without invoking the reasoning model for reconciliation.
- [ ] Contract-bearing merge cannot complete without reconciling all active workspace states or hard-blocking with an explicit instruction.
- [ ] Reconciliation verified on a project with at least one non-root workspace mid-blueprint.
- [ ] `bun run hooks:typecheck` / relevant skill self-tests pass for any new TS.
- [ ] Existing `MANUAL ATTENTION` paths still fire on ambiguous renames and invariant violations.

## Acceptance Criteria

- A single update entrypoint runs guard → merge → delta scan → (conditional) schema sync + reconciliation → one report, with steps remaining separable and independently invocable.
- A contract-bearing merge cannot complete the update flow without either reconciling all active workspace states or hard-blocking with an explicit reconcile instruction.
- A no-op merge (no structural delta) completes without invoking the reasoning model for reconciliation.
- Reconciliation consumes the actual merge change set, not a guessed commit range.
- Reconciliation targets the governing workspace runtime state(s), verified on a project with at least one non-root workspace mid-blueprint.
- Mechanical reconciliation (renames, re-indexing, phantom detection) is deterministic; the reasoning model is engaged only for ambiguous cases.
- The update-flow documentation in `commands.md` lists reconciliation as a required step.

## Constraints And Exclusions

- Do not fuse the deterministic merge step and the reasoning-heavy reconciliation step into a single skill; preserve the unit boundary and compose at the entrypoint.
- Reconciliation edits runtime state only; it does not change the current phase or phase index.
- Do not regress the existing manual-attention escape hatches for ambiguous renames or invalid post-reconcile invariants.
- Exclude the one-off repair of the project state that exposed this.

## Done Means

Pulling upstream framework changes is one gated operation: code merges deterministically, a delta scan decides whether reconciliation is needed, and when it is, every active workspace's runtime state is realigned to the merged contract (or the flow hard-blocks) — with reconciliation consuming the real merge range, mechanical work done by script, and the update surface documenting reconciliation as required.

## Grounding Anchors

- .claude/skills/admin-fetchmerge/SKILL.md
- .claude/skills/admin-apply-framework-update/SKILL.md
- .claude/skills/admin-pre-update-check/SKILL.md
- .claude/skills/admin-schema-sync/SKILL.md
- .claude/docs/commands.md
- .claude/docs/reference-index.md
- .claude/docs/framework-overview.md
- .claude/workflow/orchestrator/state-and-modes.md
- issues/.scripts/lifecycle.ts
- issues/config.yaml

## Doc/Code Tensions

- **commands.md omits the reconciliation owner (confirmed, diverged).** `.claude/docs/commands.md` documents the update flow as `admin-pre-update-check` + `admin-schema-sync` + `admin-fetchmerge` only; `admin-apply-framework-update` is absent from both the Command Overview table and the "Update Commands" section. It appears only in `.claude/docs/reference-index.md` (line 12, Related Docs `---`). The documented update flow therefore terminates at code merge with no reconciliation step, matching `admin-fetchmerge`'s implemented behavior (no hand-off). This is a primary fix surface.
- **Reconciliation input contract targets the wrong state surface (confirmed, diverged — sharpened beyond the seed).** `admin-apply-framework-update` declares `state_path: /.spec/orchestrator/state.md` (root) and reads phase/blueprint/`current_phase_index`/completed-phases from it (Steps 3–5). But `.claude/workflow/orchestrator/state-and-modes.md` (lines 5, 12, 14) states the root file is only an activation sentinel carrying root-scoped fields like `workspace:`, while `/.spec/workspaces/<name>/orchestrator/state.md` is the workspace runtime state that "determines the active phase and the next valid skill." The skill is pointed at a file that no longer carries the runtime it reconciles. The seed framed this as "root-only scope, should also iterate workspace states"; grounding sharpens it to a **wrong-target** defect: per-workspace runtime state is the authoritative surface, and there can be more than one active workspace. Resolution recorded: planning treats per-workspace `state.md` as the governing reconciliation target (Fork 2 confirms whether root sentinel fields also need a pass).
- **Guessed change set vs real merge range (confirmed, diverged).** `admin-apply-framework-update` defaults `commit_range` to `HEAD~10..HEAD` and uses it for the `.claude/` diff (Step 1) and the old-blueprint `git show` diff (Step 4). The merge step (`admin-fetchmerge`) knows the exact merge range but never passes it. The hand-off the seed calls for is only possible if the units stay composed rather than fused.

## Addendum Log

- 2026-06-19 — Issue imported from portable seed `issues/open/framework-update-reconciliation.md` via consult-issue (single-issue path; no series breakdown present). All seed grounding anchors re-resolved against live surfaces; Doc/Code Tension on the reconciliation state target sharpened from "root-only scope" to "wrong-target" per `state-and-modes.md`. No planning-grill signal in the invocation; proceeded to initial independent Claude position.
