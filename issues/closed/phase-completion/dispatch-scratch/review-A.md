# Review A: dispatch-scratch

Base: `240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6`
Reviewed head: `fce240493b14d928f58399441ce0e3964cd82fa1` (branch `dispatch-scratch`, worktree clean)
Slot: A, phase check.review (initial). Debate off, no positions/rebuttal inputs.

## Verdict: ready

No Fix, no Nit findings.

## Criteria walk

- AC1: `preWriteValidation` (`index.ts:139-144`) calls `validateForkScratch` before the orchestrator-work gate and pushes only on block. `validate-fork-scratch.ts:62-66` blocks targets inside `scratchpad_dir` but outside `<scratchpad_dir>/<agentId>/`; message format is `[tamdoma][BLOCK][fork-scratch] ... ownDir=<dir>` and names the writing fork's own dir.
- AC2: `resolveTarget` resolves relative paths against payload `cwd`, walks to nearest existing ancestor, realpaths it and rejoins; `canonicalize` realpaths `scratchpad_dir` with lexical fallback. `isInside` uses `dir + path.sep`, so `<dir>-x` never matches. Verified live by [ac2] cases: absolute, relative, `..` escape, symlink into sibling and shared root, prefix-sibling both directions.
- AC3: no `agentId` or `scratchpadDir` returns allowed; targets outside the canonicalized scratch root return allowed before the own-dir test. [ac5] covers main Write/Edit and a fork repo-path write.
- AC4: module doc states same-session forks only, cross-session takeover window and Bash writes not covered, every subagent covered, parent-named shared outputs and cross-subagent edits refused by design. Report repeats all four under "Known limitations".
- AC5: R6 replay green through spawned `index.ts` on an mkdtemp temp repo: [ac1] four forks (2 same-type, 2 different-type) same name, distinct SHA-256; [ac2] Write+Edit block/allow matrix across path shapes; [ac3] `ownDir=`/`caller=` name the writer; [ac4] shared-path Write and sibling Edit blocked; [ac5] main allowed, repo-path passes; [ac6] names the Bash gap.
- AC6: see evidence below.

## Evidence (run in worktree)

- `bun run hooks:typecheck` -> exit 0.
- `bun run hooks:parity` -> 17 pass, 0 fail.
- `bun run contracts:verify` -> `contracts: ok`; only pre-existing `test-audit-backlink-portfolio` malformed `outputs_written` warnings, unrelated.
- `bun test ./ .claude/hooks/tests/fork-scratch.test.ts` -> all 6 tests pass (281 pass across 14 files in that run).
- `bun run hooks:selftest` -> 1740 pass, 0 fail, 113 files.
- Checksums: regenerated `.claude/hooks/checksums.json`; diff vs committed = `_generated` timestamp only, all file entries byte-identical. Reverted the review-side touch.

## AREA.md and docs

`.claude/hooks/AREA.md` verified: every named path exists (`index.ts`, `enforcement/engine.ts`, `enforcement/rules/`, `hook-state-core.ts`, `paths.ts`, `path-security.ts`, `validation/`, `tests/harness/spec-sandbox-preload.ts`, `scripts/generate-checksums.ts`, `README.md`, `docs/validation.md`, `workflow/AREA.md`). No documented behavior changed; the new rule file sits under the already-described `validation/` bucket. `docs/reference-index.md` has no per-file entries for hook validators. No doc claims to re-check.

## Fixture provenance

`worker-edit.json` is a genuine capture: `captureHookStdin` writes raw stdin when `TAMDOMA_CAPTURE_HOOK_STDIN=1` and `index.ts:233` calls it for Write/Edit. Fixture carries `tool_name: Edit`, real `agent_id`/`scratchpad_dir`/`tool_use_id`, and a `.temp/capture-edit-*` file_path consistent with a mkdtemp capture dir. Field-set comparison vs `worker-interactive.json` verified independently: identical 13 top-level keys, zero differences, both carry `agent_id` + `scratchpad_dir`.

## Notes (non-blocking)

- `canonicalize` falls back to lexical resolve on any realpath failure, not only ENOENT; report states it openly and a denied realpath ancestor would also fail the real Write. Consistent with the no-throw posture.
- No test case replays a scratchpad-less fork payload (`worker-print.json` shape) for AC3, but the guard `!caller.scratchpadDir -> allowed` is direct and untestable as a block.

## Lessons

One mechanism recorded under the registered checkout: `learnings/history/2026-09-26-gate-result-pushed-on-allow.md` plus LESSONS.md line (gate must push results entry only on block). Left uncommitted for the operator.

## Merge pass (slot A)

- Rebase target: `origin/main` = `932c15756ab53c32a12c76d279eb4d034f9fa2ce` (old AKROGON_BASE `240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6`, post-rebase AKROGON_BASE `932c15756ab53c32a12c76d279eb4d034f9fa2ce`).
- Prior reviewed head: `fce240493b14d928f58399441ce0e3964cd82fa1`. Resolved head: `30eb2e894`.
- One conflict: `.claude/hooks/checksums.json` (upstream bash-scan-spans regenerated; this leaf regenerates). Resolution: upstream file kept for upstream entries, then `generate-checksums.ts` rerun at merged tree — upstream's `classify-spec-bash-mutation.ts`/`classify-spec-bash-mutation.test.ts` entries and this leaf's `index.ts`/`validate-fork-scratch.ts`/`validate-orchestrator-work.ts` entries all present (237 checksums). Range-diff recorded in transcript; non-checksum files applied identically.
- Checks on resolved head: `bun run hooks:selftest` 1743 pass / 0 fail (114 files); `bun run hooks:parity` 17 pass / 0 fail; `bun run contracts:verify` ok (only pre-existing test-audit-backlink-portfolio warnings); `bun run hooks:typecheck` exit 0; `test_changed` parity+contracts rerun ok.
