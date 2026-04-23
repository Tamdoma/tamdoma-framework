# Planning Brief: Init Fix Project Init

## User Intent Snapshot

**Requested change:** Decide how `admin-project-init` should handle projects where the Tamdoma framework marker and the root `/.spec/` control-plane files disagree.

**Outcome sought:** `admin-project-init` must never report "Framework already configured" unless the framework marker and every required root `/.spec/` control-plane file are actually present.

**Why this matters now:** A consumer project reached a broken partial state: `CLAUDE.md` had the Tamdoma marker, `/.spec/` was missing, and init exited successfully without making the project usable.

**Constraints and exclusions:** Do not change the marker format, redefine the required `/.spec/` file set, add consumer-project-specific remediation, add a general health checker, or validate downstream workspace, blueprint, or `.spec` subtree content.

**Decision trigger:** Choose whether drifted init states should auto-repair to the terminal state or fail loudly with a diagnosis.

## Scope

This planning phase covers the framework-owned `admin-project-init` skill contract and the pre-state handling that decides whether the command initializes, repairs, reports already configured, or stops with an error.

In scope:

- `.claude/skills/admin-project-init/SKILL.md` Step 0 detection logic.
- The terminal-state definition for successful `admin-project-init`.
- Handling for fresh, terminal, marker-only drift, structure-only drift, and partially missing required-file states.
- The `CLAUDE.md`-absent precondition case.
- The current "Integration Mode" prose where it duplicates init behavior.
- Documentation inside the skill definition that prevents future single-artifact short-circuits.

## Non-Goals

- Do not change the required Direct mode root file set:
  - `/.spec/config.md`
  - `/.spec/orchestrator/state.md`
  - `/.spec/learnings/corrections.md`
- Do not redesign workspace activation, blueprint selection, or downstream skill behavior.
- Do not introduce schema migration for stale existing `/.spec/` files.
- Do not validate workspace files, blueprint files, downstream `.spec` directories, or app-local content.
- Do not create or reconstruct a missing project `CLAUDE.md`.
- Do not change `CLAUDE.md` marker syntax or versioning.

## Deliverables

- A synthesized planning decision for drift handling in `admin-project-init`.
- An implementation-ready checklist naming the target file, terminal signals, repair sources, reporting expectations, and preservation constraints.
- Acceptance criteria covering fresh, terminal, marker-only drift, structure-only drift, partial-structure drift, and missing-`CLAUDE.md` states.

## Inputs Reviewed

- Seed report: `issues/P-draft-init-fix-project-init.md`
- Phase brief before synthesis: `issues/P-synth-init-fix-project-init/planning/plan.md`
- Codex position and rebuttals: `issues/P-synth-init-fix-project-init/planning/codex.md`
- Claude position and rebuttals: `issues/P-synth-init-fix-project-init/planning/claude.md`
- Init skill: `.claude/skills/admin-project-init/SKILL.md`
- Skeleton source: `.claude/workflow/.spec-template/config.md`
- Skeleton source: `.claude/workflow/.spec-template/orchestrator/state.md`
- Skeleton source: `.claude/workflow/.spec-template/learnings/corrections.md`

## Findings

`admin-project-init` currently defines Step 0 as a marker-only check:

1. Check whether project `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`.
2. If the marker is found, skip and report "Framework already configured".
3. If no marker exists, treat that as unexpected because `CLAUDE.md` should already exist.

That check proves only one artifact. It does not prove the root control plane exists.

The same skill defines the Direct mode root control plane as:

- `/.spec/config.md`
- `/.spec/orchestrator/state.md`
- `/.spec/learnings/corrections.md`

The framework also ships matching skeletons under `.claude/workflow/.spec-template/`, so missing required root files can be recreated from framework-owned sources without inventing content.

The current "Integration Mode" section is a second behavior list that says to detect missing `/.spec/`, create the minimal Direct mode structure, and proceed. That duplicates part of the init decision logic. It must not remain an independent branch that can diverge from the shared terminal-state gate.

## Judge Synthesis

Both consultants agree on the core defect: Step 0 treats the Tamdoma marker as proof of the full terminal state. That is false because the marker and the root `/.spec/` files are independent artifacts.

Both consultants also agree that `admin-project-init` should be a convergence command. A successful run should leave the project in the terminal state, not merely detect whether one marker exists.

The primary decision is auto-repair versus loud-fail. Auto-repair wins. The missing required files are framework-owned root artifacts with shipped skeletons, and the repair can be additive and non-overwriting. Loud-fail would avoid writes, but it would make the bootstrap command refuse to repair the exact artifacts it owns.

The synthesis adopts Claude's concrete safety points:

