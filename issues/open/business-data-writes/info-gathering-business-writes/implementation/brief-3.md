# Brief U3: process tests through both registered entries

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/info-gathering-business-writes-u3`
Base commit: `4ca89d766` (U1 gate + Write/Edit, U2 Bash, A repairs).
Prerequisites landed: U1, U2. This unit owns exactly one new path.

## 1. Goal

Prove plan D11/C4: temp project roots with real PreToolUse stdin JSON invoke
`.claude/hooks/index.ts` for Write/Edit and the registered Bash entry
`.claude/hooks/pretool/pretool-bash-astro-init.ts` for `cp`/`mkdir -p`, asserting
allow during info-gathering and deny in a later phase incl. block code and
message, plus the project-init accept/deny set. Proves done criterion C4.

## 2. Numbered acceptance criteria

- AC1: New file `.claude/hooks/tests/business-write-process.test.ts` builds temp
  project roots (copy `.claude/workspaces/website`, `landing-pages`, `extensions`,
  `schemas` like `user-phase-gate.test.ts`), writes root + workspace state, and
  drives both entries via `runCliHook` with real PreToolUse stdin JSON
  (`tool_name`, `tool_input`, `cwd` pointing at the temp root).
- AC2: Write and Edit to a business path outside `from-client/` exit 0 during
  resolved `info-gathering` and exit non-zero with `[tamdoma][BLOCK][user-phase-write]`
  on stdout during a later phase (`information-architecture`). Deny cases assert
  the phase is named in the message.
- AC3: `cp <from-client file> <business dest>` via the Bash entry exits 0 during
  info-gathering; the same command during `information-architecture` exits
  non-zero with the block code and message.
- AC4: During resolved `project-init`: Write with empty content to a missing
  business path exits 0; populated new files, overwrites, Edit, and any
  `from-client/` target exit non-zero; `mkdir -p` outside `from-client/` via the
  Bash entry exits 0; `cp` exits non-zero.
- AC5: Full new suite green in isolation; `bun run hooks:typecheck` passes
  (note: `tsconfig.hooks.json` excludes `**/tests/**`, so keep imports runtime-clean).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/business-data-writes/info-gathering-business-writes/plan.md` (C4, D11 binding)
- `.claude/hooks/tests/harness/run-hook.ts` (`runCliHook`, stdin JSON shape, env/cwd options)
- `.claude/hooks/tests/harness/temp-project-root.ts` (`createTempProjectRoot`)
- `.claude/hooks/tests/user-phase-gate.test.ts` (temp-root fixture pattern; live
  indices: project-init 0, info-gathering 1, information-architecture 2;
  assert resolved names)
- `.claude/hooks/index.ts` (Write/Edit stdin handler ~:251-290: `file_path`,
  `content` / Edit `old_string`+`new_string`, exit codes)
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` (Bash stdin handler: `command`, cwd)
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (how `.spec` resolves under tests)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- New `.claude/hooks/tests/business-write-process.test.ts` only.
- `runCliHook('index.ts', {tool_name:'Write', tool_input:{file_path, content}, cwd}, {cwd, env})`:
  the spawned hook resolves `.spec` and `CLAUDE_PROJECT_DIR` from env/cwd, so pass
  `CLAUDE_PROJECT_DIR=<tempRoot>` and `TAMDOMA_TEST_SPEC_ROOT=<tempRoot>/.spec` in
  `env` plus `cwd: tempRoot`; exit 0 allow, exit 2 block (verify against
  `hook-logger` exit helpers, do not assume).
- For Edit cases, seed the prior file content in the temp root and send
  `old_string`/`new_string`. For Bash cases send `tool_input: {command}`.
- Business paths are repo-relative (`.spec/shared/business/...`); the hook
  normalizes them against the temp root.
- Consumed output: U1/U2 adapters as landed at HEAD. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch any source file (adapters are landed; a red here is wiring evidence,
  and source changes belong to a revised brief, not this unit).
- Do not touch any other test file (parallel edits collide; this file stands alone).
- Do not regenerate `checksums.json` (A does it once after the last hook edit).
- Do not edit docs (plan checklist 12: no doc is affected).
- Do not add dependencies; do not spawn against the live checkout cwd (temp roots only).
- Return a mismatch with evidence instead of changing scope or an interface; the
  exception is a revised brief from A authorizing that change.
- Restated: exclusions keep waves pick-clean and the diff minimal; the only way
  past one is a revised brief from A.

## 6. Ordered steps

1. In the worktree, `bun install`, then read C4/D11 and the harness helpers (all ACs).
2. Write the Write/Edit process cases first (AC1-AC2): run red/green with
   `bun test ./<file>` from the worktree root.
3. Add the Bash `cp` allow/deny cases (AC3), then the project-init set (AC4).
4. Run the section 7 command, then commit only the new file.
- Advisory size: 1 file, under 10 turns. Beyond that, return a mismatch with
  evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=50a0f06451ff1bd911997083dea288ed24b83bce bun run hooks:parity && bun run contracts:verify
```

Targeted red/green loop (dev only): `bun test ./<new-file>` from the worktree root.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted results, the section 7 command passes, and
exactly the new file is committed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
