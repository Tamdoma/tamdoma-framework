# Series Leaf Seed

Parent seed: `issues/P-draft-refactor-issues.md`
Series: `issues/issue-state-refactor/`
Phase: `06-init-issues-skill`

## User Intent Snapshot

Add a new global init-issues skill (both trees) that initializes the self-contained issues subsystem once per project - scaffolding the folder, interactively building issues/config.yaml via discover-propose-confirm, creating worktrees/ and the project-local .scripts/ stamped from the canonical framework copy, and registering the gitignore entry - and wire a fail-fast precondition into the five consuming issue skills so they halt with run-init-issues-first when no config is present, with seed-issue exempt.

## Observed Symptom

There is no single entry point that sets up the issues world in a project, and after the lazy bootstrap was dropped nothing builds config.yaml for a fresh project.

## Expected Behavior

Running init-issues once in any project produces a complete self-contained issues/ world (config, worktrees/, .scripts/, gitignore); the five consuming skills refuse to run without it and name the remedy; seed-issue still works in a bare repo.

## Scope Of The Leaf

new init-issues skill folder in both ~/.claude/skills and ~/.codex/skills; the interactive discover-propose-confirm config builder lives only here; idempotent and additive scaffolding that never clobbers an existing config or issue; the five subsystem skills (consult, implement, check, merge, explain) gain a config-presence precondition that halts with a run-init-issues-first message; seed-issue stays subsystem-free.

## Recommended Direction

Build the init-issues scaffolder carrying the canonical world template; move the discover-propose-confirm into it; add the config-presence fail-fast to the five consuming skills; leave seed-issue unguarded.

## Acceptance Criteria

init-issues exists in both trees and scaffolds a complete world idempotently; the discover-propose-confirm runs only inside it; the five consuming skills halt with run-init-issues-first when config.yaml is absent and seed-issue does not; re-running init on an initialized project changes nothing.

## Constraints And Exclusions

Depends on the worktree home and project-local .scripts established in leaf 05; adds no new lifecycle state and no status board; the lazy on-first-use bootstrap is removed, not retained as a fallback.
