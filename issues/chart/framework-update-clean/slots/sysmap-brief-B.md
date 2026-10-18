# Systems opening map (slot B)

You are slot B in a chart door running under autopilot. Make your own independent territory map of all handed work below. Slot A is making its own map at the same time. You will not see it until both are done. Read only. Do not edit any repo file.

## The operator's words (verbatim, 2026-10-17)
"Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)"

## Handed work
Index: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sysmap/handed-index.md
- 29 new issues with no chart, each a mirrored report under `issues/seeds/`.
- 17 open charts, each with a Destination, INTAKE.md (full source reports), open fork files and earlier map files under `slots/`. No fork in them has been answered yet, so their forks may be reshaped, merged or split.

## Locks (decided by the operator in handed-off charts; do not reopen)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/CHART.md and its forks: a machine-read file is checked by its reader through one loader its writer's skill owns; "expected items, found none" fails; every blocking check names the defect it prevents and is retired only by the operator; admission before work keeps only identity, target, approval and state checks; widening the new rules beyond the pilot waits on an operator comparison after new-rules-pilot merges.
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/CHART.md: fakes of pinned outside tools replay real recorded answers; an unrecorded command fails.
- "Without changing the framework or breaking anything": fixes stay within today's framework design (skills, hooks, blueprints, akrogon lifecycle). No redesign of the framework itself.

## Live surface
- Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD ef896529d. Hooks under `.claude/hooks/`, orchestrator scripts under `.claude/workflow/scripts/`, skills under `.claude/skills/`.
- Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md and `learnings/history/`.
- Recent leaf history: `issues/log.jsonl`, `issues/closed/`.

## What to map
Treat the handed work as one system. Open the reports and the code they name, and cite path:line for each claim.
1. Stocks: what accumulates (for example open defects, stale files in consumer repos, unfinished dispatch records, blocked phases, operator workarounds).
2. Flows: the inflows that add to each stock and the outflows that drain it. Name the wrong inflows (defects let in) and the missing or wrong outflows (things never drained).
3. Reinforcing loops: where a defect or workaround makes more of itself.
4. Balancing loops: each check, gate or verify step that is meant to hold a stock at a target. For each, name the sensor (what it measures), the target (what it compares against) and whether the sensor reads the wrong thing or the target is wrong. Cover checks that pass when they should fail and checks that fail on correct work.
5. Root classes: group every handed issue and open chart under the fewest root classes that explain them. Mark issues that are truly one-off.
6. Destinations: propose the consolidated charts (one per destination outcome), which issues and existing charts each takes, and which existing charts should merge. Say what order the work must go in only where there is a real dependency.
7. For each proposed destination: the material forks, each with options, your pick and its reason, what each option could break or invite later over the work's lifetime, and how each pitfall is removed.
8. Questions a practitioner would ask that this map does not answer.

Keep it compact: short lines, no restating of report text.

## Return
Write to exactly this path and no other file:
/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sysmap/map-B.md

## Limits
- Never open, print, grep or list `.env` or `.env.*` files. Use `--exclude='.env*'` on any grep.
- Do not read `.spec/orchestrator`.
- Do not touch akrogon worktrees, processes or panes.
- Make no outside calls, no Cloudflare calls, start no server and make no commits.
