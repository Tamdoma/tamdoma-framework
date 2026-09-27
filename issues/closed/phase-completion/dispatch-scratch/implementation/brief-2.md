# Brief-2: fork-scratch rule and wiring (dispatch-scratch unit 2)

## 1. Goal

Implement the fork private-scratch rule and wire it into the Write/Edit lane. Plan D1-D6, acceptance AC1-AC4. No test files and no fixture changes in this unit.

## 2. Numbered acceptance criteria

1. `.claude/hooks/validation/validate-fork-scratch.ts` exports `validateForkScratch(filePath, caller)` returning `{allowed, message?}`; a fork Write/Edit under `scratchpad_dir` but outside `<scratchpad_dir>/<agent_id>/` is blocked, and the message names the writing fork's own directory and says to write scratch there.
2. Containment: relative targets resolve against payload `cwd`; `..` and symlink aliases resolve through `realpath` on the base and the target's nearest existing ancestor (missing targets use the ancestor walk); a prefix-sibling (`<dir>-x`) is not inside `<dir>`.
3. A caller without `agentId` or without `scratchpadDir`, and any target outside `scratchpad_dir`, returns allowed; this rule never judges repo paths or main-session writes.
4. `WriteCaller` carries the two new fields, the hook entry fills them from stdin, and `preWriteValidation` calls the new rule before the orchestrator-work check, so both Write and Edit are covered with no Edit-specific branch.
5. `bun run hooks:typecheck` passes.

## 3. Read-first list

- `.claude/hooks/index.ts` lines 130-160 (preWriteValidation head, orchestrator check first) and 235-245 (caller construction from stdin)
- `.claude/hooks/validation/validate-orchestrator-work.ts` lines 60-66 (WriteCaller) and 326-330 (default caller); copy its block-message plus `emit('BLOCK',...)` pattern
- `.claude/hooks/infrastructure/hook-logger.ts` (stdin fields: `data.agentId`, `data.cwd`, `data.raw`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read it before editing
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- New `.claude/hooks/validation/validate-fork-scratch.ts`:
  - `validateForkScratch(filePath: string, caller: WriteCaller): { allowed: boolean; message?: string }`
  - Module doc states the scope verbatim: same-session forks only; cross-session scratch during the session-lease takeover window and Bash writes are not covered; the rule applies to every subagent; parent-named shared scratch outputs and a later subagent editing an earlier subagent's scratch file are refused by design.
  - Block format: `[tamdoma][BLOCK][fork-scratch] <directive naming ownDir> path=<filePath> ownDir=<ownDir> caller=<agentId>` plus `emit('BLOCK', 'fork-scratch', ...)` with the same meta.
  - Own dir per call: `<scratchpadDir>/<agentId>`. Base: `realpathSync(scratchpadDir)` with lexical-resolve fallback on ENOENT, no throw. Target: `path.resolve(cwd, filePath)` when relative (`cwd` null falls back to `process.cwd()`), walk up to nearest existing ancestor, `realpathSync` it, rejoin the remainder. Inside test uses trailing separator: `t === d || t.startsWith(d + sep)`.
  - Import `WriteCaller` from `./validate-orchestrator-work`.
- Edit `validate-orchestrator-work.ts`: `WriteCaller` gains `scratchpadDir?: string | null; cwd?: string | null`; default becomes `{ agentId: null, scratchpadDir: null, cwd: null }`. No other logic change in this file.
- Edit `index.ts`: entry builds `{ agentId: stdinResult.data.agentId, scratchpadDir: typeof raw.scratchpad_dir === 'string' ? raw.scratchpad_dir : null, cwd: stdinResult.data.cwd }`; `preWriteValidation` calls `validateForkScratch(filePath, context.caller ?? { agentId: null })` first, pushes `{ hook: 'fork-scratch', ...result }` and returns early when blocked.

## 5. Do-not, reasons and exceptions

- Do not touch window matching, skill-output logic, or any other validator; the plan keeps every other lane unchanged. Exception: none.
- Do not add an Edit-specific branch; both tools route through `preWriteValidation`, so one call covers both. Exception: none.
- Do not store the directory anywhere, add dispatch correlation, register a hook, or intercept Bash; the message is the delivery. Exception: none.
- Do not create or edit test or fixture files; the replay unit owns them. A temp smoke script for red/green is allowed and must be deleted before returning. Exception: none beyond that.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: other lanes stay frozen because only ordering at the top of `preWriteValidation` changes; no Edit branch because routing already coerces; no storage/correlation/Bash because the design forecloses them; tests belong to the next unit (temp smoke script excepted and removed); scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (Criteria 1-4) Derive the verification matrix from section 2 before code: block shared-root, block sibling dir, allow own dir, allow missing ids, allow outside-scratch, relative/`..`/symlink/prefix-sibling cases.
2. (Criteria 1-4) Write a temp smoke script under `/tmp` importing the planned module path; run it to show red (module missing), keep the output.
3. (Criterion 1-3) Create `validate-fork-scratch.ts` per section 4.
4. (Criterion 4) Extend `WriteCaller` and its default; wire the entry and `preWriteValidation`.
5. Rerun the smoke script to show green across the full matrix; delete the script.
6. Run `bun run hooks:typecheck` and the section 7 command; paste all results.

Advisory size: 3 files, under 14 turns.

## 7. Commands

```bash
export AKROGON_BASE=240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. `bun run hooks:typecheck` is additionally allowed in step 6 only.

## 8. Done-when, evidence and report

Done when the rule blocks/allows per the matrix with the own-dir message, both tools are covered through the single call, typecheck and the section 7 command are green with pasted output, and the temp script is gone. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
