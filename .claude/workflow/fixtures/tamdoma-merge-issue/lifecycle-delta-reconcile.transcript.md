# lifecycle-delta-reconcile

## Scenario

MERGE receives a worktree branch carrying `issues/open/**` changes. It reconciles this issue's own folder back to the control-root snapshot, and stops on any cross-issue folder delta.

## Operator Actions

| action | covered_by |
|---|---|
| reconcile this issue's own `issues/open/<slug>/**` branch delta to the control-root version | merge:own-folder-reconcile |
| hard-stop on a cross-issue `issues/open/<other>/**` branch delta | merge:cross-issue-stop |
