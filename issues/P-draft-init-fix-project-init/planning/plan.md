# Planning Brief: Init Fix Project Init

## User Intent Snapshot

**Requested change:** Import the seeded framework issue for `admin-project-init` and decide how the init command should handle partially configured projects.

**Outcome sought:** A clear planning decision that prevents init from reporting "Framework already configured" unless the required framework marker and root `/.spec/` control-plane files are actually present.

**Why this matters now:** A consumer project reached a silently broken state where `CLAUDE.md` contained the Tamdoma marker but `/.spec/` was missing, and init exited successfully without making the project usable.

**Constraints and exclusions:** Do not change the marker format, redefine the required `/.spec/` file set, add consumer-project-specific remediation, or expand this into a general drift-audit tool.

**Decision trigger:** Decide whether drifted init states should be auto-repaired to the terminal state or fail loudly with a specific diagnosis.

## Scope

This planning phase covers the framework-owned `admin-project-init` skill contract and the pre-state handling that determines whether the command initializes, repairs, reports already configured, or stops with an error.

In scope:

- `.claude/skills/admin-project-init/SKILL.md` Step 0 detection logic.
- The terminal-state definition for successful `admin-project-init`.
- Handling for fresh, terminal, and drifted project states.
- The inverse drift case where `/.spec/` exists but the framework marker is missing.
- Documentation inside the skill definition that prevents future single-artifact short-circuits.

## Non-Goals

- Do not change the required Direct mode root files beyond the existing set:
  - `/.spec/config.md`
  - `/.spec/orchestrator/state.md`
  - `/.spec/learnings/corrections.md`
- Do not redesign workspace activation, blueprint selection, or downstream skill behavior.
- Do not add a separate framework health checker.
- Do not add app-local cleanup instructions to the framework skill.
- Do not change `CLAUDE.md` marker syntax or versioning.

## Deliverables

- A planning decision on drift handling for `admin-project-init`.
- A planning checklist that names the target file and expected behavioral cases.
- Acceptance criteria covering fresh, terminal, marker-only drift, structure-only drift, and partially missing required-file states.
- Consultant positions in `planning/codex.md` and `planning/claude.md`, followed by one rebuttal addendum from each side before synthesis.

## Inputs Reviewed

- Seed report: `issues/P-draft-init-fix-project-init.md`
- Init skill: `.claude/skills/admin-project-init/SKILL.md`

## Findings

`admin-project-init` currently defines Step 0 as:

1. Check whether project `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`.
2. If the marker is found, skip and report "Framework already configured".
3. If no marker exists, treat that as an unexpected state because `CLAUDE.md` should already exist.

The same skill later defines the Direct mode structure as:

- `/.spec/config.md`
- `/.spec/orchestrator/state.md`
- `/.spec/learnings/corrections.md`

The observed defect comes from treating the marker as sufficient proof of terminal setup. The marker and the control-plane files are separate artifacts. Either can exist without the other. The current Step 0 only recognizes the marker and can therefore exit while required files are missing.

The seeded report also identifies that Integration Mode handles an existing project without the framework by detecting missing `/.spec/`, but that handler is bypassed when the marker already exists.

## Decision Framing

The planning decision should preserve the core contract:

> After `admin-project-init` exits successfully, the repo has the Tamdoma framework marker and every required root `/.spec/` control-plane file.

Two valid drift strategies exist:

- **Auto-repair:** Treat any partial state as incomplete and create the missing required pieces.
- **Loud-fail:** Stop on partial state with a specific diagnosis naming the missing artifacts.

The preferred direction from the seed is auto-repair because `admin-project-init` is the canonical bootstrap command and its job is convergence. Loud-fail remains acceptable only if planning finds that creating missing files over an existing partial setup could overwrite user-owned content or hide a more serious conflict.

## Detailed Checklist

### Planning Workstream: Terminal State Contract

- [ ] Define terminal state as the conjunction of marker presence and all required Direct mode root files.
- [ ] Treat the existing required file list in `.claude/skills/admin-project-init/SKILL.md` as authoritative for this issue.
- [ ] Confirm whether successful init should mean "terminal state reached" instead of "marker found".
- [ ] Confirm that "Framework already configured" is only valid when terminal state is already true.

### Planning Workstream: Pre-State Classification

- [ ] Specify a fresh state: marker absent and required `/.spec/` files absent.
- [ ] Specify a terminal state: marker present and required `/.spec/` files present.
- [ ] Specify marker-only drift: marker present and one or more required `/.spec/` files absent.
- [ ] Specify structure-only drift: marker absent and one or more required `/.spec/` files present.
- [ ] Specify partial-structure drift: marker may be present or absent, and some but not all required `/.spec/` files exist.
- [ ] Ensure classification does not depend on a single proxy artifact.

### Planning Workstream: Drift Handling Decision

- [ ] Decide whether drifted states are repaired automatically or rejected with an explicit diagnosis.
- [ ] If auto-repair is selected, require creation only of missing required artifacts and preservation of existing files.
- [ ] If loud-fail is selected, require the error to name the missing artifacts and the observed state.
- [ ] Ensure drift handling covers both marker-only and structure-only drift.
- [ ] Ensure the chosen path never reports "already configured" while terminal state is false.

### Planning Workstream: Target Surface

- [ ] Limit implementation target to `.claude/skills/admin-project-init/SKILL.md` unless planning identifies a directly coupled command surface.
- [ ] Preserve the deprecated `--blueprint` instruction that root bootstrap must exist first.
- [ ] Preserve Direct mode as the default mode.
- [ ] Preserve the current marker format.
- [ ] Preserve the current required Direct mode root file set.

### Planning Workstream: Verification Contract

- [ ] Verify fully configured repo behavior remains a no-op with "Framework already configured".
- [ ] Verify fresh repo behavior still creates the minimal Direct mode structure.
- [ ] Verify marker-present, `/.spec/`-absent state does not exit as already configured.
- [ ] Verify marker-present, partially missing required-file state does not exit as already configured.
- [ ] Verify `/.spec/`-present, marker-missing state follows the chosen drift policy.
- [ ] Verify existing required files are not overwritten by the chosen repair path.
- [ ] Verify the skill text explicitly states the terminal-state postcondition.

## Acceptance Criteria

- `admin-project-init` no longer treats the `CLAUDE.md` marker alone as proof that the project is configured.
- The terminal state is defined as marker present plus all required Direct mode `/.spec/` files present.
- A fully configured repo still gets the existing no-op "Framework already configured" outcome.
- A fresh repo still follows the existing Direct mode bootstrap behavior.
- A marker-present repo with missing `/.spec/` files is repaired or rejected with a specific diagnosis, according to the synthesized planning decision.
- A repo with `/.spec/` present but marker missing is handled under the same drift policy rather than silently treated as fresh in a way that can obscure the partial state.
- The final plan does not change the marker format, required file set, downstream skills, or consumer-project-specific files.

## Done Means

- Both planning consultant files contain substantive independent positions.
- Both planning consultant files contain exactly one substantive rebuttal addendum responding to the peer's independent position.
- `planning/plan.md` is synthesized into one coherent decision brief after the rebuttal round.
- The issue remains under `P-draft-...` until both consultant positions and rebuttal addendums are complete.

## Addendum Log

- 2026-04-23: Imported portable seed report from `issues/P-draft-init-fix-project-init.md` into canonical consult issue structure.
