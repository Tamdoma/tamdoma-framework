# Implementation Brief: Init Fix Project Init

## Inherited Intent Snapshot

**Requested change:** Implement the planning decision for `admin-project-init` so it no longer reports "Framework already configured" when required root control-plane files are missing.

**Execution outcome sought:** Successful init leaves the repo in the required terminal state or follows the explicit failure policy chosen during planning.

**Why this implementation matters now:** The current skill can silently bless a half-configured consumer project, blocking downstream workflows that depend on `/.spec/`.

**Constraints and exclusions:** Do not change marker format, the required Direct mode file set, downstream skills, workspace activation behavior, blueprint selection behavior, or consumer-project-local files.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Begin only after planning synthesis approves a drift-handling policy and the issue advances to implementation planning.

## Implementation Scope

Pending planning approval. Expected target surface is `.claude/skills/admin-project-init/SKILL.md`.

## Non-Goals

- Do not implement a general `.spec` health audit.
- Do not add new required framework files.
- Do not change the deprecated `--blueprint` delegation contract beyond preserving root bootstrap.
- Do not modify consumer projects as part of this framework issue.

## Deliverables

- Updated `admin-project-init` instructions that check the full terminal state.
- Drift handling that follows the synthesized planning decision.
- Verification notes for fresh, terminal, and partial states.

## Complexity Posture

Prefer a direct rewrite of the existing Step 0 and related Integration Mode instructions over introducing new abstractions.

## Risks

- Overwriting existing framework files during repair.
- Expanding drift handling beyond files owned by `admin-project-init`.
- Leaving deprecated `--blueprint` bootstrap wording inconsistent with the new terminal-state contract.

## Ordered Execution Structure

1. Read synthesized `planning/plan.md`.
2. Read `.claude/skills/admin-project-init/SKILL.md`.
3. Update Step 0 to define and check terminal state.
4. Update Direct mode and Integration Mode wording only as needed to support the planning decision.
5. Preserve deprecated `--blueprint` ownership boundaries.
6. Verify the updated skill text covers the required pre-states.

## Review Addendum

Pending implementation planning.

## Regression Checklist

- [ ] Fully configured repos still produce the no-op already-configured result.
- [ ] Fresh repos still create Direct mode root control-plane files.
- [ ] Marker-present, `/.spec/`-missing repos no longer exit as already configured.
- [ ] Partially missing required root files no longer exit as already configured.
- [ ] Structure-present, marker-missing repos follow the chosen drift policy.
- [ ] Existing root control-plane files are preserved.

## Rollout Notes

No rollout plan yet. This is a skill-contract update and should be reviewed through the normal consult implementation flow.

## Done Means

- Implementation consultant positions and rebuttals are complete.
- Implementation plan is synthesized and marked ready before execution.
- Execution verifies the behavior contract from planning.

## Addendum Log

- 2026-04-23: Seeded implementation brief during issue import; awaiting planning synthesis.
