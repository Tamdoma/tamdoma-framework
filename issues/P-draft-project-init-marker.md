# Seeded Framework Issue

## User Intent Snapshot

- Requested change: `/admin-project-init` should be able to
  initialize or repair the `/.spec/` control plane when
  `CLAUDE.md` already carries the `TAMDOMA-FRAMEWORK` marker
  but `/.spec/` is missing.
- Outcome sought: From any plausible starting state (fresh
  repo, partially initialized repo, repo where `/.spec/` was
  deleted), running `/admin-project-init` converges on a
  valid Direct-mode control plane without the user having to
  edit `CLAUDE.md` or hand-create folders.
- Why this matters: A session that cannot determine the
  current mode has no way to route subsequent framework
  commands. The user hit exactly this: they ran
  `/admin-project-init`, it reported "Framework already
  configured," and yet no `/.spec/config.md` existed to
  declare a mode.

## Observed Symptom

- `/admin-project-init` performs Step 0 ("Verify CLAUDE.md")
  and exits early with "Framework already configured"
  whenever the `<!-- TAMDOMA-FRAMEWORK` marker is present in
  `CLAUDE.md`.
- The exit path runs regardless of whether `/.spec/` or any
  of its expected children (`config.md`,
  `orchestrator/state.md`, `learnings/corrections.md`) exist.
- Result in the observed repo: `CLAUDE.md` carried
  `<!-- TAMDOMA-FRAMEWORK v1.0.0 -->`, `/.spec/` did not
  exist, and `/admin-project-init` had no path to create it.
  The session had no declared mode and no way to reach one
  through the documented command.

## Expected Behavior

- `/admin-project-init` treats the control plane as the
  authoritative idempotency signal, not the `CLAUDE.md`
  marker alone.
- When the marker is present and `/.spec/` is already a
  valid Direct-mode control plane, the command reports
  "Framework already configured" and exits, as today.
- When the marker is present but `/.spec/` is missing or
  incomplete, the command detects the partial state and
  completes the missing structure (Direct-mode default),
  rather than exiting on marker-only evidence.
- The command never leaves the repo in a state where a
  framework marker claims initialization that the control
  plane does not back up.

## Violated Framework Intent

- The framework's bootstrap contract treats the
  `TAMDOMA-FRAMEWORK` marker in `CLAUDE.md` and the
  `/.spec/` control plane as two halves of one initialized
  state. Every downstream skill that reads mode, workspace,
  or orchestrator state assumes both exist together.
- `/admin-project-init` is the single documented entrypoint
  for establishing that state. Its "Integration Mode"
  clause explicitly commits to handling "an existing
  project without framework" by detecting a missing
  `/.spec/` and creating the minimal structure. That
  commitment is undermined when the marker alone is allowed
  to veto the same detection.
- The skill's own "Steps (Direct mode - Default)" section
  is the mechanism that makes the control plane real. Any
  branch that skips those steps while the control plane is
  absent leaves the framework in a half-initialized state
  that no other skill is scoped to repair.

## Why This Is Framework-Owned

- The defect lives entirely inside a framework skill
  (`/admin-project-init`) that is shipped as part of the
  Tamdoma control-plane lifecycle. No consumer-project code
  is involved in the decision.
- The contract being broken (marker and control plane are a
  coupled pair) is a framework-level invariant expressed in
  framework skills.
- A fix is applied to the skill's Step 0 logic and its
  relationship to Steps 1-2 and the Integration Mode
  clause. Consumer projects do not need to change anything
  to benefit from the fix.

## Broken Systemic Contract

- Stated promise: `/admin-project-init` is the idempotent
  initializer and integrator for the Tamdoma control plane.
  Running it should either produce a valid control plane or
  confirm one already exists.
- Actual behavior: `/admin-project-init` treats the
  `CLAUDE.md` marker as a sufficient proxy for "control
  plane exists." The proxy and the real state can drift.
  Once they drift, the command becomes a no-op on a
  broken repo.
- Torn-state classes the current logic cannot recover:
  - Marker present, `/.spec/` absent entirely.
  - Marker present, `/.spec/` exists but `config.md` is
    missing or has no mode declared.
  - Marker present, `/.spec/` exists but required children
    (`orchestrator/state.md`, `learnings/corrections.md`)
    are missing.

## Scope Of The Framework Problem

- In scope:
  - Step 0 of `/admin-project-init` and its interaction
    with Steps 1-2 and the Integration Mode clause.
  - The definition of "already configured" used by the
    init lifecycle.
  - How the init command reports and recovers from a
    detected torn state between marker and control plane.
- Out of scope:
  - Any consumer-project files, application code, or
    non-framework tooling.
  - The `--blueprint` deprecation path, except insofar as
    a corrected Step 0 must continue to honor the existing
    deprecation warning behavior.
  - Workspace-scoped bootstrap (`/admin-activate-workspace`,
    `/admin-select-blueprint`). This issue is about the
    root control plane only.

## Recommended Direction

- Redefine Step 0 as a two-signal check:
  1. `CLAUDE.md` marker present?
  2. `/.spec/` control plane present and minimally valid
     (at least `config.md` with a declared mode)?
- Decision table:
  - Marker present, control plane valid -> report
    "Framework already configured" and exit.
  - Marker present, control plane missing or incomplete ->
    log the detected torn state and fall through to Steps
    1-2 to complete the Direct-mode default structure.
  - Marker absent, control plane absent -> follow
    Integration Mode as written.
  - Marker absent, control plane present -> flag as an
    unexpected state, do not silently overwrite; surface
    the inconsistency for human resolution.
- Consider collapsing Step 0 and the Integration Mode
  clause into one explicit state-resolution table so the
  skill has a single source of truth for what "initialized"
  means.

## Acceptance Criteria

- Running `/admin-project-init` in a repo where `CLAUDE.md`
  carries the framework marker and `/.spec/` does not exist
  produces a valid Direct-mode control plane (`config.md`
  with `mode: direct`, `orchestrator/state.md`,
  `learnings/corrections.md`).
- Running `/admin-project-init` a second time in that same
  repo reports "Framework already configured" and makes no
  changes.
- Running `/admin-project-init` in a repo with neither the
  marker nor `/.spec/` still behaves as Integration Mode
  describes today.
- Running `/admin-project-init` in a repo where the marker
  is absent but `/.spec/` exists surfaces the inconsistency
  instead of silently proceeding or silently skipping.
- The skill's documentation clearly states that the
  control plane, not the `CLAUDE.md` marker alone, is the
  authoritative signal of initialization.

## Constraints And Exclusions

- Do not change the `CLAUDE.md` marker format or its
  placement contract.
- Do not introduce new user-facing flags to
  `/admin-project-init` to opt into repair behavior.
  Repair is the default when a torn state is detected.
- Do not expand scope into workspace activation, blueprint
  selection, or non-Direct modes as part of this fix.
- Preserve the existing deprecated-flag warning for
  `--blueprint`.

## Sanitized Evidence Summary

- A consumer repo already carrying the framework marker
  (`<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` in `CLAUDE.md`) was
  missing `/.spec/` entirely. The user invoked
  `/admin-project-init` to initialize the control plane.
- The skill's Step 0 logic matched the marker and
  short-circuited with "Framework already configured,"
  never reaching Steps 1-2.
- No other documented framework skill is scoped to create
  `/.spec/` from scratch when the marker is already
  present, so the repo had no supported path back to a
  known mode.
- The pattern is specifically: init treats one of two
  coupled signals (marker, control plane) as authoritative
  for both, allowing drift between them to become
  unrecoverable through normal commands.
