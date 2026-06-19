# Planning Brief — framework-update-reconciliation

## User Intent Snapshot

**Requested change:** Make "pull upstream framework changes" a single, reliable, token-efficient operation that leaves the project's runtime state consistent with the framework it now runs on — not just a code sync that silently leaves orchestrator state pointing at an obsolete blueprint contract.

**Outcome sought:** A contract-bearing upstream merge (blueprint/skill/schema/orchestrator change) can never complete the update flow while leaving runtime state quietly diverged from the merged contract. Either the governing workspace runtime states are reconciled to the new contract, or the flow hard-blocks with an explicit reconcile instruction.

**Why this matters now:** A real merge changed a blueprint's phase structure (a manual deploy step became a multi-phase automated lane; downstream phases renumbered) while a workspace was mid-blueprint. The reconciliation owner never ran (no update log existed anywhere), so a later reader trusted stale workspace runtime state and reported an obsolete "next step." This is a shared framework capability, so the failure reproduces for any project that merges a contract-changing revision mid-blueprint.

**Constraints and exclusions:** Do **not** fuse the deterministic merge step and the reasoning-heavy reconciliation step into one skill. Compose the existing units behind one gated entrypoint, keeping them separable and independently runnable. Exclude the one-off repair of the specific project's stale state that exposed this.

**Decision trigger:** Planning is approved when the gated entrypoint, the reconciliation re-targeting, the merge-range hand-off, the workspace candidate rule, and the deterministic-vs-reasoning split are agreed. All four planning forks are resolved below; one operator-level naming choice remains open (see `## Decision`).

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
- **Gap 3a confirmed and sharpened — wrong state surface (schema-airtight).** `admin-apply-framework-update` declares `state_path` = `/.spec/orchestrator/state.md` and its algorithm (Steps 3–5) reads `blueprint`, `phase`, `current_phase_index`, completed phases, and active reset/revision blocks from that file. But `.claude/schemas/state-root.schema.yaml` defines the root sentinel's only fields as `_schema_version`, `_created_with`, `last_updated`, `workspace` (+ optional `blueprint_call`) — none of the phase/blueprint runtime the skill tries to read. The orchestrator contract agrees: the root file is an activation sentinel carrying `workspace:`, while `/.spec/workspaces/<name>/orchestrator/state.md` is the runtime state that "determines the active phase and the next valid skill." (`.claude/workflow/orchestrator/state-and-modes.md`, lines 5, 12, 14; `.claude/schemas/state-root.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`). This is a **wrong-target** defect, not mere under-coverage: the skill reads phase runtime from a file the schema proves does not carry it.
- **Gap 3b confirmed — guessed change set.** `commit_range` defaults to `HEAD~10..HEAD` and is used for the diff in Step 1 and the blueprint-old-ref diff in Step 4. The merge step knows the exact merge range but does not pass it. (`.claude/skills/admin-apply-framework-update/SKILL.md` Input Validation + Steps 1, 4)
- **`current_phase_index` is a real runtime field the schema does not validate (new, this synthesis).** `current_phase_index` is written into workspace runtime state (`.claude/workflow/templates/state-template.md` line 33, beside `phase`/`active_agent`/`workflow_state`) and consumed by ~20 runtime surfaces (e.g. `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/workflow/orchestrator/startup.md`). It does **not** appear in `state-workspace.schema.yaml`. So it is a load-bearing **workspace** field — which (a) further confirms the wrong-target defect (the skill reads it from root, where it cannot exist) and (b) is a secondary doc/code tension: the deterministic core may anchor phase re-indexing on it, but must not assume schema validation guards it.
- **Doc gap confirmed.** `.claude/docs/commands.md` documents only `admin-pre-update-check`, `admin-schema-sync`, and `admin-fetchmerge` for the update flow; `admin-apply-framework-update` appears nowhere in `commands.md` and only in `.claude/docs/reference-index.md` (line 12, Related Docs `---`). The user-facing update surface omits reconciliation entirely. (`.claude/docs/commands.md`, `.claude/docs/reference-index.md`)
- **Deterministic-vs-reasoning split is plausible.** `admin-apply-framework-update`'s Steps 2/4/5 already define mechanical maps (skill renames, phase re-indexing via `current_phase_index` anchoring, phantom-phase detection) with explicit `MANUAL ATTENTION` escape hatches for ambiguous renames and invariant violations. Those mechanical parts are script-shaped; the reasoning model is genuinely needed only for the ambiguous cases the skill already isolates. The framework convention is TS connectors under skill `scripts/` run by Bun with no build step (CLAUDE.md; the pervasive `scripts/run-*.ts` connector pattern in `reference-index.md`), so a deterministic reconciliation core has an existing home pattern.
- **Compose vs merge — host-codebase fit.** Each update unit is its own `admin-*` SKILL.md with `disable-model-invocation: true` + `user-invocable: true`; the framework already routes user-facing admin work through individual command skills. Fusing the deterministic merge with the reasoning reconciliation would erase the clean "code merged" checkpoint and pay reasoning cost on every merge including no-ops. Composition behind one gated entrypoint matches the existing one-skill-per-command convention. (`.claude/docs/commands.md`)

