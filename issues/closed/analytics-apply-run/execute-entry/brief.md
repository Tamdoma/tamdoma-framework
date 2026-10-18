# Brief: execute-entry

## What
- The `execute` route of `arch-create-analytics-config` names one receiving procedure. Its declared inputs are only values that exist at dispatch: the deliverable directory, the analytics config path, the project slug and the mode. The execute handoff carries no `desired_state`, `workspace_path` or `container_path`.
- The procedure loads `analytics-apply-branch.json` from the deliverable directory first and checks only the selected branch's outside inputs before any change.
  - Apply (`apply-elected`): its first step, before any credential, token or API step, loads the planned `gtm-desired-state.json` from the deliverable directory, compares it with the branch artifact and stops with a named error when they disagree. (A,C) It then runs `api/resolve-target`, `api/workspace-resolver` and `apply/execute-api-sequence` in that order, passing the values each one makes to the next inside the run. A rerun after a partial apply resolves the same workspace.
  - Decline (`declined`): it makes zero API calls, checks its config and public IDs and rebuilds the import state as `apply/declined-import.md` does today, writing `gtm-container-import.json` for a GTM container.
- The internal procedures keep their real required fields. A value made during the run is never a dispatch input.
- The website blueprints' `analytics-apply-execute` phase dispatches only those dispatch values.

## Why
#180: the execute route lists `apply/execute-api-sequence` and `apply/declined-import`, so the handoff validator requires their union, including `desired_state` as an inline object and `workspace_path` and `container_path`, which only Google API calls produce. On the declined branch no call ever happens, so those values cannot exist, and the run is blocked before it starts. Stopsol passed placeholder strings and a hand-inlined 5 KB desired state to get through. The apply branch has the same problem, because the orchestrator cannot know those paths before the API run.

## Done-criteria
1. The real handoff validator (`.claude/hooks/validation/validate-handoff-schema.ts`) accepts the execute-route handoff built from a website blueprint's `analytics-apply-execute` phase plus the deliverable directory, with no `desired_state`, `workspace_path` or `container_path`. On the base it rejects the same handoff naming those missing inputs (red before the fix).
2. A real execute-route session dispatched with that handoff, on a deliverable directory holding a `declined` branch artifact and an `analytics-config.yaml` with container type `gtm`, writes `gtm-container-import.json`, and `scripts/verify-analytics-apply.js --deliverable-dir <that directory>` passes on the result. The session shows no Google API call in its transcript and asks no question. (A,B)
3. A real execute-route session on an `apply-elected` branch artifact whose `gtm-desired-state.json` disagrees with it stops with a named mismatch error and shows no Google API call in its transcript, with the three `GOOGLE_OAUTH_*` variables set to placeholder values. (A,B,C)