- Name `.claude/workflow/.spec-template/` as the source for missing root skeletons.
- Treat missing project `CLAUDE.md` as a loud precondition failure.
- Preserve existing `CLAUDE.md` content when adding the marker.
- Prevent "Integration Mode" from containing an independent behavior list.
- Require repair runs to report which required artifacts were present or created.

The synthesis also adopts Codex's scope restraint:

- Do not mandate a five-branch implementation architecture.
- Treat the five state shapes as required behavioral coverage and verification cases.
- Keep terminal-entry reporting compatible with the existing exact string.
- Do not expand drift detection beyond the marker and the three named root files.
- Let implementation choose whether to delete the Integration Mode section or reduce it to a cross-reference, as long as it no longer owns behavior.

## Decision

Use **auto-repair with strict non-overwrite semantics** for drifted states, with one loud-fail carve-out for a missing project `CLAUDE.md`.

Terminal state is the conjunction of these four signals:

- Root `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`.
- `/.spec/config.md` exists.
- `/.spec/orchestrator/state.md` exists.
- `/.spec/learnings/corrections.md` exists.

`admin-project-init` may report exactly "Framework already configured" only when all four terminal signals are true on entry.

If project `CLAUDE.md` is absent, stop with a specific error naming that missing precondition. This command does not own project `CLAUDE.md` creation.

If project `CLAUDE.md` exists but any terminal signal is missing, converge additively:

- Add the framework marker only if absent, without deleting or reordering existing `CLAUDE.md` content.
- Create only missing required root `/.spec/` files.
- Populate missing required root files from `.claude/workflow/.spec-template/`.
- Preserve existing required files byte-for-byte.
- Do not validate, rewrite, migrate, or clean up any other `.spec` content.

The five state shapes are required behavioral coverage, not mandatory internal branch names:

| State shape | Entry signals | Required outcome |
| --- | --- | --- |
| Fresh | `CLAUDE.md` exists; marker absent; all three required files absent | Add marker, create all three files from skeletons, report bootstrap/created artifacts. |
| Terminal | marker present; all three required files present | No filesystem changes; report exactly "Framework already configured". |
| Marker-only drift | marker present; one or more required files absent | Create only missing required files; do not report "Framework already configured". |
| Structure-only drift | marker absent; one or more required files present | Add marker without deleting existing `CLAUDE.md` content; create only missing required files. |
| Partial-structure drift | marker may be present or absent; some but not all required files present | Add marker if absent; create only missing required files; preserve existing files. |

Reporting requirements:

- Terminal entry keeps the exact existing "Framework already configured" string and does not need per-file output.
- Fresh and repair runs must report enough detail to show which required artifacts were created and which required artifacts already existed.
- Repair runs must not report "Framework already configured".
- Exact non-terminal wording is implementation detail unless already constrained above.

Integration Mode requirement:

- `.claude/skills/admin-project-init/SKILL.md` must have one shared terminal-state gate.
- The current Integration Mode behavior list must not remain as an independent source of behavior.
- Implementation may delete the section or replace it with a short cross-reference to the shared gate.

## Dependencies

- The implementation phase should inspect `.claude/skills/admin-project-init/SKILL.md` before editing so it preserves the deprecated `--blueprint` guidance and any surrounding skill format.
- The implementation phase should confirm the skeleton files still exist at `.claude/workflow/.spec-template/` before referencing them as creation sources.

## Detailed Checklist

### Workstream 1: Terminal-State Contract

- [ ] Rewrite `.claude/skills/admin-project-init/SKILL.md` Step 0 so it no longer treats marker presence alone as terminal.
- [ ] Define terminal state as marker present plus the three required Direct mode root files present.
- [ ] State the successful postcondition: after a successful non-error run, all four terminal signals are true.
- [ ] Reserve the exact "Framework already configured" message for terminal entry only.
- [ ] Preserve the current marker syntax `<!-- TAMDOMA-FRAMEWORK`.

### Workstream 2: Precondition and Signal Checks

- [ ] Check whether root `CLAUDE.md` exists before trying to read or modify the marker.
- [ ] If root `CLAUDE.md` is absent, stop with a specific error naming that missing file.
- [ ] Check marker presence in root `CLAUDE.md`.
- [ ] Check existence of `/.spec/config.md`.
- [ ] Check existence of `/.spec/orchestrator/state.md`.
- [ ] Check existence of `/.spec/learnings/corrections.md`.
- [ ] Ensure no decision path short-circuits after checking only one artifact.

### Workstream 3: Additive Convergence

