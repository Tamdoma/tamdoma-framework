# Plan: dispatch-scratch

## Read-first
- `.claude/hooks/index.ts` (preWriteValidation, stdin wiring at :136-156, :227, :241)
- `.claude/hooks/validation/validate-orchestrator-work.ts` (WriteCaller :62-64, lane :136-156, window match :315)
- `.claude/hooks/infrastructure/hook-logger.ts` (stdin parse, agentId/cwd/raw)
- `.claude/hooks/tests/declared-output-window.test.ts` (replay pattern: temp repo, spawn real entry, rewritten payloads)
- `.claude/hooks/tests/fixtures/window-caller-identity/worker-interactive.json` (fork Write with agent_id + scratchpad_dir)
- `.claude/hooks/tests/fixtures/window-caller-identity/main-interactive.json` (main Write, same scratchpad_dir)
- `.claude/hooks/tests/fixtures/window-caller-identity/worker-print.json` (fork Write without scratchpad_dir)
- `.claude/hooks/AREA.md` (commands, sandbox, checksums)
- `docs/reference-index.md` (area map)
- `learnings/LESSONS.md`: guard on resolved paths (2026-09-19 dotdot), mkdtempSync for tempfiles (2026-09-22), never run real hooks with cwd = live worktree (2026-09-12), `bun test ./` prefix (2026-09-13), checksums last (2026-09-13/14)

## Decisions
- D1: New rule module `.claude/hooks/validation/validate-fork-scratch.ts` holds the whole rule. `preWriteValidation` calls it before the orchestrator-work check so fork scratch containment runs first and other lanes stay unchanged.
- D2: `WriteCaller` gains `scratchpadDir: string | null` and `cwd: string | null` (optional-tolerant at runtime for legacy `{agentId}` callers). Entry at `index.ts:241` fills them from `stdinResult.data.raw.scratchpad_dir` (string else null) and `stdinResult.data.cwd`. Default caller in `validate-orchestrator-work.ts` updated to include both nulls.
- D3: Containment is resolved-directory comparison with trailing separator. Target: resolve against payload `cwd` when relative, walk up to nearest existing ancestor, `realpath` that ancestor, rejoin remainder. Base: `realpath` `scratchpad_dir`, lexical-resolve fallback on ENOENT (no throw). Inside test is `target === base` false for own-dir check; `target === ownDir` or `target.startsWith(ownDir + sep)` means inside own dir; same form for scratchpad-root membership. `<dir>-x` never matches `<dir>/`.
- D4: Skip (allow) when payload lacks `agent_id` or `scratchpad_dir`, or when resolved target is outside `scratchpad_dir`. This rule never judges repo paths, declared outputs, or main-session writes.
- D5: Block message names the writing fork's own `<scratchpad_dir>/<agent_id>/` and says to write scratch there. Format `[tamdoma][BLOCK][fork-scratch] ... ownDir=<dir>` plus `emit('BLOCK','fork-scratch',...)`. The message is the delivery mechanism; nothing is stored.
- D6: Rule applies to every subagent regardless of `agent_type` (Skill forks and delegated helpers both report `general-purpose`). Parent-named shared scratch outputs and a later subagent editing an earlier subagent's scratch file are blocked by design. Shared deliverables go outside scratch or main copies between private dirs.
- D7: Proof is replay R6 only: temp repo via `mkdtempSync`, `CLAUDE_PROJECT_DIR` pointed there, `spawnSync('bun', [index.ts])` per case with recorded payloads rewritten onto the temp scratchpad. Sibling forks are the recorded payload with only `agent_id` replaced; the test says so. No live worktree cwd, no new harness.
- D8: Record `worker-edit.json` first via one interactive fork Edit under scratchpad with `TAMDOMA_CAPTURE_HOOK_STDIN=1`. If the capture field set differs from `worker-interactive.json`, the capture replaces the fixture. Report records Claude Code version and the comparison.
- D9: `checksums.json` regenerates last via `.claude/hooks/scripts/generate-checksums.ts` after every hook-tree write.

