# Review A: undeclared-agent-refusal

Base: caa15235b. Reviewed head: 3569893ff. Verdict: **nits**.

## Verification

- Criteria 1-2: `akrogon run-check --name review-A-pretool-agent -- bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts` on 3569893ff gave 9 pass, 0 fail. `check review-A-pretool-agent: 0 implementation/check-review-A-pretool-agent-1795109111085-2639224.log`.
- Configured checks: the report records `verify leaf 3569893ff…: green`. The head is unchanged since that run, so A did not rerun it.
- Criterion 3: the plan's grep matches nothing. A wider grep (`subagent`, and `agent(s)` near `launch|spawn|dispatch|start|run`) found only text describing the orchestrator ("Orchestrator spawns write-agent with this skill") and two skills that say "Never use `Agent` from inside this leaf skill" (`cast-draft-changelog/SKILL.md:53`, `cast-satellite-status-report/SKILL.md:60`). No SKILL.md tells its own model to launch agents, so criterion 3 holds with no SKILL.md change.
- Test boundary: the test runs the command registered in `.claude/settings.json` as a subprocess against a seeded hook state and real registry reads. Nothing in the unit is mocked. The plan records red on main, a green run, and one red per decision violation. The report records a deliberate break on the real code (foreground-only filter, which fails the `claude -p` case).
- Test commits: the diff `caa15235b..HEAD` changes no existing test file. `pretool-agent.test.ts` is new, so no `Test-Change:` trailer is needed. No co-author lines.

## Diff against plan

- D2 `settings.json`: the entry is `Agent`, `timeout: 8`, `onFailure: "block"`, as planned.
- D3/D4: `runningDispatches` follows the decided order exactly: bound id first, then session + `completed_at` unset + `agent_id` unset + not inline. `isInlineSkill` returns false for unreadable frontmatter (`skill-registry.ts:482-485`), so an unknown fork stays a candidate and is refused at D5. `pretool-skill.ts:608-624` opens no dispatch for a skill missing from the registry, so non-framework skills (for example the akrogon lifecycle skills) can never become candidates.
- D5: `getSkillDeclaredTools` returns the union of `tools:` (string) and `allowed-tools:` (array), and null when unreadable. It is checked against the event's `toolName`.
- D6: invalid payload, and `agent_id` without `session_id`, are refused with `agent-lookup-failed`. The lookup never allows by default.
- Null checks: no dispatch writer stores `agent_id`/`completed_at` as `null` (the `agent_id: null` writes at `pretool-skill.ts:173` and `effort-evidence.ts:923` are evidence records, not dispatches), so the `=== undefined` filters are sound.
- Design exclusions are respected: no write-review-copy text, no background-Bash change, `recheck-completion.ts`, `lifecycle-posttool.ts` and the `shell-running` refusal are untouched.

## Docs

- AREA.md path listing (one command over every backticked `.claude/` path in `.claude/hooks/AREA.md`): no missing path. The file is 39 lines.
- `.claude/hooks/README.md`: the pretool tree ends in `...` and its settings example already showed a PreToolUse `Agent` matcher, which is now true. No documented behavior became wrong.

## Fixes

None.

## Nits

- N1: a foreground fork whose receipt bind was refused keeps `unbound_agent_id` with `agent_id` unset (`posttool-skill.ts:128-150`, lease-successor path). Until a stop resolves or prunes it, it stays an open unbound fork dispatch. In that window a non-skill subagent's `Agent` launch in the same session is refused naming that skill. Deferred because no traced source shows a non-skill subagent launching `Agent` in a Tamdoma session. Evidence that would promote it: a real session log with a refused `agent-launch` block-ledger line whose named dispatch carries `unbound_agent_id`. A fix would then exclude dispatches whose `unbound_agent_id` differs from the caller.
- N2: `.claude/hooks/README.md` "Adding New Hooks" step 3 says to add new hooks to `CRITICAL_HOOKS` in `tests/hook-syntax.test.ts`. `pretool/pretool-agent.ts` is not there. Deferred because `pretool-personal-browser.ts` is not listed either, and `pretool-agent.test.ts` already spawns the hook in `hooks:selftest`, so a syntax or load error fails a planned test today. Would be promoted by a hook load failure that `pretool-agent.test.ts` cannot catch.
