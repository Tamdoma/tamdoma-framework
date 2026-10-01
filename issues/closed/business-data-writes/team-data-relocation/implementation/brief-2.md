# Brief-2: team-data authorization plus old-reference scan test

## 1. Goal

Add `.claude/hooks/tests/team-data-relocation.test.ts` proving the declared-subagent write succeeds at the new path while main-session and undeclared writes are denied, plus a scan failing on any old `business/team/team-data.json` reference. Plan D5, D7. Hook source stays untouched.

Binding facts: concrete path `/.spec/workspaces/acme/deliverables/development/data/team-data.json` under active workspace `acme`. Normalized window roots carry no leading slash. Old needle substring is `business/team/team-data.json`.

## 2. Numbered acceptance criteria

- AC1: Declared subagent write at the concrete new path is allowed: active workspace `acme`, open window with `directory_roots` covering `.spec/workspaces/acme/deliverables/development/data`, `validateOrchestratorWork('Write', {file_path}, {agentId: 'test-agent-1'})` returns `allowed: true`.
- AC2: Main-session write at the same path with the window open is denied: same call with no caller returns `allowed: false`.
- AC3: Undeclared subagent write is denied: window closed, same call with `agentId` returns `allowed: false`.
- AC4: A scan test walks live `.claude/`, skips `.claude/hooks/tests/fixtures/` and this test file itself, reads only `.md/.yaml/.yml/.ts/.json` files, builds the needle via concatenation, and fails listing hits when any occur; it passes on this worktree.
- AC5: The file-scoped run of this test file exits 0.

## 3. Read-first list

- `.claude/hooks/tests/declared-output-window.test.ts` (setup lines 1-140, `caller-matrix` test; copy the require-module plus open-window plus validate pattern)
- `.claude/hooks/tests/handoff-resolver.test.ts` (lines 1-60: `createTempProjectRoot`, `rootSpecPath`, `writeActiveWorkspaceState`, `afterAll` cleanup; copy the temp-root plus workspace setup)
- `.claude/hooks/pretool/declared-output-window.ts` (`buildDeclaredOutputAuthority` shape)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap.

## 4. Change list and needed interfaces

- New file `.claude/hooks/tests/team-data-relocation.test.ts` only:
  - Setup: `createTempProjectRoot('team-data-relocation-')`; require `paths` (`rootSpecPath`, `resetWorkspaceCache`, `normalizeRepoRelative`), `hook-state` (`invalidateCache`), `hook-state-tracking` (`openDeclaredOutputWindow`, `closeDeclaredOutputWindow`), `validate-orchestrator-work` (`validateOrchestratorWork`); set workspace via `writeActiveWorkspaceState(rootSpecPath('orchestrator', 'state.md'), 'acme')` plus config `mode: direct`; `afterAll` restores cache and cleans the temp root.
  - Auth tests per AC1-AC3 using `HANDOFF_KEY = normalizeRepoRelative('/.spec/orchestrator/handoffs/team-data.json')` and authority `{handoff_path, exact_paths: [], directory_roots: ['.spec/workspaces/acme/deliverables/development/data']}`; close the window between the declared and undeclared cases.
  - Scan test per AC4: `SOURCE_ROOT = process.cwd()`; recursive walk with `readdirSync(..., {withFileTypes: true})`; skip the fixtures dir subtree and the self file by absolute path; needle `'business/team/' + 'team-data.json'`; collect `relative:line` hits; `expect(hits).toEqual([])` with hits joined into the message.
- Chunks that must land first: brief-1 and brief-3 (old references removed, so the scan passes). Paths this unit owns: the new test file. Shared resources: none. Consumed output: brief-1/brief-3 diffs present in this worktree.

## 5. Do-not, reasons and exceptions

- Do not touch hook source or any other file: this unit owns one new test file. Exception: a revised brief from A.
- Do not write the needle as one literal: the scan would self-match and fail forever. No exception.
- Do not scan `tests/fixtures/` or use shell grep: fixtures hold intentional old strings, and shell pipes misbehave on special chars. No exception.
- Do not run the full suite: it belongs to A after all units land. No exception.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: one new file only, concatenated needle, no fixtures, no shell grep, no full suite; mismatch goes back to A.

## 6. Ordered steps

1. Read the two pattern tests (AC1-AC4).
2. Write the setup plus the three auth tests (AC1-AC3).
3. Add the scan test (AC4).
4. Run `bun test --isolate ./.claude/hooks/tests/team-data-relocation.test.ts` from the worktree root for red/green evidence (AC5). When the scan is red, list the hit files in the report rather than editing outside this file.
5. Run the section 7 command.
- Advisory size: 1 file, under 6 turns.

## 7. Commands

From the worktree root only:

```text
export AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree first when `node_modules` is absent. Do not run the full suite; A runs it.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted command results. Link AC1-AC3 to test names, AC4 to the scan output, AC5 to the file-scoped run. No end-to-end artifact applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
