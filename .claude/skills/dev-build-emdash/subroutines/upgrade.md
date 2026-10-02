---
name: upgrade
parent_skill: dev-build-emdash
version: "1.0.0"
description: Freeze the deployed EmDash site, bump the pinned version pair, push through Builds, and unfreeze behind go or no-go checkpoints.
inputs:
  required:
    - key: project_path
      type: path
      description: Client repository root holding the deployed EmDash project.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: deploy_config_path
      type: path
      description: Deploy config with account_label and worker.emdash for registry lookup.
    - key: target_version
      type: string
      description: Exact semver applied to both emdash and @emdash-cms/cloudflare.
  optional:
    - key: window_minutes
      type: integer
      description: Scheduled-publication conflict window in minutes.
      default: 120
    - key: canary
      type: boolean
      description: Mark this run as the agency canary whose record gates later upgrades.
      default: false
    - key: registry_path
      type: path
      description: Deploy accounts registry with the emdash block.
      default: .spec/shared/infrastructure/deploy-accounts.yaml
outputs:
  - key: upgrade_path
    type: path
---

# Upgrade

Resolve the evidence dir once:

```text
<project_path>/.spec/workspaces/<workspace>/infrastructure/
```

The upgrade record lands there as `upgrade-<target_version>-<ts>.json` and is mirrored to the account backup bucket. Its path is `upgrade_path`.

Run the full sequence as one background process from `scripts/run-upgrade.ts`:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-upgrade.ts run --project-path <project_path> --workspace <workspace> --deploy-config <deploy_config_path> --registry <registry_path> --target-version <target_version> --window-minutes <window_minutes> [--canary]
```

The process freezes the site, checks scheduled publications, takes the recovery point, bumps and pushes, then waits on the operator. Keep it alive: the freeze service-token credentials exist only in its memory and are never written or printed.

Watch the record `awaiting` field. When it reads `bump` or `push`, relay that checkpoint to the operator and record the answer:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-upgrade.ts decide --project-path <project_path> --workspace <workspace> --deploy-config <deploy_config_path> --registry <registry_path> --step bump|push --decision go|no-go
```

`decide` refuses unless the record is waiting on that step. A no-go at `bump` drops the unpushed commit and closes the freeze. A no-go at `push` reverts the bump commit, redeploys, records `db_restore: "not_run"`, and prints the operator-facing Time Travel command. Never run `d1 time-travel restore` from this skill; when the operator reports a restore, record its undo bookmark:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-upgrade.ts record-db-restore --project-path <project_path> --workspace <workspace> --deploy-config <deploy_config_path> --undo-bookmark <undo_bookmark>
```

Any halt that left the freeze open is closed by:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-upgrade.ts unfreeze --project-path <project_path> --workspace <workspace> --deploy-config <deploy_config_path> --registry <registry_path>
```

Run the agency canary site first with `--canary`; a non-canary run halts `UPGRADE_CANARY_MISSING` without a successful canary record. One client repo per run.

Halt on non-zero with the script code and detail. Never print env values, tokens, or header values; names only in errors.
