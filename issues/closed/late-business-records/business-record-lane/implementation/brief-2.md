# Brief 2 — Lane admission and the create-only write gate (wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/business-record-lane-u3` (detached at lane HEAD; install deps first: `bun install --frozen-lockfile --backend=copyfile`).

## 1. Goal

Make the business write gate honor the lane window's create-only authority and let `admin-add-business-records` handoffs declare any exact business path. Plan decisions D1, D2, D3, D9.

## 2. Numbered acceptance criteria

All in `.claude/hooks/tests/business-record-lane.test.ts` against this worktree's code:

1. "lane business path is declared for the lane skill" — `classifyDeclaredBusinessPath('/.spec/shared/business/korvat/team/overview.md', null, 'admin-add-business-records')` returns `'declared'` inside the gate context.
2. "lane path stays invalid for other skills" — same call with a non-lane skill and null produces still returns `'invalid'` (root-relative non-declared is invalid), and with `test-business-research` produces a `team/**` path returns `'undeclared'`.
3. "other skills keep exact-produces admission for business_paths" — `validateHandoffSchema` on a lane handoff passes `business_paths`; on `test-business-research` with an unproduced path errors `handoff-business-path-undeclared`; on `write-research-voc` with an invalid path errors `handoff-business-path-invalid`.
4. "create-only lane" — real `index.ts` PreToolUse: lane window open → Write to a missing declared path exits 0; Write to an EXISTING declared path exits 2 `user-phase-write`; Edit to a declared path exits 2; Write to an undeclared sibling exits 2; Write to `from-client/` exits 2 `business-path-from-client`.
5. "lane paths do not pass to main-session writes" — same write with `agent_id` unset exits 2.
6. "window closes when dispatch ends" — after the lane posttool completes, the same Write exits 2 (stale window).
7. "exact producer still overwrites its own file" — `write-research-voc` window open → Write to an existing produced path exits 0.

You write and edit no test file. A planned test red for a reason outside this brief is a mismatch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/infrastructure/hook-state-core.ts` — `DeclaredOutputWindow` interface (~line 200).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `buildDeclaredOutputAuthority` (:162), `matchDeclaredBusinessOutput` (:1696), `DeclaredOutputAuthority` type (:120), and where the window Pick is declared (~:176).
- `.claude/hooks/infrastructure/hook-state.ts` — re-export lists (add `matchCreateOnlyBusinessOutput`).
- `.claude/hooks/validation/business-write-gate.ts` — `classifyDeclaredBusinessPath` (:233), `isDeclaredBusinessFile` (:268), `decideBusinessWrite` (:300), the intake-context branch block (:331-357), the exact-produce match (:382).
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateBusinessPaths` (:1173) and the `validateArrayInput` loop calling `classifyDeclaredBusinessPath` (inside `validateBusinessPaths`).
- `.claude/hooks/pretool/declared-output-window.ts` — `workIdentityFor` (:21).
- `.claude/hooks/index.ts` — `businessReadDecision` (~:118) and `decideBusinessWrite` call site (~:136).
- `.claude/hooks/tests/business-record-lane.test.ts` — the assertions.
- `.claude/skills/admin-add-business-records/SKILL.md` — landed, use for context.

## 4. Change list and needed interfaces

Owned paths: `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state.ts`, `business-write-gate.ts`, `validate-handoff-schema.ts`. Shared test resource: none (P1 already landed).

Changes:

1. `hook-state-core.ts`:
   - Add exported const `BUSINESS_RECORD_LANE_SKILL = 'admin-add-business-records'`.
   - `DeclaredOutputWindow` gains optional `create_only_business_paths?: string[]` (normalized repo-relative).

