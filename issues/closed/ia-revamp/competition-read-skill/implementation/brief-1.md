# Brief U1: browser hook exception and reader agent

## 1. Goal

Let exactly one subagent type, `arch-competition-reader`, use the claude-in-chrome tools, and add that agent's definition. Every other subagent stays denied, including a fork that runs as `general-purpose` because the agent file was not loaded. Plan decisions D3, D4, D16 and notes N1, I1.

## 2. Acceptance criteria

Planned tests (committed by A; you never edit them) in `.claude/hooks/tests/pretool-personal-browser.test.ts`:
1. `an arch-competition-reader subagent payload passes with no decision (criterion 1)` passes: exit 0, empty stdout for `agent_type: arch-competition-reader`; deny decisions for `general-purpose`, `arch-create-ia` and a payload with no `agent_type`.
2. The six existing cases still pass (deny names rule, tool, agent id and `connectors/browser-automation`; main session passes; malformed payloads never allow).
3. `a recorded arch-competition-reader claude-in-chrome call passes ...` stays red in your worktree (it needs a live recording A makes later). Not yours to fix.
4. `.claude/agents/arch-competition-reader/agent.md` passes the frontmatter validator (`validate-yaml-frontmatter.ts`, schema `agent.schema.yaml`).
5. `default-browser-policy`, `browser-hook-registration` tests and `test:schema-version-bumps` pass.

## 3. Read first

- `.claude/hooks/pretool/pretool-personal-browser.ts` (the hook) and `.claude/hooks/tests/pretool-personal-browser.test.ts`
- `.claude/hooks/infrastructure/hook-logger.ts:150-170` (`agentId`, `agentType` parsed from the payload)
- `.claude/hooks/posttool/dispatch-costs.ts:23` (`captureHookStdin(event, raw)`, env-gated by `TAMDOMA_CAPTURE_HOOK_STDIN=1`); pattern: `.claude/hooks/posttool/posttool-failure-skill.ts:61`
- `.claude/agents/README.md`, `.claude/agents/_template/agent.md`, `.claude/schemas/agent.schema.yaml`, `.claude/hooks/validation/validate-yaml-frontmatter.ts` (how `agent.md` is validated)
- `.claude/hooks/infrastructure/browser-policy.ts:39-75` (names with a `browser` or `chrome` token are blocked; the agent name has none)
- `.claude/docs/browser-default.md:71-76, 142-149`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/hooks/pretool/pretool-personal-browser.ts`, `.claude/agents/arch-competition-reader/agent.md`, `.claude/schemas/agent.schema.yaml`, `.claude/docs/browser-default.md`. No prerequisite unit. No shared test resource.

1. Hook (D4). After the event check: `captureHookStdin('pretool-browser', data.raw)`. Then: `agentId !== null && agentType === 'arch-competition-reader'` calls `exitAllow()` (no decision output, the same pass the main session gets). Any other `agentId !== null` denies as today, with the reason extended by ` type <agentType or none>`. Update the header comment to state the one exception. Keep one named constant for the agent name.
2. Schema (N1). Add `"claude-haiku-5-5"` to the `model` enum. Bump the schema version only if `test:schema-version-bumps` demands it, and then follow what that gate requires.
3. Agent file (D3, I1). Frontmatter: `_schema_version` matching the schema, `name: arch-competition-reader`, `description` 200-600 characters (dense prose: copies Google result page links for competition research through the operator's Chrome, one search at a time, never judges results, stops at the first CAPTCHA), `tools: Read, Bash, ToolSearch, mcp__claude-in-chrome__tabs_context_mcp, mcp__claude-in-chrome__tabs_create_mcp, mcp__claude-in-chrome__browser_batch, mcp__claude-in-chrome__navigate, mcp__claude-in-chrome__javascript_tool, mcp__claude-in-chrome__tabs_close_mcp`, `model: claude-haiku-5-5`, `effort: medium`. Body, short: copy only, never analyze or rank; run only the scripts the skill names; one tab, one page at a time, exactly the step a script prints; stop at the first CAPTCHA or unusual-traffic page and never solve, retry or bypass it; never use proxies or change browser settings; never read browser profile files; visit no site other than www.google.com. Skill: `arch-extract-competition-data`.
4. Docs (D16). `.claude/docs/browser-default.md` lines 71-76 and 147-149: the deny keeps applying to every subagent except the `arch-competition-reader` agent of `arch-extract-competition-data`; a `general-purpose` fork is denied.

## 5. Do-not, reasons and exceptions

- Do not edit any test: tests are locked after planning. A planned test that looks wrong is a mismatch you return.
- Do not touch `.claude/settings.json`, the orchestrator files, the skill folder or blueprints: other units own them.
- Do not allow by tool name, session, env var or anything other than `agent_type` equal to the agent name: any wider allow lets other subagents drive the operator's personal browser.
- No fallbacks or broad try/catch.
- Change no interface named here; return a mismatch with evidence and the smallest correction. Exception: a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`.
2. Hook change; run the hook test (criterion 1-3).
3. Schema enum and agent file; validate (criterion 4).
4. Docs.
5. Run all section 7 commands.
6. Commit only owned paths: `feat: let arch-competition-reader use claude-in-chrome`.

Advisory size: 4 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u1-hook -- bun test --isolate ./.claude/hooks/tests/pretool-personal-browser.test.ts`
- `akrogon run-check --name u1-browser -- bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts ./.claude/hooks/tests/browser-hook-registration.test.ts`
- `akrogon run-check --name u1-agent -- bun -e "import {validateYamlFrontmatter} from './.claude/hooks/validation/validate-yaml-frontmatter'; import fs from 'fs'; const f='.claude/agents/arch-competition-reader/agent.md'; const r=validateYamlFrontmatter(f, fs.readFileSync(f,'utf8')); console.log(r); process.exit(r.allowed?0:1)"`
- `akrogon run-check --name u1-schema-bumps -- bun run test:schema-version-bumps`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Done when criteria 1, 2, 4, 5 pass and one commit holds only owned paths. Paste each `check <label>: <exit> <path>` line with a short excerpt; read logs with `akrogon log <path>`. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
