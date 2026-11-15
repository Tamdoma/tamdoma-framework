# Brief: formspark-allowance-floor

## What

`bun run integration formspark doctor` (`integrations/formspark/commands/doctor.ts`) reports every Formspark workspace the token sees. For each one it gives the plan, remaining `submissionsQuota` and form count, and it lists forms only on non-FREE workspaces. It adds a non-blocking note for each non-FREE workspace with 1 to 4,999 remaining submissions or holding 90 forms or more (A,B). `bun run integration formspark provision` (`integrations/formspark/provision-run.ts`) adds the same notes for its own configured workspace, using only the reads it already makes. The notes go into an `info` list, the channel provision already uses for non-blocking findings. They never change `ok`, `status` or `problems`. The forms-provision subroutine prints them on a successful run. The existing zero-quota, FREE-plan and form-cap problems are unchanged.

## Why

A workspace that runs out of submissions holds leads and then discards them. A workspace at 100 forms refuses new ones. Today doctor reads only the one configured workspace and flags only zero quota, so a workspace with older forms, or one running low, goes unseen until leads are lost (signposts N9). Who runs doctor on a schedule, and who reads it, stays the operator's N9 decision.

## Done-criteria

1. Doctor's result lists every workspace the token sees with its plan, remaining `submissionsQuota` and form count, whether or not `FORMSPARK_WORKSPACE_ID` is set (A,D). The form count is read for each non-FREE workspace. A FREE workspace, the configured one included, gets no forms call, and its form count is `null` (A,C,D).
2. Doctor's `info` holds one entry naming the workspace, its plan and the number for each non-FREE workspace with 1 to 4,999 remaining submissions (A,B), and one for each non-FREE workspace holding 90 forms or more.
3. Doctor's `ok`, `status`, `steps` and `problems` are the same with and without those entries. A failed forms read on a workspace other than the configured one becomes an `info` entry carrying the error, with form count `null`. The configured workspace keeps today's checks, with one exception. A FREE configured workspace keeps its `workspace-free` problem and failed `workspace` step, gets no forms read, and so can no longer produce `forms-check-failed` (A,C,D).
4. Provision's `info` holds a low-balance entry when its configured workspace has between 1 and 4,999 submissions left. When provision lists forms because some are missing, it adds a near-cap entry if the existing forms plus the missing ones reach 90 to 100. Provision makes no API call it does not make today, and its `ok`, `status`, `problems`, zero-quota and `form-cap` behavior is unchanged.
5. On a successful provision run, the forms-provision subroutine (`.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`) prints each `info` entry in its output and execution log.