- [ ] If the marker is absent and `CLAUDE.md` exists, add the marker without deleting existing `CLAUDE.md` content.
- [ ] If `/.spec/config.md` is absent, create it from `.claude/workflow/.spec-template/config.md`.
- [ ] If `/.spec/orchestrator/state.md` is absent, create it from `.claude/workflow/.spec-template/orchestrator/state.md`.
- [ ] If `/.spec/learnings/corrections.md` is absent, create it from `.claude/workflow/.spec-template/learnings/corrections.md`.
- [ ] Preserve existing required root files byte-for-byte.
- [ ] Do not overwrite stale, customized, or partially valid existing root files.
- [ ] Do not add new required Direct mode files.
- [ ] Do not validate or mutate sibling `.spec` files, workspace files, blueprint files, or downstream artifacts.

### Workstream 4: Integration Mode Text

- [ ] Remove the current independent Integration Mode behavior list, or replace it with a short cross-reference to the shared terminal-state gate.
- [ ] Ensure Integration Mode cannot bypass marker and required-file checks.
- [ ] Ensure the skill has one authoritative description of fresh, terminal, and drift repair behavior.

### Workstream 5: Preserve Existing Skill Semantics

- [ ] Preserve Direct mode as the default mode.
- [ ] Preserve the deprecated `--blueprint` warning.
- [ ] Preserve the instruction that root bootstrap must exist before blueprint delegation.
- [ ] Preserve the rule that `admin-project-init` does not add workspace activation behavior.
- [ ] Keep implementation scope limited to `.claude/skills/admin-project-init/SKILL.md` unless implementation discovers a directly coupled generated artifact.

### Workstream 6: Reporting

- [ ] Terminal entry reports exactly "Framework already configured".
- [ ] Fresh bootstrap reports created required artifacts and a completion summary.
- [ ] Marker-only drift reports the missing required files it created and does not report "Framework already configured".
- [ ] Structure-only drift reports marker addition and any missing required files it created.
- [ ] Partial-structure drift reports enough detail to distinguish preserved existing required files from created missing required files.
- [ ] Missing `CLAUDE.md` reports a specific precondition error naming `CLAUDE.md`.

### Workstream 7: Verification

- [ ] Fresh project with `CLAUDE.md`, no marker, and no required `/.spec/` files converges to terminal state.
- [ ] Terminal project with marker and all three required files makes no filesystem changes and reports exactly "Framework already configured".
- [ ] Marker-only drift with missing `/.spec/` creates only missing required files and does not touch the marker.
- [ ] Marker present with one required file missing creates only that missing file.
- [ ] Structure-only drift with marker absent and required files present adds the marker without deleting existing `CLAUDE.md` content.
- [ ] Partial-structure drift with some required files present creates only missing required files.
- [ ] Missing project `CLAUDE.md` fails loudly with a specific error.
- [ ] Existing required files are preserved byte-for-byte across fresh-adjacent and repair scenarios.
- [ ] Existing unrelated `.spec` siblings are not validated, rewritten, deleted, or reported as required root files.
- [ ] The skill text explicitly states the terminal-state postcondition.

## Acceptance Criteria

- `admin-project-init` no longer treats the `CLAUDE.md` marker alone as proof that the project is configured.
- The terminal state is marker present plus `/.spec/config.md`, `/.spec/orchestrator/state.md`, and `/.spec/learnings/corrections.md` present.
- A fully configured repo remains a no-op and reports exactly "Framework already configured".
- A fresh repo with existing `CLAUDE.md` still follows Direct mode bootstrap behavior and reaches terminal state.
- A marker-present repo with missing `/.spec/` files is repaired additively from `.claude/workflow/.spec-template/`.
- A repo with `/.spec/` files present but marker missing adds the marker without deleting existing `CLAUDE.md` content.
- A partially missing required-file state creates only missing required files and preserves existing required files.
- A missing project `CLAUDE.md` fails with a specific precondition error.
- The final implementation does not change marker format, required file set, downstream skills, workspace activation behavior, blueprint selection behavior, or app-local content.
- Integration Mode no longer contains an independent behavior list that can diverge from the shared terminal-state gate.

## Done Means

- `planning/codex.md` and `planning/claude.md` contain substantive independent positions and rebuttal addendums.
- This synthesized `planning/plan.md` is the authoritative planning decision.
- The issue can advance to `P-synth-...` and wait for user approval to begin implementation planning.
- Implementation planning should begin only after the user approves this synthesized planning decision.

## Addendum Log

- 2026-04-23: Imported portable seed report from `issues/P-draft-init-fix-project-init.md` into canonical consult issue structure.
- 2026-04-23: Synthesized Codex and Claude planning positions, first rebuttals, and user-requested second rebuttal round into this decision brief.
