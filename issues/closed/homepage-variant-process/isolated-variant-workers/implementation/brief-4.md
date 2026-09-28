# Brief 4: Hook enforcement + tests

## 1. Goal

Land plan D8, D9, D10. After this, `variant-builder-no-browser` blocks Bash/browser for variant-batch agents (bound + pending-unbound window) with `agentId` plumbing, and both hook test files pass.

## 2. Numbered acceptance criteria

1. `EnforcementContext` gains `agentId?: string`; both pretools pass stdin `agentId` into `runEnforcement`; rule reads `context.agentId` only (plan A11).
2. New rule `variant-builder-no-browser` blocks `Bash` + `mcp__claude-in-chrome__*` for bound `design-variant-batch` agents and for unbound agents while a claimed-unbound variant-batch slot dispatch exists in the session; block message names the pending dispatch; registered in `RULE_PRIORITIES` critical block (plan A10).
3. Hook stdin test feeds real JSON through both entry points: bound variant-batch blocked (Bash + navigate), post-claim/pre-bind child blocked, bound `design-compose-batch` allowed, main session allowed, unbound-no-pending allowed (plan A12).
4. New `tests/direct-variant-route.test.ts` builds 4 direct-mode handoffs from the fixture, `validateParallelExecution` accepts prep+batch, and every stage renders via inject-context (plan A15).

## 3. Read-first list

- `.claude/hooks/types/index.ts`
- `.claude/hooks/pretool/pretool-bash-astro-init.ts`
- `.claude/hooks/pretool/pretool-web-surface.ts`
- `.claude/hooks/infrastructure/enforcement/engine.ts`
- `.claude/hooks/infrastructure/hook-state-tracking.ts`
- `.claude/hooks/tests/harness/run-hook.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files:
- EDIT `.claude/hooks/types/index.ts` (75-79), `.claude/hooks/pretool/pretool-bash-astro-init.ts` (133-144), `.claude/hooks/pretool/pretool-web-surface.ts` (22-29).
- NEW `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts`.
- EDIT `.claude/hooks/infrastructure/enforcement/engine.ts` RULE_PRIORITIES.
- NEW hook stdin test + NEW `.claude/hooks/tests/direct-variant-route.test.ts`.
- REGEN `.claude/hooks/checksums.json` only if `hooks:verify` requires it, as the last hook-tree write.

Signatures: `resolveDispatchByAgent(sessionId, agentId)`, `resolveDispatchIdentity(sessionId, invokedSkill)`, `claimSlotDispatch({session_id, slot, worker, handoff_path})`; stdin already parses `agentId` in `hook-logger.ts`. Rule order: bound dispatch first, then session claimed-unbound slot scan. `appliesTo` covers `Bash` + `mcp__claude-in-chrome__` prefix, phase pre.

## 5. Do-not, reasons and exceptions

- Do not read `invocation.raw` for identity: it holds tool input, not the hook envelope (brief K2/K3); exception is a revised brief.
- Do not block `design-compose-batch`, main session, or unbound-no-pending agents: over-blocking breaks sibling flows; exception is a revised brief.
- Do not touch batch/skill/blueprint/workflow files: other briefs own them; return mismatch on overlap.
- Do not hand-edit `checksums.json`: regenerate via script only; exception is a revised brief.
- Restated: exclusions protect correct identity source and sibling flows; only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Plumbing (criterion 1): add `agentId` type + pass stdin value in both pretools. Derive the stdin-shape check first (feed JSON with `agentId`, confirm it reaches context = red→green).
2. Rule (criterion 2): write rule + register priority. Verify bound-block and pending-window-block logic in-process before the full test.
3. Hook stdin test (criterion 3): write the 5-case test through both entry points. Show fail-first (e.g. unbound-pending allowed before rule = red), then green.
4. Direct-route test (criterion 4): build planner + 3 slot + finalize + rendered-variants handoffs from the brief-1 fixture; assert parallel validation + renders. Note: `rendered-variants` final shape belongs to sibling `rendered-variant-review`; render what exists today and record any sibling-shaped assertion as limitation.
5. Run section 7 command. Do not run the full suite.

Advisory size: about 6 files + 2 tests, under 32 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=15e2c8d1606893a8acaddf89889e115f0f70b4e2`. Run from the worktree root. No full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 pass with pasted test output. Record any `rendered-variants` sibling dependency as a known limitation, not a failure.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