## Interfaces
- `validateForkScratch(filePath: string, caller: WriteCaller): { allowed: boolean; message?: string }` in `validate-fork-scratch.ts`. Module doc states the covered scope verbatim: same-session forks only; cross-session takeover window and Bash writes not covered.
- `WriteCaller { agentId: string | null; scratchpadDir?: string | null; cwd?: string | null }`. Missing/null `scratchpadDir` or `agentId` means allow.
- Own dir computed per call as `<scratchpadDir>/<agentId>/`. No stored map, no dispatch correlation, no new hook registration.

## Acceptance criteria
- AC1: Write/Edit with both `agent_id` and `scratchpad_dir`, target under `scratchpad_dir` but not under own dir, is blocked. Message names own dir and directs scratch there.
- AC2: Containment per D3: relative resolves against `cwd`; `..` and symlinks resolve through `realpath` on base and target ancestor; missing target resolves via nearest existing ancestor; prefix-sibling is outside.
- AC3: Payload without `agent_id` (main) or without `scratchpad_dir` (print-mode) is not checked. Target outside `scratchpad_dir` (repo paths, declared outputs) is not checked.
- AC4: Module doc and report state same-session-forks-only scope, name cross-session takeover window and Bash writes as not covered, state the rule covers every subagent, and refuse parent-named shared scratch plus cross-subagent scratch edits by design.
- AC5: Replay R6 through real `index.ts` on a temp repo: (a) two same-`agent_type` and two different-`agent_type` forks write the same relative name under their own dirs, all allowed, all files survive with own hashes; (b) Write and Edit each blocked at shared root and sibling dir, allowed in own dir, across relative, `..`, symlink alias, prefix-sibling; (c) block message names writing fork's own dir; (d) subagent Write to parent-named shared path blocked, second subagent Edit of first's file blocked; (e) main Write/Edit to scratchpad allowed, fork write to repo path passes this rule; (f) fork Bash write under scratchpad not blocked, test names the stated gap.
- AC6: `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Checklist (ordered)
1. Capture fork Edit payload (`worker-edit.json` fixture + report notes) — AC5 setup. Requires logged-in Claude Code, no env var.
2. Create `.claude/hooks/validation/validate-fork-scratch.ts` with rule, containment, message, scope module doc — AC1-AC4.
3. Extend `WriteCaller` and its default in `validate-orchestrator-work.ts` — AC1, AC3. No change to window matching or skill-output logic.
4. Wire `index.ts`: fill caller fields at entry, call `validateForkScratch` first in `preWriteValidation` — AC1, AC3, AC5.
5. Write replay R6 test (new `.claude/hooks/tests/fork-scratch.test.ts`) covering the AC5 matrix through spawned `index.ts` — AC5.
6. Regenerate `.claude/hooks/checksums.json` last — AC6.
7. Run `bun run hooks:typecheck` then `bun run hooks:verify` — AC6.

No agent or human docs affected.

## Verification
- `bun run hooks:typecheck` passes.
- `bun test ./ .claude/hooks/tests/fork-scratch.test.ts` (from repo root, `./` prefix) passes: same-name writes from 4 forks survive with distinct hashes; block/allow matrix green for Write and Edit across relative, `..`, symlink, prefix-sibling; message asserts own dir; shared-path Write and cross-subagent Edit blocked; main allowed; repo-path fork write passes this rule; Bash-gap case documents non-blocking.
- `bun run hooks:verify` passes (typecheck, selftest, parity, scans under root state guard).
- Fixture check: `worker-edit.json` exists, report records Claude Code version and field-set comparison against `worker-interactive.json`.

## Open limitations
- Bash writes under `scratchpad_dir` are not intercepted (no OS sandbox). A fork of a session that lost the lease can write into the new owner's scratch during the takeover window. Both are stated in the module doc, the test, and the report, not fixed here.

## Dependencies
- None. No ordering with other leaves.

## Credentials
- None named by the design. No env-var check applies. The one capture step needs an interactive logged-in Claude Code session, not a key.
