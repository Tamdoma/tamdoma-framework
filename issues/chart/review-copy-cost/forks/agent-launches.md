# Undeclared agent launches from skills

## Question

Q1. The website reviewer launched 22 general-purpose agents and 17 background wait loops although its declared tools do not include Agent (observation 2). What stops that?

## Findings

Merged notes: slots/map-merged.md Q5; rebuttal C.

- Research: practitioner · consumer transcript (B, T:64-117, 134-301): 22 Agent calls, background until-loops; the host's blocked-sleep message suggested background until-loops (T:95).
- Research: better-than-training · write-review-copy/SKILL.md:9,13 lists no Agent; recheck-completion.ts:311,344 and hook-state-tracking.ts:1915-1918 refused the stop correctly (Explore), read 2026-11-19.
- Probe PR2 (Explore, 2026-11-19): .claude/settings.json has no PreToolUse matcher for Agent or Task; pretool-skill.ts returns early for non-Skill tools (:600); a session-to-dispatch map exists on the posttool side, resolveDispatchByAgent (hook-state-tracking.ts:1043) over SkillDispatch (hook-state-core.ts:464-476); 22 SKILL.md files are forked general-purpose agents and none lists Agent or Task or tells its model to launch agents.
- C: also a prompt line and a write-review-copy background-Bash refusal. A: the loops waited on the agents, so refusing the agents removes them; a per-skill Bash ban is a special case.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: a PreToolUse rule refuses an Agent (or Task) launch from a dispatched skill session whose SKILL.md declared tools do not list it, naming the skill and its declared tools; launches outside a skill dispatch are untouched. Deterministic, no paid run. Open for the plan: whether the pretool event carries what resolveDispatchByAgent needs; if it does not, the leaf stops and reports rather than guessing. Reason: the declared tool list is a literal contract with one right answer and covers every skill. Signposts: 3a, removing over adding.
- Rejected: prompt line only (the skill already omitted Agent and still launched); C's extra prompt line and background-Bash ban.
- Standing dissent: C (keep a prompt line so a large review does not burn turns on denials).

Correction 2026-11-19 (A's, after the final-shape check slots/final-check-B.md, final-check-C.md):

- Finding (C 1): write-review-copy is a foreground fork; `dispatch.agent_id` is bound only at worker completion (posttool-skill.ts:128,146,156), so during the run resolveDispatchByAgent (hook-state-tracking.ts:1043-1051) returns null. The rule must identify the running skill for an unbound foreground fork, from the session's open skill dispatch (`completed_at` unset); its proof covers that unbound state, not only a pre-bound agent id. Open for the plan: the exact lookup. If no hook state identifies the running skill, the leaf stops and reports; it never allows by default on a lookup it could not make.

Correction 2026-11-19 (A's, after the leaf review, slots/leaf-review-{B,C}.md): the running-skill lookup is decided, not open for the plan (B D1, C 5b). An event with no caller `agent_id` is the main thread and is allowed (main-thread events carry none, forked callers' do: pretool-bash-lease.ts:27 on main). A caller `agent_id` bound to a dispatch uses that dispatch's skill. An unbound caller `agent_id` uses the session's open dispatches with `completed_at` and `agent_id` unset whose skill is a foreground fork (`context: fork` without `background: true`, from the skill registry): one such dispatch is the running skill; none means a non-skill subagent and is allowed; more than one is refused with a reason naming them. A main-thread launch while a background batch dispatch is open is allowed (B). Reason: background batch dispatches stay open while the main thread works (parallel.md:82), so an unfiltered open-dispatch match refuses the orchestrator.

Correction 2026-11-19 (A's, after the focused check slots/leaf-final-check-{B,C}.md): skill-registry.ts is owned by this leaf: it exports foreground-fork and declared-tools reads from its frontmatter reader (C; today only `isInlineSkill` reads `context`, :482-485, and no `background` accessor exists, B). The plan confirms a background fork's dispatch is bound to its agent id while it runs; if it is not, the filter keeps background dispatches and the leaf stops and reports the ambiguity (B).

Correction 2026-11-19 (operator's words, relayed by the watch session w-framework t1xw and pasted into the door t1xr): "operator approves the planner's proposal: the filter keeps background dispatches (a background fork is unbound under claude -p), and the chart restates criterion 2 to match."

- Effect (plan.md "Proposed resolution for the chart", O1): for an unbound caller `agent_id`, the candidate set is the session's open dispatches with `completed_at` and `agent_id` unset whose skill is a fork (`context: fork`, with or without `background: true`). One is the running skill, none is a non-skill subagent and is allowed, more than one is refused naming them. In an interactive session a running background fork is bound at launch and so falls outside the set; under `claude -p` it stays unbound and is identified as the running skill. The main thread (no caller `agent_id`) stays allowed. Accepted limitation: a non-skill background subagent launched before a fork skill and still running during it is refused naming that skill. skill-registry.ts gains a fork read and a declared-tools read; no `background` accessor.

Correction 2026-11-19 (operator's words, relayed by the watch session w-framework t1xw to the door t1xr): "Operator authorizes requiring Claude Code 2.1.295 or later for live framework Skill dispatch, enforced in the existing version check in .claude/hooks/pretool/pretool-skill.ts before dispatch. Historical effort verification keeps the original 2.1.280 floor for recorded runs."

- Effect (review-B.md F2, "Operator actions"): D2's fail-closed Agent hook registration relies on the hook `onFailure: "block"` setting, which Claude Code introduced in 2.1.295. Live framework Skill dispatch now requires 2.1.295 or later, checked by pretool-skill.ts's existing host-version check before dispatch, and the refusal names 2.1.295. A 2.1.280-2.1.294 host can no longer dispatch a framework skill, so the startup and timeout fail-open that review-B found on those hosts cannot occur in a dispatched skill. Historical effort verification (effort-guard.ts grading of recorded runs' host versions) keeps `HOST_VERSION_FLOOR` 2.1.280. The existing version-floor expectations in the effort-guard and pretool-skill tests change to match (review-B "Handed to A").
