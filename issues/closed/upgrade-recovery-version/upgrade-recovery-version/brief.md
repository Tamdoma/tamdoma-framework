# Brief: upgrade-recovery-version

## What

`recoveryPoint` in `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` stops reading Cloudflare deployments and stops writing `active_worker_version`. The helper `newestDeployment` in that file is deleted. The recovery point holds `bookmark`, `export_key` and `collections`.

## Why

The upgrade recovery point writes the newest deployment's `id` under the name `active_worker_version`, where a Worker version id is meant (Tamdoma/tamdoma-framework#1063, lesson `learnings/history/2026-10-02-worker-deployment-version-identities.md`). No code reads the field, and the documented rollback (Git revert plus redeploy, and an operator Time Travel restore from `recovery.bookmark`) never uses it. So the wrong copy of the rule is removed instead of fixed.

## Done-criteria

1. A fresh upgrade run that reaches the bump decision and stops on a no-go saves a recovery point whose keys are exactly `bookmark`, `export_key` and `collections`, and makes no deployments read. On the base the same run saves `active_worker_version` equal to the fake deployment's `id` after one deployments read.
2. The recovery point still saves the recorded bookmark, and the uploaded export still holds the recorded SQL.
