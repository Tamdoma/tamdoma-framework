# Brief: undeclared-agent-refusal

## What

A PreToolUse hook refuses an `Agent` launch made inside a dispatched skill whose SKILL.md declared tools (`tools:` / `allowed-tools:`) do not list `Agent`, with a reason naming the skill and its declared tools. It finds the running skill from the caller's `agent_id`: none means the main thread (allowed); one bound to a dispatch uses that dispatch; an unbound one uses the session's single open fork dispatch (`context: fork`, foreground or background) with no agent id yet, allows when there is none, and refuses naming them when there are several. Under `claude -p` a running background fork stays unbound, so it is found this way; interactively it is bound at launch. Launches from a skill that lists `Agent` are untouched.

## Why

The website reviewer, which declares no Agent tool, launched 22 general-purpose agents and left 17 background wait loops for them; `recheck-completion.ts` refused the phase until they were stopped by hand (Tamdoma/tamdoma-framework#729, observation 2). No hook sees an Agent call before it runs (.claude/settings.json PreToolUse matchers).

## Done-criteria

1. At the registered hook command, fed a PreToolUse `Agent` event from a session running a foreground forked write-review-copy dispatch whose agent id is not yet bound, the launch is refused with a reason naming write-review-copy and its declared tools. Proof: the leaf's own hook test, red first on main.
2. The same event from a running skill whose declared tools list `Agent` is allowed; a main-thread `Agent` event (no caller agent id) while a background batch dispatch is open is allowed; an event from a non-skill subagent while only bound background dispatches are open (the interactive state) is allowed; an event with an unbound caller id while one unbound background fork dispatch of a skill whose declared tools omit `Agent` is open (the `claude -p` state) is refused naming that skill. Proof: same test.
3. Every SKILL.md on the branch that tells its model to launch agents lists `Agent` in its declared tools. Read by the reviewing seat from the plan's grep.
4. A live framework Skill dispatch from a session whose Claude Code version is below 2.1.295 is refused before dispatch with a reason naming 2.1.295; on 2.1.295 or later dispatch proceeds as before; historical effort verification still accepts recorded runs from 2.1.280. Proof: the leaf's own hook tests at the pretool-skill and effort-guard boundaries. (Operator correction 2026-11-19, relayed by w-framework.)
