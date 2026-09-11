# Seeded Issue

## Observed Behavior

After any Agent spawn, the pending-log gate blocked every further spawn with `pending-log: Read pending logs before invoking more Tasks`, and reading the log with the Read tool did not clear it. `setPendingLogRead` stores the framework-style key (`/.spec/workspaces/...`) while the Read tool reports an absolute filesystem path. `findMatchingPendingLogPath` ran both through `normalizePath` from `repo-paths`, which only normalizes separators, so the strings never matched. The orchestrator had to hand-edit `.hook-state.json` to continue.

## Expected Behavior

Reading the pending log through the Read tool clears the gate, whatever path form either side uses.

## Where It Happened

Consumer project, every spawn after the first in phases wireframing, seo-planning, and content-writing-prep.

## Reproduction Context

Spawn a handoff, let the worker return, then Read the log path with the Read tool. The gate stays armed. Recurs on every spawn.

## Urgency

Fixed. Commit on main adds a repo-relative key helper in `hook-state-tracking.ts` that maps `/.spec/...`, `<repo>/.spec/...`, and the test spec root to `.spec/...` before comparing, with a regression test in `test-workspace-state-scoping.ts`. Related pattern: `validate-orchestrator-work.ts` has its own private normalizer that does the same mapping. Two copies of the same path logic now exist.

## Recommended Direction

Export one repo-relative normalizer from `infrastructure/paths.ts` and use it in both `hook-state-tracking.ts` and `validate-orchestrator-work.ts`. Delete the private copies. Consider this in the async-agent restructure, since pending-log state is one of the items set at launch instead of completion.

## Grounding Anchors

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `repoRelativeKey`, `findMatchingPendingLogPath`, `setPendingLogRead`
- `.claude/hooks/validation/validate-orchestrator-work.ts` — private `normalizePath` with the same mapping
- `.claude/hooks/posttool/posttool-read.ts` — the only caller that clears pending logs
