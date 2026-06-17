# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `03-machinery-build`
Issue root: `issues/open/strategy-7r-audit/03-machinery-build/08s-workspace-and-blueprint/`

## User Intent Snapshot

Create the `strategy` workspace and author the `7r-audit` blueprint that runs the R0→R7 journey and produces the 7R audit deliverable.

- **Requested change:** Add `.claude/workspaces/strategy/` (manifest + blueprints) and author `blueprints/7r-audit.md` — an elegant, framework-faithful blueprint whose phases re-express the R0→R7 journey canon (03p) with checkpoints, QA/verify phases, Phase Contracts, and a skill-gap analysis that decides the skills the next leaf (09s) builds.
- **Outcome sought:** A valid workspace that `framework:verify` accepts and that the orchestrator can activate and walk; the blueprint declares the 7R-audit deliverable and its shared-promotion.
- **Why this matters now:** The operator chose "full machinery": the strategy layer needs a runnable blueprint, not just knowledge. This leaf is the spine the skills (09s) and the reference audit (10s) build against.
- **Constraints and exclusions:** Author the workspace + blueprint shell only; the skills themselves are 09s. No skill internals here beyond the skill-gap analysis. Do not re-extract methodology.
- **Decision trigger:** Complete when the workspace + blueprint pass `framework:verify` and the blueprint's skill-gap analysis names the skills 09s will build.

## Observed Symptom

There is no `strategy` workspace and no 7R blueprint. The R0→R7 journey exists (after 03p) only as canon knowledge; nothing runs it. The framework discovers workspaces purely by filesystem (`manifest.yaml` + `blueprints/<one>.md`), so the home must be authored.

## Expected Behavior

`.claude/workspaces/strategy/` exists with a valid `manifest.yaml` and a `7r-audit.md` blueprint whose phases mirror the journey canon, with checkpoints at the canonical positions, `test-verify`/`test-audit` QA phases after lossy stages, a complete `## Phase Contracts` section (Blocking/Advisory/No-Blocking), a `## User Checkpoints` enumeration, and a `## Skill Gap Analysis` naming the skills to build. The blueprint declares the deliverable path and shared promotion.

## Scope Of The Leaf

Workspace shell + blueprint authoring (sequential; runs after the 02-knowledge-integration barrier). Skills are 09s.

Named-surface inventory:
- `.claude/workspaces/strategy/manifest.yaml` — `name: strategy`, `scope: named`, `default_artifact_root: strategy/`, `default_planning_root: .spec/workspaces/strategy/`, optional `description`.
- `.claude/workspaces/strategy/blueprints/7r-audit.md` — the blueprint:
  - frontmatter: `name: 7r-audit`, `version`, `type: blueprint`, `workspace_package: strategy`, `workspace_scope: named`, `artifact_root: strategy/`, `planning_root: .spec/workspaces/strategy/`, `phases: [...]` (R0→R7 + report + QA + review).
  - body: `## Workflow`, `## Phase Intent`, `## Handoffs`, `## Constraints`, `## Phase Contracts` (Blocking with `PCC-7RA-NNN` codes + empty Advisory + empty No-Blocking), `## User Checkpoints`, `## Skill Gap Analysis`.
- The phase list re-expresses the journey canon's R0–R7 (8 stages) — the structure of the 7-part deliverable the operator confirmed — plus a report-build/synthesis fan-in and explicit QA/verify + review checkpoint phases.
- `.gitignore` exception planning for the shared-deliverable path (handed to 10s, but designed here).

## Non-Goals

- Authoring the skills/subroutines (09s) — only the skill-gap analysis names them.
- Authoring the reference audit deliverable (10s).
- Re-extracting journey canon (03p owns it; this leaf re-expresses it as a blueprint).
- Building hooks beyond what the blueprint's Phase Contracts reference (the framework's existing `validate-handoff-schema` hook is reused, not rebuilt).

## Deliverables

