# Brief 2 (U2): business-write gate allowance and shared helper

## 1. Goal

A forked skill run can Write or Edit an exact file in `/.spec/shared/business/` when a live declared-output window lists that exact path in `business_paths`. The rules:

- The `rejected` refusal (symlink, parent segment, lookalike, realpath escape) and the from-client refusal still run first.
- No phase name is used.
- Every other business write behaves as today.

Also add one pure helper that classifies a declared business path against a skill's `produces`. Later units use it for dispatch admission and reachability. Plan decisions D3, D4.

## 2. Numbered acceptance criteria

All through real hooks (`pretool/pretool-skill.ts` then `index.ts`) in a temp project root. The current phase must be neither `info-gathering` nor `project-init`: use a blueprint phase such as `information-architecture`, or no active workspace, whichever admits the Skill dispatch more simply.

1. A real Skill dispatch of a fixture skill, whose `produces` lists `/.spec/shared/business/voc/research.md` and whose handoff lists it in `outputs.business_paths`, is followed by a Write to `.spec/shared/business/voc/research.md` with `agent_id` set. Exit 0. Fail-first: this test is red at base with `[tamdoma][BLOCK][user-phase-write]`. Paste that red output.
2. Under the same window, a Write to `.spec/shared/business/brand/voice.md` with `agent_id` exits 2 with `[tamdoma][BLOCK][user-phase-write]`.
3. A Write to the declared path without `agent_id` exits 2 with `user-phase-write`.
4. A Write to the declared path after `closeDeclaredOutputWindow(<normalized handoff path>)` exits 2 with `user-phase-write`.
5. With a live window, a `voc` directory replaced by a symlink to another directory under the temp root makes the declared Write exit 2, and the message names `symlink-component`. The symlink is created after dispatch.
6. A window opened directly with `openDeclaredOutputWindow(key, { handoff_path, exact_paths: [], directory_roots: [], business_paths: ['.spec/shared/business/from-client/x.md'] })` does not allow a Write with `agent_id` to that path. Exit 2, from-client message. This proves ordering.
7. The existing AC2 and AC4 tests in `business-write-process.test.ts` stay green unchanged.
8. `classifyDeclaredBusinessPath` with a fixture `produces` list:
   - declared path → `declared`
   - business path not in `produces` → `undeclared`
   - `/.spec/shared/business` and `/.spec/shared/business/` → `invalid`
   - `/.spec/shared/business/voc/` (trailing slash) → `invalid`
   - `/.spec/shared/business/from-client/x.md`, even if listed in `produces` → `invalid`
   - a path containing `..` → `invalid`
   - a non-business path → `invalid`

   One table-driven test is enough.

