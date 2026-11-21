# Design: undeclared-agent-refusal

## Binding decisions, verbatim

Copied from the chart `issues/chart/review-copy-cost/`. A's picks are A's under the operator's full-autopilot grant (operator door message 2026-11-19), never operator words. #729 has no operator decision section.

### Undeclared agent launches from skills (forks/agent-launches.md, Taken)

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

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped. Reason: locks are operator answers; whole consumer patches carry stale hunks (C).
- 3a at the point the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on. Reason: removing over adding; standing-design script-check line.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf. Reason: price and speed.
- 5a one leaf per independently checkable outcome; blocked-by only where a leaf consumes another's output.
- 6a consumer repos are read as evidence and never edited.
- 7a #734 lands verbatim; #729's pin-test removals are a fork in review-copy-cost, blocked by the #734 leaf where they share files.

Hard limits: no edit in any consumer repo; no live mutating outside call; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: repeat-decider, review-pin, pin-tests, review-process, writer-outcomes, ledger-order (other leaves). Any prompt line in write-review-copy and any background-Bash ban (not taken).

Correction 2026-11-19 (operator's words, relayed by the watch session w-framework t1xw to the door t1xr): "Operator authorizes requiring Claude Code 2.1.295 or later for live framework Skill dispatch, enforced in the existing version check in .claude/hooks/pretool/pretool-skill.ts before dispatch. Historical effort verification keeps the original 2.1.280 floor for recorded runs."

- Effect (review-B.md F2, "Operator actions"): D2's fail-closed Agent hook registration relies on the hook `onFailure: "block"` setting, which Claude Code introduced in 2.1.295. Live framework Skill dispatch now requires 2.1.295 or later, checked by pretool-skill.ts's existing host-version check before dispatch, and the refusal names 2.1.295. A 2.1.280-2.1.294 host can no longer dispatch a framework skill, so the startup and timeout fail-open that review-B found on those hosts cannot occur in a dispatched skill. Historical effort verification (effort-guard.ts grading of recorded runs' host versions) keeps `HOST_VERSION_FLOOR` 2.1.280. The existing version-floor expectations in the effort-guard and pretool-skill tests change to match (review-B "Handed to A").

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the declared tool list is a literal contract with one right answer, so a red-first test at the hook boundary proves the refusal. No model stage, no paid call.

## Held disagreements

- not a decision, the decision stands. Against forks/agent-launches.md Taken a. C: also add a one-line prohibition in write-review-copy so a large review does not spend turns on denials. State: settled by A's pick, C's dissent standing.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/skill-registry.ts` (new exported reads), `.claude/hooks/pretool/pretool-skill.ts` (its existing host-version check requires 2.1.295 for live dispatch and its refusal text names 2.1.295), `.claude/hooks/infrastructure/effort-guard.ts` (a live-dispatch floor of 2.1.295 beside `HOST_VERSION_FLOOR`, which stays 2.1.280 for recorded runs; Open for the plan: the exact form), the existing version-floor expectations in the effort-guard and pretool-skill tests (operator correction 2026-11-19), `.claude/settings.json` (a PreToolUse matcher for `Agent`; also `Task` if this host's harness emits it), the PreToolUse hook it runs (new or an existing pretool entry point; the plan picks per the hooks' layout), and its test.

Running-skill lookup: `resolveDispatchByAgent` (hook-state-tracking.ts:1043-1051) over `SkillDispatch` (hook-state-core.ts:464-476) works only once `dispatch.agent_id` is bound, which for a foreground fork happens at completion (posttool-skill.ts:128,146,156; C). Decided lookup (forks/agent-launches.md, leaf-review correction): no caller `agent_id` is the main thread (main-thread events carry none, forked callers' do: pretool-bash-lease.ts:27, pretool-skill.ts reads `raw.agent_id ?? raw.agentId`); a bound caller id uses its dispatch; an unbound caller id uses the open dispatches with `completed_at` and `agent_id` unset whose skill is a foreground fork per the skill registry; one is the running skill, none is a non-skill subagent (allowed), several are refused naming them. Background batch dispatches stay open while the main thread works (parallel.md:82), which is why they are filtered out (B). `.claude/hooks/infrastructure/skill-registry.ts` gains exported foreground-fork and declared-tools reads from its frontmatter reader (C). The plan confirms a background fork's dispatch is bound while it runs; if it is not, the filter keeps background dispatches and the leaf stops and reports the ambiguity; it never allows by default on a lookup it could not make (B).

Unchanged: recheck-completion.ts and hook-state-tracking.ts `shell-running` refusal (worked as intended); PostToolUse Agent recording (lifecycle-posttool.ts).

Exclusions: background Bash; write-review-copy text.

