# Brief 1: capture path + measurement harness

## 1. Goal

Land the env-gated raw `tool_response` capture in `posttool-skill.ts` (plan D1), then use it in a real scratch consumer project to capture three real forked Skill dispatches and decide usability (plan D2, D9). Leaf plan: `../plan.md`.

## 2. Acceptance criteria

1. `TAMDOMA_CAPTURE_SKILL_RESPONSE=1` + a Skill PostToolUse event writes the complete raw `tool_response` JSON to `.temp/skill-response-capture/<tool_use_id>.json` under the project root; flag unset or `tool_response` absent → no file; hook still exits 0.
2. Capture failure (e.g. unwritable dir) emits `WARN capture-failed` and does not block the hook.
3. A scratch consumer project at `.temp/cost-measure/` (worktree, gitignored) with the framework `.claude/` tree and `settings.json` hooks installed, initialized by `admin-project-init`, produces ≥3 captured files from real `claude` dispatches: one success, one HALT, one repeat of the same handoff.
4. Report at `<leaf>/implementation/report.md` (registered checkout `/home/ivan/Work/infra/tamdoma/framework/issues/open/run-cost-record/skill-response-cost-log/`, NOT the worktree) contains: the three captured JSON files copied to `<leaf>/implementation/captures/`, a table of every key path and value type per file, the coverage label (`whole-dispatch` | `single-request` | `unknown`) for each observed numeric token count justified against the session's visible counters, the harness project path, and the session id.
5. A usability verdict line in the report: `usable` if any numeric token count (input/output/cache read/cache create) exists at any depth, else `not usable` with the captured keys as evidence.
6. `bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts` still exits 0 (capture must not disturb existing behavior).

## 3. Read-first

- `.claude/hooks/posttool/posttool-skill.ts` — `main` at `:464`, Skill gate at `:471`
- `.claude/hooks/infrastructure/hook-logger.ts` — `raw` envelope at `:153`, `emit`
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveInRepo` (`:84`), `CLAUDE_PROJECT_DIR` root detection
- `.claude/hooks/tests/posttool-skill.test.ts` — spawn pattern
- `.claude/skills/admin-project-init/SKILL.md` — what the scratch init does
- `.claude/settings.json` — PostToolUse Skill hook block (`:120-129`)
- `../plan.md` D1, D2, D9
- This skill folder's `ponytail.md`

## 4. Change list and interfaces

- New `.claude/hooks/posttool/dispatch-costs.ts`: export `captureSkillResponse(raw: Record<string, unknown>): void`. Behavior: return early unless `process.env.TAMDOMA_CAPTURE_SKILL_RESPONSE === '1'` and `raw.tool_response !== undefined`; filename = `raw.tool_use_id` when a non-empty string else `no-id-<ISO>`; write `JSON.stringify(raw.tool_response, null, 2)` to `resolveInRepo('.temp/skill-response-capture/<name>.json')` (mkdir recursive); wrap the write in a narrow try/catch → `emit('WARN', 'capture-failed', ...)`.
- `.claude/hooks/posttool/posttool-skill.ts`: in `main`, after the `toolName !== 'Skill'` early-exit, call `captureSkillResponse(hookData.raw)`. One import line added.
- Scratch project `.temp/cost-measure/`: `CLAUDE.md` (minimal), copy of worktree `.claude/`, `settings.json` with the PostToolUse Skill hook (copy the framework's; if other hook entries break the run, trim to only the Skill matcher and note it in the report).
- Handoff fixture for the success/repeat dispatches: `.spec/orchestrator/handoffs/measure.json` with `$schema: handoff-v1`, `id: 'measure-run'`, `mode: 'direct'`, `skill: <chosen skill>`, `inputs: {}`, `outputs: { log_path: '.spec/orchestrator/logs/measure-log/run.md' }`, `user_confirmation: { proceed: true }` — mirror the test fixture shape.

## 5. Do-not

- Do not use `emit` for the payload (260-char truncation).
- Do not capture non-Skill tools or when the flag is unset.
- Do not write anything under the worktree `issues/` tree; report and captures go to the registered checkout path above.
- Do not commit; B commits.
- Do not implement the append path — that is brief-2, gated on your verdict.
- Do not fake the dispatches: they must be real `claude` runs with the real hook. If `claude` cannot dispatch a Skill in the scratch project, return a mismatch with the exact error.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Write `dispatch-costs.ts` + wire the call in `posttool-skill.ts` (criteria 1–2). Sanity: `bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts` green (criterion 6).
2. Build `.temp/cost-measure/` scratch project (criterion 3).
3. Run `cd .temp/cost-measure && TAMDOMA_CAPTURE_SKILL_RESPONSE=1 claude -p "<prompt>" --dangerously-skip-permissions` three times: (a) invoke `admin-project-init` (success), (b) invoke a skill that HALTs (e.g. a skill with required inputs and no handoff — pick one from the copied `.claude/skills/` that documents `HALT: MISSING_INPUT`), (c) invoke the same skill+handoff as a repeat. If a single `claude -p` run can dispatch all three sequentially, one session is fine — record that session id.
4. Inspect `.temp/cost-measure/.temp/skill-response-capture/*.json`; copy to `<leaf>/implementation/captures/`; build the key-path/type table; label coverage by comparing against the session's reported token counters (criterion 4).
5. Write the verdict line (criterion 5) and fill the report fill-in lines below.

Advisory size: ~3 files + harness, under 40 turns.

## 7. Commands

- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec bun run hooks:parity && bun run contracts:verify`
- `bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts`

## 8. Done-when, evidence and report

All six criteria verified with pasted command output; captured files present in `<leaf>/implementation/captures/`; verdict stated. Report lives at `<leaf>/implementation/report.md` in the registered checkout.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
