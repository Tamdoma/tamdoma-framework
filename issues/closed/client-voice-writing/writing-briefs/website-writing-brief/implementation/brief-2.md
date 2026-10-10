# Brief 2: business read guard (U2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/website-writing-brief-u2` (detached at `08a6c3a0d`). Edit only there. Run `bun install --frozen-lockfile` there first.

## 1. Goal

A batch worker whose handoff lists `work.items[].source_paths` can read only those files inside the business folder. A Read of any other business-folder file by a subagent is refused while that window is live. Plan decision D10 and its D17 deliberate break.

## 2. Acceptance criteria

1. While a live declared-output window was opened from a handoff whose `work.items` carry `source_paths`, a PreToolUse Read with a non-empty `agentId` of a path that resolves inside `.spec/shared/business/` and is not in the union of `source_paths` is blocked. Exit is block, and the message carries `[tamdoma][BLOCK][business-read-undeclared]` and the path.
2. The same Read of a listed `source_paths` file is allowed.
3. A main-session Read (empty or null `agentId`) of any business file is allowed.
4. A subagent Read of a business file is allowed when no live window declares `read_business_paths` (lanes without `source_paths` are untouched).
5. Reads outside the business folder behave exactly as today (lease refresh, tool count, deliverable size gating).
6. A new test `.claude/hooks/tests/business-read-guard.test.ts` proves 1-4 through the real hook process (`runCliHook` from `./harness/run-hook`, as other pretool tests do) with real hook state. A deliberate break (comment out the block) turns it red. Record that red output in the report, then revert.

## 3. Read first

- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/website-writing-brief/plan.md` (D10, N5, Implementation notes).
- `.claude/hooks/pretool/pretool-read.ts` (whole, 125 lines).
- `.claude/hooks/infrastructure/hook-state-tracking.ts:40-80` (`buildDeclaredOutputAuthority`) and `:900-945` (`anyLiveDeclaredOutputWindow`, `matchDeclaredBusinessOutput`).
- `.claude/hooks/infrastructure/hook-state-core.ts:285-292` (`DeclaredOutputWindow`).
- `.claude/hooks/types/index.ts:219-243` (`ParsedHandoff`, `HandoffOutputs`).
- `.claude/hooks/pretool/declared-output-window.ts` and `.claude/hooks/pretool/pretool-skill.ts:372-384` (window opened for every Skill call with a handoff, slot dispatch included).
- Pattern to copy: `.claude/hooks/validation/business-write-gate.ts:131` (`resolveBusinessRealPath`) and `:282-330` (`decideBusinessWrite`, window-level `agentId` check at :303), and its test for how state and windows are seeded.
- `.claude/hooks/infrastructure/hook-logger.ts` around :154 (`agentId` parse), `exitBlock`, `emit`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `.claude/hooks/pretool/pretool-read.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/types/index.ts`, new `.claude/hooks/tests/business-read-guard.test.ts`, and `.claude/hooks/infrastructure/hook-state.ts` only if a new export must be re-exported there. No prerequisites. No shared test resource. Wave 1 with U1 (write-content skills) and U3 (journey libraries, meta-tag, mockup-refine).

- `ParsedHandoff`: add a typed optional `work?: { items?: HandoffWorkItem[] }` where `HandoffWorkItem` declares `source_paths?: string[]` (plus an index signature only if needed to stay compatible with existing callers).
- `DeclaredOutputWindow`: add `read_business_paths?: string[]`.
- `buildDeclaredOutputAuthority`: when any `handoff.work.items[]` carries `source_paths`, set `read_business_paths` to the normalized union (`normalizeRepoRelative`). Otherwise leave it absent. `DeclaredOutputAuthority` Pick includes the new key.
- New exported function in hook-state-tracking next to `matchDeclaredBusinessOutput`, for example `businessReadDecision(normalizedPath, now): 'unrestricted' | 'declared' | 'undeclared'`. It is `unrestricted` when no live window has `read_business_paths`, `declared` when any live window lists the path, else `undeclared`. Use `anyLiveDeclaredOutputWindow` and keep pruning behavior.
- `pretool-read.ts`: after the empty-path check, when `hookData.agentId` is a non-empty string and `resolveBusinessRealPath(filePath)` says the path is inside the business folder, an `undeclared` decision calls `emit('BLOCK', 'business-read-undeclared', ..., { path })` then `exitBlock()`. The existing outer `catch { exitAllow() }` must not swallow the block: verify that `exitBlock` exits the process, or place the decision so a thrown exit is not caught.

## 5. Do-not, reasons and exceptions

- Do not edit `business-write-gate.ts` beyond importing from it. The write gate is a merged contract and its tests pin it. Exception: if `resolveBusinessRealPath` must be exported or moved, return a mismatch first.
- Do not bind reads to a specific dispatch by `agentId`. The Skill receipt binds agents late (lesson 2026-09-18), so window-level matching is the chosen design (plan N5).
- Do not add a fallback, env escape hatch or allow-on-error path for the new block. Absence of `read_business_paths` already means unrestricted.
- Do not touch skill files, batch-lane scripts or `context-build.ts`. Other units own them.
- Do not change existing test expectations. Only add the new test file.
- A conflict between this brief and the code returns a mismatch with evidence. Exception: a revised brief from A.

Reasons restated: merged write-gate contract, late agent binding, no fallbacks per repo rules, and other units own the skill paths.

## 6. Ordered steps

1. Write `business-read-guard.test.ts` with the four cases (criteria 1-4) and see it red.
2. Types and window field, `buildDeclaredOutputAuthority`, decision function.
3. `pretool-read.ts` guard. Run the new test green, then run existing tests that cover pretool-read and declared-output windows (`grep -ln "pretool-read\|declared-output\|buildDeclaredOutputAuthority" .claude/hooks/tests/*.ts`).
4. Deliberate break: comment out the block, run the test red, paste the output, revert.
5. `bun run hooks:typecheck`.

Advisory size: about 5 files, under 25 turns.

## 7. Commands

`AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`, plus `bun test --isolate` on the new test and the existing tests named in step 3, and `bun run hooks:typecheck`.

## 8. Done-when, evidence and report

Commit your chunk in the worktree (no co-author line). Return the commit ID, the red output from the deliberate break, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