- `.claude/workspaces/strategy/manifest.yaml` (valid 4-field manifest).
- `.claude/workspaces/strategy/blueprints/7r-audit.md` (valid blueprint: ≥2 phases, ≥1 checkpoint, complete Phase Contracts).
- A `## Skill Gap Analysis` table naming each phase's skill, its status (exists/build), and required inputs — the contract 09s implements.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (full series context).
- 03p journey-canon output (the 17-phase order, customer questions, scopes, five checkpoints, dependency order incl. report-build fan-in, operating laws) — the blueprint's structural source.
- Framework blueprint grounding: `.claude/workspaces/seo/blueprints/technical-seo-audit.md` + `backlink-portfolio-audit.md` (closest analogs), `.claude/schemas/blueprint.schema.yaml`, `.claude/workflow/phase-decomposition-rules.md`, `.claude/workflow/orchestrator/{blueprint-call,interaction-checkpoints,verification}.md`.
- Workspace grounding: all `.claude/workspaces/*/manifest.yaml`; `.claude/skills/admin-activate-workspace/`, `admin-select-blueprint/`.

## Findings

- A workspace is registered by mere existence of `manifest.yaml` + a non-`_` blueprint; there is no central registry to update (`contracts-verify.ts` discovers `.claude/workspaces/*/blueprints/*.md`).
- Manifest required fields: `name`, `scope`, `default_planning_root` (`default_artifact_root` may be null/absent). Named-workspace pattern: `default_artifact_root: <name>/`, `default_planning_root: .spec/workspaces/<name>/`.
- Blueprint required frontmatter: `name`, `version`, `type: blueprint`, `phases` (≥2; ≥1 checkpoint). Body must carry `## Phase Contracts` with three tables (Blocking + always-present empty Advisory + No-Blocking). Each blocking row needs a unique `PCC-<ABBR>-NNN` code + an `enforced_by` + `evidence` path.
- Checkpoint = `checkpoint: true` per phase; enforced by PostTool `checkpoint_gate` cleared only on operator approval. `test-verify`/`test-audit` phases are always `checkpoint: false` and sit after lossy stages, before the next checkpoint.
- Decomposition rules (SPLIT-01..03 / NO-SPLIT-01..02) govern whether each R-stage is one phase or split into prep/execute/verify.
- Deliverable promotion is automatic via `ownership: shared` in a subroutine's `outputs_written` (or `output_scope: shared` in SKILL.md) → `.spec/shared/deliverables/<category>/<name>/`; the framework repo's `.gitignore` ignores `.spec/shared/deliverables/` (only `deploy-accounts.yaml` is tracked), so a `!` exception is needed to commit the deliverable (designed here, applied in 10s).
- **Skill-prefix reality (deferred decision, resolved here):** there is no `intel`/`strategy` prefix. The skill-gap analysis decides the family per `_principles/principles-meta.md` scope-fit gates; candidates are `test-audit-*` (the deliverable is a "7R audit", matching the seo audit blueprints) and `arch-*`/`write-*` for phases that produce independently-requestable planning/copy artifacts. The operator's preference is fewer skills + richer subroutines.

## Recommended Direction

Author the workspace shell, then design the blueprint by re-expressing the journey canon as a phase list with: R0 intel preflight/gather (autonomous after brief), the operator checkpoint at the resonance substrate, R1–R7 producing phases with scope variants, `test-verify`/`test-audit` QA phases after lossy stages, a report-build synthesis fan-in, and a final review checkpoint before shared promotion. Keep the phase count elegant (apply NO-SPLIT for linear single-deliverable stages). Write a complete `## Phase Contracts` + `## User Checkpoints` + `## Skill Gap Analysis`. Keep the skill family decision inside the gap analysis, biased to fewer `test-audit-*`/`arch-*` skills with rich subroutines.

## Decision Framing

- **Phase granularity:** how many phases (one per R, or grouped R0-gather / R1–R7 / report / QA / review)? Recommended: group elegantly using the decomposition rules — R0 as preflight+gather (SPLIT-03), R1–R7 as scope-bearing producing phases, report-build as synthesis fan-in, plus verify + final review checkpoint. Resolve exact count during this leaf's grounding against 03p.
- **Skill family (the deferred decision):** resolved in the `## Skill Gap Analysis`. Recommended: a primary `test-audit-7r` (or `arch-create-7r-audit`) running R0→R7→report as rich subroutines; reuse existing `arch-create-ia`, `write-content`, `test-audit-technical-seo`, `test-audit-backlink-portfolio` where they fit; add a second skill only if a phase produces an independently-requestable artifact.
- **Deliverable category/name:** recommended `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/` → promoted to `.spec/shared/deliverables/audit/7r-audit/<client-slug>/`. Resolve at this leaf; applied in 10s.
- Inherited operator-locked decisions: full machinery; deliverable is R0–R7 (8 stages); promote to shared.

## Detailed Checklist

