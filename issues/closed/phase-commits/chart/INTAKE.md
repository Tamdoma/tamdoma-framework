# Intake: phase-commits

## Scope
Owns #93. The phase-advance part of #93 is already fixed (phase-completion/phase-advance, commits afe70c7c6, 5202335b8). One leaf: step-commits.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#93
- Operator: 2026-09-28 "go seeds, make sure that the fixes aren't already in, and consolidate them properly."

## Source: Tamdoma/tamdoma-framework#93
# Workspace state jumped to phase completed (index 30) after network-preapproval-status, and phase-complete auto-commits carry the wrong phase labels

Source: Tamdoma/tamdoma-framework#93
URL: https://github.com/Tamdoma/tamdoma-framework/issues/93

Unverified intake.

## Observation
Related to #48 (closed). In a satellite-network run, after `cast-satellite-status-report` completed for phase `network-preapproval-status`, the workspace `orchestrator/state.md` frontmatter read `phase: completed`, `current_phase_index: 30`, although the human gate, domain purchase and deploy had not run. The skill is assigned to two phases (`network-preapproval-status` and the final `network-status-and-drip`), which may be how the counter reached the end.

The phase-complete auto-commits also carry labels that do not match the work. A commit made while `per-site-dom-anonymize` ran was titled `per-site-mockup complete (85/85)`. Each status-report run committed the whole working tree (one commit held 483 files) as `network-preapproval-status complete (86/86)` and `(87/87)`.

## Location
`posttool-skill` phase advancement and the phase-complete commit signal (`.claude/hooks/infrastructure/git-signals.ts`, `commit_on_phase_complete`); blueprint `satellite-network`.

## Reproduction
Dispatch `cast-satellite-status-report` for `network-preapproval-status`, then read the state frontmatter and `git log`.

## Expected behavior
The counter moves to `network-human-gate`, and commits are labelled with the phase that actually completed.

## Urgency
A `completed` state past the gate could let later dispatches skip the human approval checkpoint. Workaround: correct the frontmatter by hand.

## Source: operator 2026-09-28
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

## Agent findings
- Today: signals queue in `.hook-state.json` (`git-signals.ts:56-156`) on phase advance and every direct skill (`posttool-core.ts:127-159`), drained later inline by `posttool-skill.ts:73`. The first signal branches off the current branch (`git-executor.ts:79-144`), commits stage every eligible change (`:164-179`, `git-ops.ts:169-205`), subjects use commit count as "N/N" (`:198-208`) and a co-author (`git-config.ts:38`, `git-messages.ts:117,143`), and the last phase merges back no-ff (`:255-339`) (B, C).
- #93 root cause: the label is fixed at enqueue, the files are picked at a later drain, and staging takes everything (C, B agrees on the class).
- Other defects: merged state keeps `active_branch` (`git-executor.ts:301`, B), no lock around drain (B), SubagentStop and TaskStop completions never drain (`subagentstop-skill.ts:80`, `posttool-taskstop-skill.ts:173`, B), failures only logged to `.spec/orchestrator/git-log.md` (C).
- Full answers: `slots/fork-commit-B.md`, `slots/fork-commit-C.md` and their rebuttals.
