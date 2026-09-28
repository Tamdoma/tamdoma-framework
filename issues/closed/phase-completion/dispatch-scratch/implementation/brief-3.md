# Brief-3: replay R6 fork-scratch test (dispatch-scratch unit 3)

## 1. Goal

Prove the rule through replay R6: recorded payloads through the real Write/Edit entry on a temp repo. Plan D7, acceptance AC5. Test file only.

## 2. Numbered acceptance criteria

1. Four forks (two sharing one `agent_type`, two with different ones) in one session each write the same relative name under their own `<scratchpad_dir>/<agent_id>/`; every write is allowed and all four files survive with their own hashes.
2. Write and Edit are each blocked for the shared scratchpad root and for a sibling fork's directory, and allowed for the fork's own directory, across a relative path, `..`, a symlink alias, and a prefix-sibling name (own-dir prefix sibling blocked; scratch-root prefix sibling outside the rule, allowed).
3. Every block message names the writing fork's own directory.
4. A subagent Write to a parent-named shared path under `scratchpad_dir` is blocked; a second subagent's Edit of a file the first subagent wrote in its own directory is blocked.
5. A main-session Write and Edit to `scratchpad_dir` are allowed; a fork write to a repo path passes this rule (allowed here).
6. A fork Bash write under `scratchpad_dir` is not blocked, and the test names that as the stated gap.

## 3. Read-first list

- `.claude/hooks/tests/declared-output-window.test.ts` (copy this replay pattern: mkdtemp temp repo, `CLAUDE_PROJECT_DIR`, `spawnSync('bun', [index.ts])` per case, rewritten payloads)
- `.claude/hooks/tests/fixtures/window-caller-identity/worker-interactive.json` (fork Write base), `worker-edit.json` (fork Edit base), `main-interactive.json` (main base)
- `.claude/hooks/index.ts` entry (stdin shape: `tool_name`, `tool_input`, `agent_id`, `scratchpad_dir`, `cwd`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read it before editing
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Create one file: `.claude/hooks/tests/fork-scratch.test.ts`, `bun:test` only.
- Harness: `TEMP_ROOT = mkdtempSync(join(os.tmpdir(), 'fork-scratch-'))`; `SCRATCH = join(TEMP_ROOT, 'scratch')`; set `process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT`; per case `spawnSync('bun', [join(SOURCE_ROOT, '.claude/hooks/index.ts')], { cwd: TEMP_ROOT, input: JSON.stringify(payload), encoding: 'utf8', timeout: 10000, env: {...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }})`; exit 0 means allowed, exit 2 means blocked; remove TEMP_ROOT in `afterAll`.
- Payload rewriting: load the recorded fixtures, rewrite `scratchpad_dir` to SCRATCH and `cwd` to TEMP_ROOT (or SCRATCH for relative-path cases), rewrite `tool_input.file_path` onto the temp tree. Sibling forks are the recorded payload with only `agent_id` replaced; the test file says so in a comment.
- Allowed-write survival: the hook only validates, so after an allowed verdict the test writes the file itself with `writeFileSync`, then asserts content hashes per fork.
- Symlink case: `symlinkSync` inside the temp tree pointing at the sibling dir or shared root; target via the link must still block.
- Bash-gap case: `spawnSync('sh', ['-c', 'echo gap > <SCRATCH>/bash-gap.txt'])`, assert the file exists; test name and comment state this is the uncovered gap, not protection.
- Block-message assertion: combined stdout/stderr contains `ownDir=<writing fork own dir>`.

## 5. Do-not, reasons and exceptions

- Do not edit any implementation, fixture, or harness file; this unit proves the wired rule, and edits would void the proof. Exception: none.
- Do not run the hook with cwd set to the live worktree or checkout; a real-hook run against live cwd can mutate the tree. Exception: none.
- Do not use fixed temp paths or PIDs in temp names; use `mkdtempSync` plus join. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: implementation and fixtures stay frozen because the test must prove them as landed; temp-repo cwd only because live cwd risks the tree; mkdtemp only because fixed temp names are guessable and symlink-prone; scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (All criteria) Derive the case matrix from section 2 before code; keep the six groups in test names.
2. (All criteria) Write `fork-scratch.test.ts` per section 4.
3. Run `bun test ./.claude/hooks/tests/fork-scratch.test.ts` from the repo root; fix the test until green.
4. Sensitivity check: `git stash push -- .claude/hooks/index.ts .claude/hooks/validation/validate-orchestrator-work.ts`, rerun the test to show red on the block cases, then immediately `git stash pop` and rerun to show green; confirm `git status --short` and `git stash list` show the tree restored with an empty stash. If the stash fails, stop and report rather than forcing.
5. Run the section 7 command; paste all results.

Advisory size: 1 file, under 10 turns.

## 7. Commands

```bash
export AKROGON_BASE=240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. `bun test ./.claude/hooks/tests/fork-scratch.test.ts` is additionally allowed in steps 3-4 only.

## 8. Done-when, evidence and report

Done when the six criterion groups pass through the real entry, the sensitivity check shows red-without-wiring and green-with-wiring, the tree is restored, and every command result is pasted. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