### Workstream A — Workspace shell
- [ ] Create `.claude/workspaces/strategy/manifest.yaml` (name/scope/default_artifact_root/default_planning_root [+description]).
- [ ] Create `.claude/workspaces/strategy/blueprints/`.

### Workstream B — Blueprint frontmatter + phases
- [ ] Author `7r-audit.md` frontmatter (name/version/type/workspace_package/workspace_scope/artifact_root/planning_root/phases).
- [ ] Define the phase list re-expressing the journey canon (R0 preflight+gather → R1–R7 producers → report synthesis → QA verify → review), with scope variants.
- [ ] Place checkpoints at the canonical positions (resonance substrate = first operator checkpoint; plus final review). At least one checkpoint; minimum 2 phases.
- [ ] Insert `test-verify`/`test-audit` QA phases after lossy stages (per phase-decomposition rules), all `checkpoint: false`.

### Workstream C — Blueprint body + contracts
- [ ] `## Workflow` ASCII flow.
- [ ] `## Phase Intent` per phase (commands/subroutines/write targets incl. deliverable path).
- [ ] `## Handoffs` per transition.
- [ ] `## Constraints`.
- [ ] `## Phase Contracts`: Blocking rows (unique `PCC-7RA-NNN`, `enforced_by`, `evidence`) + always-present empty Advisory + No-Blocking tables.
- [ ] `## User Checkpoints` enumerating every `checkpoint: true` phase.
- [ ] `## Skill Gap Analysis` naming each phase's skill, status (exists/build), inputs, gap type — the 09s contract.

### Workstream D — Promotion + gitignore design
- [ ] Decide deliverable path + shared-promotion category/name.
- [ ] Design the `.gitignore` `!` exception for `.spec/shared/deliverables/audit/` (handed to 10s).

### Workstream E — Verification
- [ ] `bun run framework:verify` accepts the workspace + blueprint (Phase Contracts validate; discovery finds it).
- [ ] Manifest parses (name/scope/default_planning_root present).
- [ ] Blueprint has ≥2 phases and ≥1 checkpoint.

## Acceptance Criteria

- `.claude/workspaces/strategy/` exists with a valid manifest and a `7r-audit.md` blueprint that `framework:verify` accepts.
- The blueprint's phases re-express the journey canon (R0→R7 + report) with checkpoints at the canonical positions and QA/verify phases after lossy stages.
- `## Phase Contracts` (Blocking + empty Advisory + No-Blocking), `## User Checkpoints`, and `## Skill Gap Analysis` are complete; the gap analysis names every skill 09s must build/reuse.
- The deliverable path + shared-promotion + gitignore exception are designed.

## Constraints And Exclusions

- Author the workspace + blueprint shell only; skills are 09s (named, not built, here).
- Reuse the framework's existing handoff-schema hook; do not build new hooks.
- Do not re-extract methodology; re-express the 03p journey canon as a blueprint.
- Follow the framework blueprint/manifest conventions exactly (no invented sections).

## Done Means

The `strategy` workspace and `7r-audit` blueprint exist, pass `framework:verify`, and carry a skill-gap analysis that fully specifies the skills 09s will build.

## Grounding Anchors

- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` and `backlink-portfolio-audit.md` (closest blueprint analogs)
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/workflow/phase-decomposition-rules.md`
- `.claude/workflow/orchestrator/blueprint-call.md`, `interaction-checkpoints.md`, `verification.md`
- `.claude/workspaces/seo/manifest.yaml` (manifest convention)
- `.claude/skills/admin-activate-workspace/`, `.claude/skills/admin-select-blueprint/`
- `.claude/hooks/infrastructure/blueprint-resolution.ts`, `shared-promotion.ts`, `.gitignore` (promotion + tracking reality)
- 03p journey-canon output (`_shared/libraries/`) — the blueprint's structural source
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Skill prefix gap:** no `strategy`/`intel` prefix exists; the gap analysis must map skills to allowed prefixes (`test`/`arch`/`write`). Resolved: decided in the `## Skill Gap Analysis`, biased to `test-audit-*` + reuse.
- **Shared-deliverable tracking:** `.spec/shared/deliverables/` is gitignored in the framework repo; committing the deliverable needs a `!` exception. Resolved: designed here, applied in 10s.
- **Workspace registration:** no registry — filesystem discovery only. Resolved: manifest + one blueprint suffice.
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill chose "full machinery" + "decide skill family in 08s/09s". This leaf authors the workspace + blueprint and resolves the skill-family decision inside the gap analysis.
