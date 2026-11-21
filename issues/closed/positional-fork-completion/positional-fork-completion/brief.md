# Brief: positional-fork-completion

## What

In `.claude/hooks/posttool/skill-completion.ts`, the final NO_LOG arm for "skill output and handoff name no log path" applies only to handoff skills and unknown skills. A positional skill (`argument-kind: positional`) that names no log passes completion when no failure class fired: no context-delivery failure, no skill failure, no `HALT:` line, no failed status, no failed or unrun gate, and effort verified. A positional run that names a `Log:` path is still read and judged as today.

## Why

#738: `/admin-activate-partner netreachconsulting` wrote `partner.yaml` correctly and was then blocked NO_LOG. All 14 forked positional skills (admin-activate-partner, admin-activate-workspace, the admin-satellite-* family) have no handoff, so no log path, and `validate-log-route.ts:98-105` refuses any log they could write. Every such run blocks.

## Done-criteria

1. A forked positional skill completion with no log path and no failure signal returns `passed`, and its notice contains neither `blocked` nor `NO_LOG` (red before the change).
2. A positional completion whose output carries a `HALT:` line (through terminalEvidence, as SubagentStop passes it), a failed status or a skill failure still returns `blocked` with that code; where a positional completion holds a dispatch record, unverified effort still returns `blocked: EFFORT_UNVERIFIED`. (A,B)
3. A handoff skill with no log path, and an unknown skill, still return `blocked: NO_LOG`.
4. A positional completion that returns `Log: <path>` to a FAILED log still returns `blocked: LOG_RESULT_FAILED`.
5. A positional fork stopped by TaskStop returns `blocked`, not `passed`. (A,C)