2. `hook-state-tracking.ts` `buildDeclaredOutputAuthority` (~line 162, inside the `outputs.business_paths` else-branch):
   - When `handoff.skill === BUSINESS_RECORD_LANE_SKILL` → `create_only_business_paths = businessPaths` and `business_paths` stays empty; otherwise `business_paths = businessPaths` (existing). `log_path` unchanged.
   - Add exported `matchCreateOnlyBusinessOutput(window: Pick<DeclaredOutputWindow, 'create_only_business_paths'>, normalized: string): boolean` — same file, beside `matchDeclaredBusinessOutput`: `(window.create_only_business_paths ?? []).some((declared) => normalizeRepoRelative(declared) === normalized)` (declared values are already normalized at admission, but normalize anyway to match the sibling's style).
   - Extend the window `Pick` in `workIdentityFor`'s caller chain if the window fields are narrowed there — check `declared-output-window.ts` `workIdentityFor` and `hook-state-tracking.ts` where the live window is built from state; the new field must flow through wherever `create_only_business_paths` would be dropped by a `Pick` (search for `Pick<DeclaredOutputWindow` and add the field).
   - Re-export `matchCreateOnlyBusinessOutput` and `BUSINESS_RECORD_LANE_SKILL` in `hook-state.ts`.

3. `business-write-gate.ts`:
   - `classifyDeclaredBusinessPath(rawPath, produces, skillName?: string)`: inside `isDeclaredBusinessFile`, after the invalid/root/from-client/lookalike refusals and before the produces-null → 'undeclared' return, add `if (skillName === BUSINESS_RECORD_LANE_SKILL) return 'declared';`.
   - `decideBusinessWrite` signature unchanged. New branch AFTER the intake-context branch block (~line 357) and BEFORE the exact-produce `matchDeclaredBusinessOutput` block (~line 382):
     ```
     if (input.agent_id !== '' && matchCreateOnlyBusinessOutput(window, normalized)) {
       const filePath = resolveBusinessRealPath(normalized);
       const targetExists = fs.existsSync(filePath);
       if (input.tool_name === 'Write' && !targetExists) return { action: 'allow' };
       return { action: 'deny', reason: businessDenyReason('user-phase-write', normalized, 'business record lane writes are create-only', `Record files under this lane are create-only; "${normalized}" already exists or is not a create.`) };
     }
     ```
     (`fs` is already imported; `businessDenyReason` already exists; `agent_id !== ''` is the worker check — windows are already agent-scoped via `workIdentityFor` but keep the guard explicit per the plan; verify whether the window lookup already implies agent scope — if `window` is `null` for main session anyway, the `agent_id` check is still required because the test asserts main-session denial AND the plan says "no worker check"... the plan's D3 says `agentId !== ''` guard — implement it as written.)
   - No Edit carve-out. No Bash.

4. `validate-handoff-schema.ts` `validateBusinessPaths` (~line 1173): pass `h.skill` as the third argument in the `classifyDeclaredBusinessPath` call inside the `validateArrayInput` item-check loop. If the callback signature there doesn't take the handoff, thread it minimally (the loop is inside `validateBusinessPaths(h, ...)` so `h.skill` is in scope).

5. `evaluateLiveWriteLaneProbe` (`validate-write-lane-reachability.ts`): untouched — it already only reads `outputs.business_paths`, which is empty for the lane (no-produces skill → no probes beyond direct-log).

Check `isDeclaredBusinessFile` usage: `classifyDeclaredBusinessPath` is called both from `validateBusinessPaths` (schema) and possibly elsewhere — grep callers; only the schema path gets `skillName`; other callers pass nothing (optional param).

## 5. Do-not, reasons and exceptions

- Do NOT touch `matchDeclaredBusinessOutput`, `evaluateLiveWriteLaneProbe`, `evaluateVerificationDisposition`, `completeDispatch`, or `businessReadDecision` — plan scope; widening breaks sibling leaves' invariants. Exception: none.
- Do NOT add Edit or Bash allow branches — create-only means Write-to-missing only; overwrites stay denied for everyone including the lane. Exception: none.
- Do NOT change `DECLARED_OUTPUT_WINDOW_TTL_MS` or window TTL mechanics. Exception: none.
- Do NOT bind the window to `skill_dispatches` beyond the `h.skill` check — pre-existing shape (R1, chart Off). Exception: none.
- Keep each changed function under cyclomatic 10 / 50 physical lines (Tier 1). Exception: none.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from A. Restated: exclusions bind unless A revises this brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Read the listed files; grep `classifyDeclaredBusinessPath` and `Pick<DeclaredOutputWindow` callers to confirm the threading surface.
3. Apply changes 1-4 in section 4.
4. Run the targeted test (section 7) — all 11 tests in the file must pass except "halt.md and the handoff contract document the lane" may already pass (docs landed).
5. Run `bun run hooks:typecheck` — clean.
6. Commit only the five source files with `feat(business-record-lane): create-only window and lane admission in the business write gate`; record the commit id.

Advisory size: 5 files, ~15 turns.

## 7. Commands

```bash
bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts
bun run hooks:typecheck
```

Regression spot-check (should stay green, run once):
```bash
bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/business-read-guard.test.ts ./.claude/hooks/tests/declared-output-window.test.ts
```

## 8. Done-when, evidence and report

Targeted file green, typecheck clean, regression files green, one commit with only the five files. Keep output via `akrogon run-check --name <label> -- <cmd>` citing the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