Extend `business-write-process.test.ts` and add no new file. Change no existing assertion.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/validation/business-write-gate.ts` (whole file, 312 lines): `resolveBusinessRealPath` :127-228 and `decideBusinessWrite` :267-312
- `.claude/hooks/validation/validate-orchestrator-work.ts:110-195` (`resolveBusinessPathAccess`, `applyBusinessPathAccess`) and `:331-366` (`validateWritePath`, `validateOrchestratorWork`, the existing window lane needing `caller.agentId` at :342)
- `.claude/hooks/infrastructure/hook-state.ts`, which re-exports `matchDeclaredBusinessOutput(normalizedPath: string, now?: number): boolean` (added by U1, already in your worktree)
- `.claude/hooks/types/contracts.ts:53-59` (`ProducesEntry`)
- Pattern to copy for real dispatch plus write: `.claude/hooks/tests/declared-output-window.test.ts` (fixture skill write :28-92, `adapterHandoff`/`runPretool`/`runWriteLane` :160-230, `real Write and Edit lanes` test :375-389, plus U1's new `business_paths` dispatch test). The file under edit is `.claude/hooks/tests/business-write-process.test.ts`.
- `.claude/hooks/AREA.md`: run tests from the repo root, never spawn hooks against the checkout cwd.

## 4. Change list and needed interfaces

- `business-write-gate.ts`:
  - Add `export type DeclaredBusinessPathClass = 'declared' | 'invalid' | 'undeclared'` and `export function classifyDeclaredBusinessPath(rawPath: string, produces: ProducesEntry[] | null): DeclaredBusinessPathClass`.
    - `invalid` when the raw path ends with `/`, or when `resolveBusinessRealPath(rawPath)` is not `inside-root` (this covers from-client, rejected and outside), or when the normalized path equals the business root.
    - `declared` when some `produces[].output_path_pattern`, normalized with `normalizeRepoRelative`, equals `resolveBusinessRealPath(rawPath).normalized`.
    - `undeclared` otherwise.
  - `DecideBusinessWriteInput` gains `agentId: string | null` (required).
  - After the `inside-from-client` refusal and before the `info-gathering` branch, add: `if (input.agentId !== null && input.agentId !== '' && matchDeclaredBusinessOutput(pr.normalized)) return { allowed: true, reason: 'declared-business-output' };`
  - The allowed-reason union gains `'declared-business-output'`.
  - Leave refusal messages and `suffix()` text unchanged. Existing tests assert on them.
- `validate-orchestrator-work.ts`: thread `caller.agentId` from `validateWritePath` through `resolveBusinessPathAccess` into `decideBusinessWrite`. Nothing else changes in this file.
- Fixture skill and handoff in the test temp root:
  - Skill `test-business-research`, `argument-kind: handoff`, `output-type: log`, with `produces` entries `voc_research` → `/.spec/shared/business/voc/research.md` and `local_facts` → `/.spec/shared/business/facts/local.md`.
  - The handoff has `outputs.log_path` with a dated filename (for example `/.spec/testing/logs/test-business-research/2026-10-08-research.md`) and `outputs.business_paths: ['/.spec/shared/business/voc/research.md']`.
  - Copy the schema and config setup the window test uses, if the dispatch needs it.
- Owned paths: `.claude/hooks/validation/business-write-gate.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/tests/business-write-process.test.ts`.
- Prerequisite: U1, landed in your worktree's HEAD. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `validate-handoff-schema.ts`, `validate-write-lane-reachability.ts`, the U1 files or `checksums.json`. Other units own them.
- Do not hardcode a phase name, and do not move the allowance before the `rejected` or from-client checks. The design locks this order.
- Do not let `exact_paths` or `directory_roots` grant business writes. Only `business_paths` does.
- Do not add Bash handling. No live Bash business gate exists (plan N3).
- Do not change existing assertions or refusal texts.
- If an interface above conflicts with live code, return a mismatch with evidence. The exception is a revised brief from A.

Restated: other units own the remaining files. The check order and the phase-free rule are locked by the design. Only `business_paths` grants authority. Bash is out of scope per plan N3. Existing texts stay because tests assert them. A mismatch goes back to A unless A revises the brief.

## 6. Ordered steps

1. Add the criterion 1 test in `business-write-process.test.ts`. Run `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts` and paste the red output showing `user-phase-write`.
2. Add the tests for criteria 2-6 and 8.
3. Implement the helper and the allowance in `business-write-gate.ts`, and the `agentId` plumbing in `validate-orchestrator-work.ts`.
4. Rerun the file until green. Run `bun run hooks:typecheck`. Also run `bun test --isolate ./.claude/hooks/tests/user-phase-gate.test.ts ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/validate-orchestrator-work.test.ts`, which call the same gate.
5. Deliberate break: move the allowance above the from-client refusal and confirm criterion 6 turns red. Revert, then paste both outputs.
6. Commit only this chunk. The message ends with `Test-Change: .claude/hooks/tests/business-write-process.test.ts added declared business output allow/refuse cases and helper table; no existing expectation changed`.

Advisory size: about 3 files and under 16 turns.

## 7. Commands

```sh
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Also run the targeted test files in step 4 and `bun run hooks:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-8 pass with the red evidence for criterion 1 and step 5 pasted, the typecheck is clean, the changed-test command is green and one commit exists. Return the commit ID with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
