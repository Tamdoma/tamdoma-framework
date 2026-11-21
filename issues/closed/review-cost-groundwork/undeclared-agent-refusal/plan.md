# Plan: undeclared-agent-refusal

Base: `AKROGON_BASE` 7556d9d9b. Test commit: ca54a883a. Run: serial-solo (one unit), so A implements with no workers.

## History

Pass 1 (2026-11-19) stopped on F1: a background fork's dispatch is bound while it runs only in interactive sessions. Under `claude -p` it stays unbound until the worker ends (`issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md` Run A vs Run A2). The operator approved O1 (keep background dispatches in the candidate set), and the chart restated the brief and criterion 2. This pass plans on that design.

Note for review: the design's "Leaf architecture" paragraph still describes the foreground-only filter and a foreground-fork read. The later operator correction (O1) replaces it and wins. This plan follows O1.

## Read-first

- `docs/reference-index.md`, `.claude/hooks/AREA.md`
- `.claude/settings.json` PreToolUse entries (the Skill entry is the pattern for `timeout: 8, onFailure: "block"`)
- `.claude/hooks/pretool/pretool-bash-lease.ts` (small pretool entry, `exitBlock` record)
- `.claude/hooks/pretool/pretool-personal-browser.ts` (`readRequiredHookStdinJson` use)
- `.claude/hooks/infrastructure/hook-logger.ts:140-200,222,256-270`
- `.claude/hooks/infrastructure/block-ledger.ts:13-17` (`HookBlockRecord`)
- `.claude/hooks/infrastructure/hook-state-core.ts:464-520,861` (`SkillDispatch`, `readHookState`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts:1043-1051` (`resolveDispatchByAgent`)
- `.claude/hooks/infrastructure/skill-registry.ts:84,424-485` (`SKILL_NAME_PATTERN`, `readSkillFrontmatter`, `isInlineSkill`)
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (spawned hooks inherit `TAMDOMA_TEST_SPEC_ROOT`)
- `learnings/LESSONS.md` lines 51, 88 and their history files

## Decisions

- D1: the PreToolUse event carries what the lookup needs. `hook-logger.ts:162` parses `agent_id` into `agentId` and `session_id` into `sessionId`. Main-thread events carry no `agent_id` (`pretool-bash-lease.ts:27`). Tool name on this host is `Agent` (`.claude/hooks/tests/fixtures/fork-terminal-stop/events-p11.jsonl` line 2).
- D2: new entry point `.claude/hooks/pretool/pretool-agent.ts`. One new PreToolUse entry in `.claude/settings.json`: `matcher: "Agent"`, command `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-agent.ts"`, `timeout: 8`, `onFailure: "block"`. No `Task` matcher, because this host emits `Agent`. `onFailure: "block"` means a hook crash refuses the launch instead of allowing it.
- D3: lookup order. No `agentId` → allow. Otherwise `resolveDispatchByAgent(sessionId, agentId)`. If found, that dispatch is the running skill. If not, the candidates are the session's `skill_dispatches` with `completed_at` unset, `agent_id` unset and `!isInlineSkill(skill)`. Zero candidates → allow. More than one → refuse, naming each skill. Exactly one → that dispatch is the running skill.
- D4: the fork read reuses the existing `isInlineSkill` (`skill-registry.ts:482`). It already returns false for unreadable frontmatter, so an unreadable skill stays a candidate and is refused at D5 instead of being allowed. No new fork accessor and no `background` accessor. This meets the design's "fork read" and "no `background` accessor" lines with no added code.
- D5: new export `getSkillDeclaredTools(skillName): string[] | null` in `skill-registry.ts`, built on `readSkillFrontmatter`. It returns the union of `tools:` (comma string) and `allowed-tools:` (array), and null when the frontmatter is unreadable. The hook refuses when the result is null or does not include the event's `toolName`. The reason names the skill and the declared tools joined with `", "`.
- D6: refusal uses `exitBlock` (exit 2, stderr reason, block-ledger line) with `rule: 'agent-launch'`. Codes: `undeclared-agent` with `skill` set, `ambiguous-running-skill` with `skill: null`. A payload that fails `readRequiredHookStdinJson`, or one carrying `agent_id` without `session_id`, is refused through `exitBlock` with code `agent-lookup-failed`. The lookup could not be made, so it is never allowed.
- D7: criterion 3 needs no SKILL.md edit. The grep finds no SKILL.md that tells its model to launch agents (see Criterion 3).
- D8: accepted limitation (design). A non-skill background subagent launched before a fork skill and still running during it is refused, naming that skill. A corrupted hook-state file reads as empty (`hook-state-core.ts:918`), so the hook allows. That path is upstream and unchanged.

## Wave 1 (serial-solo)

U1. Owns `.claude/hooks/pretool/pretool-agent.ts` (new), `.claude/hooks/infrastructure/skill-registry.ts` (D5 export), `.claude/settings.json` (D2 entry). Shared test resource: none (temp roots). Depends on: nothing.

Docs: `.claude/hooks/AREA.md` gets one line naming `pretool/pretool-agent.ts` as the PreToolUse Agent refusal for fork skills whose declared tools omit Agent. No other agent or human doc is affected.

## Criteria, observations, proofs

Test: `.claude/hooks/tests/pretool-agent.test.ts` (commit ca54a883a). It reads the `Agent` PreToolUse command from `.claude/settings.json` and runs it through `sh -c` in a temp project root. That root holds the real `write-review-copy/SKILL.md`, fixture skills (`test-agent-fork-fixture` listing Agent, `test-batch-worker-fixture` with `background: true` and `allowed-tools: [Read, Write, Bash]`, `test-other-fork-fixture`, `test-inline-fixture`) and a seeded `.spec/orchestrator/.hook-state.json`. Boundary: the registered hook command. Size: seconds. Rerun trigger: any change to the owned paths, `hook-logger.ts`, `hook-state-core.ts`, `hook-state-tracking.ts` or the `write-review-copy` frontmatter.

Proof command for criteria 1 and 2: `akrogon run-check --name pretool-agent -- bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts`. Also `checks.cheap` (typecheck, lint) at implement end. The test file is under `./.claude/hooks/tests`, so `hooks:selftest` runs it too.

Red on main (missing behavior): `check pretool-agent-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-cost-groundwork/undeclared-agent-refusal/implementation/check-pretool-agent-red-1795108855413-2436035.log`. All 9 cases fail with "exactly one PreToolUse entry selects Agent, Expected 1, Received 0".

Harness sanity: a throwaway build of D2-D6 (discarded before the test commit) passed all 9 cases. `check pretool-agent-scratch-green: 0 .../implementation/check-pretool-agent-scratch-green-1795108827788-2408724.log`.

### Criterion 1

Before: no PreToolUse hook sees `Agent`, so the launch runs. After: exit 2, stderr names `write-review-copy` and `Read, Write, Edit, Glob, Grep, Bash`. Failure caught: the reviewer launching undeclared agents (#729). Case: "criterion 1: unbound foreground write-review-copy fork...".

### Criterion 2

| Condition | Decision | Case | Red under a deliberate violation (scratch build, discarded) |
|---|---|---|---|
| Skill listing Agent is allowed | D5 | "a running fork skill whose declared tools list Agent" | (on main: red, no entry) |
| Main thread allowed while a background batch is open | D3 no-agentId check | "a main-thread launch..." (seeded batch is unbound, the strictest state) | violation-no-main-thread-check: 1 `.../check-violation-no-main-thread-check-1795108843499-2422406.log` |
| Non-skill subagent allowed while only bound background dispatches are open | D3 `agent_id` unset | "a non-skill subagent while only bound background..." | violation-bound-not-excluded: 1 `.../check-violation-bound-not-excluded-1795108844197-2423196.log` |
| Unbound caller with one unbound background fork omitting Agent is refused naming it (`-p`) | D3/D4 keep background | "an unbound caller while one unbound background fork..." | violation-foreground-only: 1 `.../check-violation-foreground-only-1795108842724-2421504.log` |

### Brief "What" conditions (same test)

| Condition | Decision | Case | Red under violation |
|---|---|---|---|
| Bound caller uses its dispatch | D3 | "a caller bound to a dispatch uses that dispatch skill" | violation-bound-lookup-skipped: 1 `.../check-violation-bound-lookup-skipped-1795108847589-2427075.log` |
| Several candidates refused naming them | D3 | "several unbound open fork dispatches..." | violation-several-allowed: 1 `.../check-violation-several-allowed-1795108847044-2426103.log` |
| Completed dispatch is not running | D3 `completed_at` | "completed, other-session and inline..." | violation-completed-not-excluded: 1 `.../check-violation-completed-not-excluded-1795108844837-2424000.log` |
| Other session's dispatch is not running | D3 session filter | same | violation-session-not-filtered: 1 `.../check-violation-session-not-filtered-1795108845545-2424670.log` |
| Inline skill dispatch is not a fork | D4 | same | violation-inline-not-excluded: 1 `.../check-violation-inline-not-excluded-1795108846228-2425334.log` |
| Hook crash refuses | D2 `onFailure` | "the Agent PreToolUse entry fails closed" | (on main: red, no entry) |

All logs are under `implementation/`. Each violation failed exactly its intended case (8 pass, 1 fail).

Traced: the hook keeps no state across calls. Each event reads hook state once with `readHookState(true)`, so no value goes stale between calls.

### Criterion 3

Command (read by the reviewing seat): `grep -rniE "agent tool|subagent_type|launch(es)? (an? |one |parallel |several )?(sub)?agents?|spawn(s)? (an? |parallel )?(sub)?agents?|task tool|run_in_background" .claude/skills/*/SKILL.md`. On 7556d9d9b it matched nothing. No SKILL.md declares `Agent` either. Implement reruns it at the end and records the output in `implementation/report.md`.

## Gaps

- No live capture of a PreToolUse `Agent` event from inside a forked skill (readiness.yaml limits). The test feeds the field shape that shipped hooks parse.
- No model stage, paid call or credential. `akrogon status` shows no `Missing:` lines.

## Implementation notes

2026-11-19 (check.fix, review-B F2). Refines D2 and D6. The host floor stays at `HOST_VERSION_FLOOR` 2.1.280 (`effort-guard.ts:10`). Raising it to 2.1.295 is a framework-wide host contract change outside this leaf's owned surfaces. Hosts 2.1.280-2.1.294 ignore `onFailure: "block"`, so the hook fails closed on its own for every error its own code can raise. The lookup modules (`hook-state-core`, `hook-state-tracking`, `skill-registry`) are imported inside `main`, and a rejected `main` is refused with `agent-lookup-failed`. `hook-logger` stays a static import because it loads only Node built-ins (`block-ledger.ts:6-8`). Still open on 2.1.280-2.1.294: a hook timeout or a hook that cannot start (no `bun`). Only the host's `onFailure` handles those. The existing Skill and Chrome PreToolUse entries have the same gap.

2026-11-19 (check.repair, operator correction in design and brief criterion 4). Require 2.1.295 at the existing live Skill version check before dispatch, use that floor in its refusal, and keep 2.1.280 for recorded effort verification. Prove the live cutoff in `pretool-skill.test.ts` and the historical cutoff in `effort-guard.test.ts` through `akrogon run-check --name live-skill-floor -- bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/effort-guard.test.ts`.
