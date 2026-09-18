# Implementation report: slot-pool-dispatch

Base: `8284ddabb129923a551c79e477beb897c2d8ad6d` (argument-kind-frontmatter merge)
Head: `94d64ab59` — `slot-pool-dispatch: five-slot batch pool, render mode, session-scoped slot occupancy`

Four delegated units (brief-1..4) plus B-owned placeholder sweep, live run, full suite, checksums and commit.

## Changed files and reasons

- `.claude/skills/_shared/constants/batch-slot-pool.json` — new; pool size `{"size": 5}`, single source read by generator, handoff scripts, docs and the schema bound (D1).
- `.claude/skills/_shared/scripts/make-batch-slots.sh` — new; generates the five slot SKILL.md files from one template, byte-identical on regeneration (D2).
- `.claude/skills/meta-batch-slot-{1..5}/SKILL.md` — new, committed; `context: fork`, `background: true`, `allowed-tools: [Read, Write, Bash]`, `argument-kind: handoff`, `output-type: log`; body is one `!` render line (D2).
- `.claude/skills/_shared/scripts/inject-context.ts` — `--render <slot> <handoff>` mode; emit flow refactored into `buildContext()`; render prints the `handoff.skill` worker body with its single `!` line replaced by the canonical context output and `$ARGUMENTS` substituted (D3).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SlotDispatch`, `slot_dispatches`, `preserveStrictOwnedState` entry (D4).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` + `hook-state.ts` — `SLOT_SKILL_PATTERN`, `isSlotSkillName`, `claimSlotDispatch`, `releaseSlotDispatch`, `resolveDispatchIdentity`, TTL prune, facade exports (D4).
- `.claude/hooks/pretool/pretool-skill.ts` — slot claim before `runEnforcement`; release on block/throw guarded by `claimedSlot` so an occupied-claim throw cannot free the first dispatch's record (worker correction, noted in plan).
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` + `rules/phase-sequence.ts` — resolve `invocation.skillName` to the worker via `ctx.sessionId` at the rule boundary (D5).
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` resolves `skillName` to the worker at its top; `finalizeDispatchRecord` releases the slot after `finalizeDispatch`, covering both terminal exits (D5).
- `.claude/hooks/types/contracts.ts` — `work.parallel_max?: number`.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `work.parallel_max` > pool size is a schema error; unreadable constant disables the bound (D6).
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` + `make-repair-handoffs.sh` — emit `parallel_max` from the pool constant (D6 + sweep).
- Eight parent SKILL.md `parallel_max: 5`; `write-content:183` stale comment replaced. Placeholder sweep (B): six prep subroutines, `write-content/kit/contracts.md`, `extract-unit-specs.md`, `init-manifest.md` — 13 sites total moved to the pool-bound value.
- `.claude/workflow/orchestrator/parallel.md` — probe protocol replaced by the pool contract; slot dispatch steps; `batches[].slot` field; `max_concurrent: 5`; onboarding `parallel_max: 5` (D7).
- `.claude/workflow/orchestrator/handoff-schema.md` — `parallel_max` bound sentence.
- Deleted `probe-fork-concurrency.sh`, `_shared/test-fork-probe/`, `tests/fork-probe.test.ts`; `.claude/skills/AREA.md` updated; `context-loading-coverage.md` regenerated (D8).
- `learnings/LESSONS.md` + `learnings/history/2026-09-18-fork-concurrency.md` — `fork-concurrency 2026-09-18 2.1.276 flat=2` (D8).
- `.claude/hooks/tests/slot-render.test.ts` — render-vs-direct diff for all ten batch skills + failure cases (D9).
- `.claude/hooks/tests/slot-dispatch.test.ts` — claim/resolve/release/prune/preserve unit tests + three spawn-level pretool cases (D9).
- `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` — slot allowed/occupied/unmapped parity cases.
- `.claude/hooks/tests/{validate-handoff-schema,batch-scripts}.test.ts` — `parallel_max` bound and emission assertions.
- `.claude/hooks/checksums.json` — regenerated last (D11).

## Commands run and results

- `bun test --isolate ./.claude/hooks/tests/slot-render.test.ts` — red (10 fail before `--render`) → green, 16 pass.
- `bun test --isolate ./.claude/hooks/tests/slot-dispatch.test.ts` — red (8 fail) → green, 9 pass.
- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/batch-scripts.test.ts` — 299 pass.
- `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` — 18 pass (regression).
- `bun run hooks:selftest` — 1488 pass, 0 fail, 100 files.
- `bun run hooks:typecheck` — clean.
- `AKROGON_BASE=8284ddabb… bun run hooks:parity` — 17 pass.
- `bun run contracts:verify` — `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bash -n make-batch-slots.sh`; regeneration byte-identical (sha256).
- `grep -rn "parallel_max: 2" .claude/skills/ .claude/workflow/` — empty; `grep -rn "probe-fork-concurrency\|test-fork-probe" .claude/` — empty.

## Live run (criterion 7)

Scratch consumer `.temp/live-consumer/` (settings.json → worktree hooks; `.claude/skills`, `.claude/workspaces`, `.claude/schemas`, `.spec` symlinks). Scratch package `.claude/workspaces/live-slot-test/` + `.spec/` state created and removed after the run.

- `claude -p` sequentializes tool calls: five attempts (sessions 295e47fc, baa8cd29, e6a03bf0, c15defb5, b5230e07) each produced five separate messages ~40 s apart despite escalating instructions and `--append-system-prompt`; a two-Read control also split. Host print-mode behavior, not a hook defect.
- Interactive run (tmux, session `66a7a768`, claude 2.1.276): one message carried all five `Skill` calls; all five receipts `{status:"forked", background:true}`; five `slot_dispatches` claimed `worker: write-batch`; five-way overlap (dispatches 1789735197.4–200.5, stops 1789735239.99–246.62, ~40 s concurrent); all five logs `Written: 1, Failed: 0`; `slot_dispatches` absent after stops; no pending gates/halts.
- Artifacts: `.temp/slot-pool-dispatch-live/` (captures, hook-state snapshots, logs, handoffs, `live-run.md`).

## Known limitations

- `claude -p` cannot batch Skill calls in one message; concurrent slot dispatch requires interactive mode (or any host mode that batches tool calls). Documented in `live-run.md`.
- Slot occupancy frees by TTL if a session dies before completion (plan open limitation).

## Unverified criteria

None. All eight done-criteria verified, including the five-slot live run.

## Worker returns

- brief-1 (sa-1): all 7 criteria pass; render diff green for ten workers; no mismatch.
- brief-2 (sa-2): all 7 criteria pass; three sound corrections recorded in plan notes (`_ctx` location, `tool_use_id` hoisting, `claimedSlot` release guard).
- brief-3 (sa-3): all criteria pass except the `parallel_max: 2` sweep scope — 13 remnant sites outside the named list; B swept them as the same defect class and noted it in plan.
- brief-4 (sa-4): returned a mismatch — `claude -p` sequentializes; B completed the interactive run and teardown.