## Scope

In scope (systemic):
- The end-to-end update flow as a contract: pre-update guard → fetch/merge → deterministic delta scan → (conditional) schema sync → state reconciliation → consolidated report.
- The binding (or absence of binding) between the merge step and the reconciliation step.
- The reconciliation owner's state-target scope: re-target from root sentinel to the workspace runtime state(s) that actually govern execution.
- How the reconciliation owner bounds the change set it analyzes (guessed `HEAD~10..HEAD` vs the real merge range).
- The documentation contract for the update flow in `commands.md`.

Out of scope (local, excluded):
- Repairing the one project's stale workspace state that exposed this (one-off operational fix).
- The specific blueprint's deploy-lane content or any project's deployment work.
- A net-new activation-time freshness check in `workspace-activation.md` (recorded as a follow-up recommendation, not built here — see `## Decision`).

## Non-Goals

- Do not physically merge `admin-fetchmerge` and `admin-apply-framework-update` into one skill.
- Do not change `phase` or `current_phase_index` during reconciliation (that remains the orchestrator's job; reconciliation edits renamed contract references and remaining-phase tables only).
- Do not modify completed deliverables, resume continuity, or checkpoint state during reconciliation.
- Do not regress the existing `MANUAL ATTENTION` escape hatches for ambiguous renames or post-reconcile invariant violations.

## Deliverables

- One user-facing gated entrypoint that orchestrates the existing units in order and is surfaced in `commands.md`.
- A deterministic post-merge delta scan that classifies whether the merge's changed paths contain structural deltas (skills, blueprints, schemas, orchestrator contract).
- A hard-gate behavior: structural delta → reconciliation runs or the flow hard-blocks with an explicit instruction; never silently skipped.
- A merge-range hand-off so reconciliation consumes the actual merge change set instead of `HEAD~10..HEAD`.
- Reconciliation re-targeted to the governing workspace runtime `state.md`, applied under the three-tier candidate rule below.
- A deterministic reconciliation core (rename mapping, phase re-indexing, phantom detection) with the reasoning model reserved for the already-isolated ambiguous cases.
- A consolidated update report that includes any dormant-workspace staleness warnings.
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
- `.claude/workflow/orchestrator/workspace-activation.md`
- `.claude/workflow/orchestrator/startup.md`
- `.claude/schemas/state-root.schema.yaml`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/workflow/templates/state-template.md`
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml`

## Judge Synthesis (Both Positions + Both Rebuttals + Round 2)

Both consultants converged on the architecture; the debate was entirely about which workspace states reconciliation may touch, and it resolved through a genuine concession trail. The merged decisions:

- **Fork 1 — entrypoint home: new composing `admin-*` orchestrator, not an extension of `admin-fetchmerge`.** Unanimous. The framework's one-skill-per-command convention and the value of keeping `admin-fetchmerge` a clean, re-runnable, no-op-cheap VCS checkpoint both argue for a new entrypoint that calls the units in order. Absence-of-primitive reason: no existing admin skill chains update units, and admin skills do not call each other today.
- **Fork 2 — reconciliation state target: per-workspace runtime `state.md`; root sentinel needs no reconciliation.** Unanimous, and now schema-airtight: `state-root.schema.yaml` carries no phase/blueprint runtime, and its only project field (`workspace:`) is local project state, not an upstream-renamable contract.
- **Fork 3 — workspace candidate selection: a three-tier read/write/severity rule.** This is the merged product of Codex's candidate precision, Claude's underreach concern, and the field allowlist both sides arrived at:
  - **Tier 1 (read set):** enumerate **every** `/.spec/workspaces/*/orchestrator/state.md` and classify each file's references against the exact merge delta. The full glob is the read set — anything narrower cannot detect a dormant stale reference.
  - **Tier 2 (write set, field allowlist):** for any **non-`completed`** workspace carrying a **deterministic** stale framework-contract reference introduced by the merge, rewrite only the renamed contract references under an allowlist that **preserves `phase`, `current_phase_index`, deliverables, resume continuity, and checkpoint state.** The allowlist — not workspace-skipping — is what protects dormant history, because the only change is repairing an already-broken reference.
  - **Tier 3 (severity by in-flight markers):** stale references in a **live** workspace (the root-selected `workspace:` plus any workspace with startup-visible in-flight markers: pending handoffs, `active_agent`, `workflow_state` ∈ {`phase_active`, `phase_review`, `blocked`, `awaiting_operator_resume`}) **hard-block** the update until reconciled. Stale references in a **dormant-but-resumable** workspace are **auto-repaired when the rename is deterministic**, and otherwise **reported as `MANUAL ATTENTION`** in the consolidated report — never silently mutated.
  - *Why eager deterministic repair (Codex) over report-and-defer (Claude):* Claude's Round 2 reduced the live disagreement to eager-vs-lazy repair of the deferred dormant break and offered a non-mutating report plus an activation-time hook. That hook does **not** exist in `workspace-activation.md` today, so the lazy path adds a net-new mechanism in a second skill, while eager repair reuses the reconciliation owner already being retargeted in this issue. The field allowlist neutralizes Claude's overreach worry (a deterministic rename repair cannot worsen a dormant workspace), and fixing the break now better satisfies the issue's "done means." Claude's report is retained — but for the **ambiguous/non-deterministic** dormant case, where it becomes the `MANUAL ATTENTION` surface in Tier 3.
- **Fork 4 — delta-scan ownership: the deterministic front-gate at the entrypoint** owns changed-path classification and capture of the exact merge range, then feeds both to reconciliation. The "skip reconciliation on no structural delta" efficiency win lives at the gate, independent of compose-vs-merge.
- **Pipeline ordering:** schema-sync runs **before** reconciliation when schema files changed, so reconciliation operates on migrated state shapes. Unanimous.

The only item not resolvable on evidence is the entrypoint's user-facing command name; both consultants explicitly handed it to the operator (see `## Decision`).

## Decision

Architecture is locked: a new composing `admin-factory-update` orchestrator entrypoint runs pre-update-check → fetch/merge → deterministic delta scan (capturing the exact merge range) → conditional schema-sync → conditional reconciliation under the three-tier candidate rule → one consolidated report; each unit stays independently invocable; the reconciliation owner is re-targeted off the root sentinel onto workspace runtime `state.md` with mechanical work moved into a Bun-run TS core under its `scripts/`.

**Entrypoint command name — resolved by operator: `admin-factory-update`.** This name is frozen into the new SKILL.md, `commands.md`, and the reconciliation hand-off contract. No planning forks remain open; the brief is ready for approval to begin implementation planning.

## Detailed Checklist

### Workstream A — Gated entrypoint + binding
- [ ] Create the new `admin-factory-update` orchestrator skill following the one-skill-per-command convention (`disable-model-invocation: true`, `user-invocable: true`).
- [ ] Entrypoint orchestrates: pre-update guard → fetch/merge (deterministic, no model) → deterministic delta scan → conditional schema sync → conditional reconciliation → one consolidated report.
- [ ] Keep `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, and `admin-apply-framework-update` independently invocable.
- [ ] Capture the exact merge range from the fetch/merge step and hand it to reconciliation.

### Workstream B — Deterministic front-gate
- [ ] After merge, scan the merge's changed paths for structural deltas (paths under `.claude/skills/`, blueprint files, `.claude/schemas/`, `.claude/workflow/orchestrator*`).
- [ ] No structural delta → skip reconciliation entirely; zero reasoning-model invocation; report "no-op."
- [ ] Structural delta present → reconciliation runs or the flow hard-blocks with an explicit reconcile instruction; never silently skipped.
- [ ] Make the structural path set explicit and conservative, and log the classification in the report so a missed delta is visible.

### Workstream C — Reconciliation re-target + three-tier candidate rule + change-set hand-off
- [ ] Re-target reconciliation off the root sentinel onto workspace runtime `state.md`; rewrite `admin-apply-framework-update` Input Validation block and Steps 3–6 accordingly. Grep for existing callers/handoffs passing `state_path: /.spec/orchestrator/state.md` before changing.
- [ ] **Tier 1 — read set:** enumerate every `/.spec/workspaces/*/orchestrator/state.md`; classify each against the exact merge delta.
- [ ] **Tier 2 — write set:** auto-reconcile any non-`completed` workspace with a deterministic stale framework-contract reference, under a field allowlist preserving `phase`, `current_phase_index`, deliverables, resume continuity, and checkpoint state.
- [ ] **Tier 3 — severity:** hard-block on stale references in live workspaces (root-selected + startup-visible in-flight markers); auto-repair dormant-resumable workspaces when deterministic, else emit `MANUAL ATTENTION` to the report.
- [ ] Reconciliation consumes the real merge range, not `HEAD~10..HEAD`.
- [ ] Preserve "never change `phase`/`current_phase_index`," "never modify deliverables/resume/checkpoint," and the `MANUAL ATTENTION` escape hatches.
- [ ] Record a follow-up recommendation (out of scope here) for an activation-time freshness check in `workspace-activation.md` to repair dormant references at next activation.

### Workstream D — Deterministic reconciliation core
- [ ] Move skill-rename mapping, phase re-indexing, and phantom-phase detection into a deterministic TS connector under `admin-apply-framework-update/scripts/`, Bun-run, per framework convention.
- [ ] Reserve the reasoning model for the already-isolated ambiguous-rename / invariant-violation cases.
- [ ] Verify whether `current_phase_index` is schema-validated before the core anchors re-indexing on it; treat it as an unvalidated runtime field (see Findings) and do not assume schema guards it.

### Workstream E — Documentation contract
- [ ] Update `.claude/docs/commands.md` "Update Commands" to present reconciliation as a required step of the update flow and name the new `admin-factory-update` entrypoint.
- [ ] Fix `reference-index.md` Related Docs for `admin-apply-framework-update` (currently `---`).

### Verification / regression
- [ ] No-op merge completes without invoking the reasoning model for reconciliation.
- [ ] Contract-bearing merge cannot complete without reconciling the live-workspace candidate set or hard-blocking with an explicit instruction.
- [ ] **Underreach test:** a dormant-but-resumable workspace with a deterministic stale reference is auto-repaired (or reported when ambiguous), not skipped.
- [ ] **Overreach test:** a `completed`/archived workspace and the runtime-position fields of any workspace are left untouched.
- [ ] Reconciliation verified on a project with at least one non-root workspace mid-blueprint.
- [ ] `bun run hooks:typecheck` / relevant skill self-tests pass for any new TS.
- [ ] Existing `MANUAL ATTENTION` paths still fire on ambiguous renames and invariant violations.

## Acceptance Criteria

- A single update entrypoint runs guard → merge → delta scan → (conditional) schema sync → (conditional) reconciliation → one report, with steps remaining separable and independently invocable.
- A contract-bearing merge cannot complete the update flow without either reconciling the live-workspace candidate set or hard-blocking with an explicit reconcile instruction.
- A no-op merge (no structural delta) completes without invoking the reasoning model for reconciliation.
- Reconciliation consumes the actual merge change set, not a guessed commit range.
- Reconciliation targets workspace runtime `state.md` under the three-tier rule: every workspace state is read and classified; deterministic stale references in non-`completed` workspaces are repaired under a field allowlist; live workspaces hard-block, dormant-resumable ambiguous cases are reported. Verified on a project with at least one non-root workspace mid-blueprint, and with both an underreach and an overreach case.
- Mechanical reconciliation (renames, re-indexing, phantom detection) is deterministic; the reasoning model is engaged only for ambiguous cases.
- The update-flow documentation in `commands.md` lists reconciliation as a required step.

## Constraints And Exclusions

- Do not fuse the deterministic merge step and the reasoning-heavy reconciliation step into a single skill; preserve the unit boundary and compose at the entrypoint.
- Reconciliation edits renamed contract references and remaining-phase tables only; it does not change `phase`, `current_phase_index`, deliverables, resume continuity, or checkpoint state.
- Do not regress the existing manual-attention escape hatches for ambiguous renames or invalid post-reconcile invariants.
- Exclude the one-off repair of the project state that exposed this, and the net-new activation-time freshness check (follow-up recommendation only).

## Done Means

Pulling upstream framework changes is one gated operation: code merges deterministically, a delta scan decides whether reconciliation is needed, and when it is, every workspace runtime `state.md` is read and classified against the real merge range — live workspaces are reconciled or the flow hard-blocks, dormant-resumable workspaces are deterministically repaired or flagged for manual attention, and runtime-position fields are never touched — with mechanical work done by script and the update surface documenting reconciliation as required.

## Grounding Anchors

- .claude/skills/admin-fetchmerge/SKILL.md
- .claude/skills/admin-apply-framework-update/SKILL.md
- .claude/skills/admin-pre-update-check/SKILL.md
- .claude/skills/admin-schema-sync/SKILL.md
- .claude/docs/commands.md
- .claude/docs/reference-index.md
- .claude/docs/framework-overview.md
- .claude/workflow/orchestrator/state-and-modes.md
- .claude/workflow/orchestrator/workspace-activation.md
- .claude/workflow/orchestrator/startup.md
- .claude/schemas/state-root.schema.yaml
- .claude/schemas/state-workspace.schema.yaml
- .claude/workflow/templates/state-template.md
- issues/.scripts/lifecycle.ts
- issues/config.yaml

## Doc/Code Tensions

- **commands.md omits the reconciliation owner (confirmed, diverged).** `.claude/docs/commands.md` documents the update flow as `admin-pre-update-check` + `admin-schema-sync` + `admin-fetchmerge` only; `admin-apply-framework-update` is absent from both the Command Overview table and the "Update Commands" section, appearing only in `.claude/docs/reference-index.md` (line 12, Related Docs `---`). The documented update flow terminates at code merge with no reconciliation step. Primary fix surface (Workstream E).
- **Reconciliation input contract targets the wrong state surface (confirmed, diverged — schema-airtight).** `admin-apply-framework-update` declares `state_path: /.spec/orchestrator/state.md` (root) and reads phase/blueprint/`current_phase_index`/completed-phases from it (Steps 3–5). `state-root.schema.yaml` defines only `_schema_version`, `_created_with`, `last_updated`, `workspace`, `blueprint_call` — none of that runtime — while `/.spec/workspaces/<name>/orchestrator/state.md` is the runtime surface (`state-and-modes.md` lines 5, 12, 14; `state-workspace.schema.yaml`). Resolution: per-workspace `state.md` is the governing reconciliation target; root sentinel needs no reconciliation.
- **`current_phase_index` is an unvalidated runtime field (confirmed, diverged — new this synthesis).** `current_phase_index` is written into workspace runtime state (`state-template.md` line 33) and consumed by ~20 runtime surfaces (`phase-actor.ts`, `hook-state.ts`, `validate-phase-sequence.ts`, `startup.md`, …) but is absent from `state-workspace.schema.yaml`. It is a genuine workspace runtime field (confirming the wrong-target defect — the skill reads it from root, where it cannot exist), and a secondary tension: the deterministic core may anchor re-indexing on it but must not assume schema validation guards it.
- **Guessed change set vs real merge range (confirmed, diverged).** `admin-apply-framework-update` defaults `commit_range` to `HEAD~10..HEAD` and uses it for the `.claude/` diff (Step 1) and the old-blueprint `git show` diff (Step 4). The merge step (`admin-fetchmerge`) knows the exact merge range but never passes it. The hand-off is only possible because the units stay composed rather than fused.

## Addendum Log

- 2026-06-19 — Issue imported from portable seed `issues/open/framework-update-reconciliation.md` via consult-issue (single-issue path; no series breakdown present). All seed grounding anchors re-resolved against live surfaces; Doc/Code Tension on the reconciliation state target sharpened from "root-only scope" to "wrong-target" per `state-and-modes.md`. No planning-grill signal in the invocation; proceeded to initial independent Claude position.
- 2026-06-19 — Planning synthesis written from both independent positions, both rebuttal addendums, and the operator-requested Round 2. Confirmed wrong-target against `state-root.schema.yaml` and resolved the `current_phase_index` question against `state-template.md`/`state-workspace.schema.yaml` (real runtime field, unvalidated by schema). Forks 1, 2, 4 resolved unanimously; Fork 3 resolved into the three-tier read/write/severity candidate rule (eager deterministic repair under a field allowlist, dormant-ambiguous → `MANUAL ATTENTION` report, activation-time hook deferred as follow-up). Operator resolved the entrypoint name to `admin-factory-update`; no planning forks remain open. State remains `P-synth` pending approval to begin implementation planning.
