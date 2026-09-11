# Seeded Issue

## Observed Behavior

The orchestrator session was the single largest token consumer of the day, larger than all 25 worker runs combined on cache reads:

| | turns | cache_read | cache_create | output | max context |
|---|---|---|---|---|---|
| orchestrator (one session) | 638 | 84.7M | 1.25M | 603k | 217k |
| all 25 worker runs | 1,289 | 120.3M | 11.8M | 917k | 222k |

Turns per hour (UTC): 10h 39, 11h 78, 12h 260, 13h 39, 14h 223, 15h 19. The two peaks are the hook-debugging stretches, not client work.

The orchestrator transcript contains 55 error tool results. Blocks by type, counted in the transcript:

| block | count |
|---|---|
| `orchestrator-write` (cannot write to skill output path) | 44 |
| `state.md requires YAML frontmatter` | 22 |
| `handoff-invalid` | 16 |
| `pretool-write-error` (Edit reconstruction) | 14 |
| `pending-log` | 10 |
| `spec-bash-write-unresolved` | 6 |
| `subagent-skill-bypass` | 4 |
| `browser-path-policy` | 4 |
| `spawn-duplicate-handoff`, `resume-dispatch`, `user-phase-write`, `yaml-schema-load` | 2 each |

Each block cost at least one retry turn at 150k to 217k context. Every hook fix cycle (read hook source, edit, run tests, sync to framework, write learnings) ran inside the orchestrator context too, so the client-work context and the framework-debugging context were the same window. The session was compacted once and reached 217k.

Worker runs that were killed or halted and re-dispatched with a new handoff id (wireframing r1 to r5, seo-planning r1 and r2, content-writing-prep r1 and r2) each cost a full context reload. See `learnings/2026-09-08-session-learnings.md` L5 and L10.

## Expected Behavior

Orchestrator turns are short dispatch and verification steps. Hook failures do not surface in the orchestrator's context at all, or fail once before any spawn.

## Where It Happened

Consumer project D & R Maintenance, session `ad2df127`, whole day.

## Reproduction Context

Run a full blueprint day on Claude Code 2.1.263 with the current hooks and count `is_error` tool results in the session JSONL.

## Urgency

High. Operator statement: "I'll spend the entire subscription if it continues like that."

## Grounding Anchors

- `issues/open/2026-09-08/learnings/analytics/agent-runs.tsv` — `orchestrator` row
- `issues/open/2026-09-08/learnings/2026-09-08-session-learnings.md` — L1 to L19
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `orchestrator-write`
- `.claude/hooks/index.ts` — Edit reconstruction (`pretool-write-error`)
