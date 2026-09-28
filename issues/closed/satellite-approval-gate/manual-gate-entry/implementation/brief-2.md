# Brief-2: fixture TO_GATE production path (U2)

## 1. Goal

Implement plan D6: the v2 `TO_GATE` branch of the fixture runner reaches `network-human-gate` through the production advance path and asserts the armed gate. Covers AC4.

Binding facts: v2 `network-review-verify` is index 10, `network-human-gate` is index 11 with `skill: manual`, `checkpoint: true`. Expected gate: `blueprint satellite-network-v2`, `phase network-human-gate`, `phaseIndex 11`, `skill manual`, `status awaiting_user`. The frozen v1 `execGate` call stays exactly as is.

## 2. Numbered acceptance criteria

U2-1: The `TO_GATE` block in `run-fixture-network.ts` contains no `setCheckpointGate` call.
U2-2: `TO_GATE` writes workspace `state.md` at `network-review-verify` (index 10) bound to `satellite-network-v2`, advances with `advanceFromChecked` plus `armManualCheckpointGate` inside `withProgression`, and asserts the armed gate record field by field plus the existing pre-gate STATUS file.
U2-3: The v1 line `hooks.setCheckpointGate({ blueprint: 'satellite-network', phase: 'network-human-gate', phaseIndex: 15, skill: 'manual' })` is untouched.
U2-4: `bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts --to-gate` exits 0 with a `network-human-gate` pass row. Section 7 commands pass.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (pattern to copy: `runOnce` env setup plus the current `TO_GATE` block and its report row)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (landed `armManualCheckpointGate`, `advanceFromChecked`, `withProgression`, `applyPendingCheckpointToStateContent`)
- `.claude/hooks/infrastructure/hook-state-core.ts` (`getStateMdPath`, `CheckpointGateState`)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phase order)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open `docs/reference-index.md` only for a gap in this list.

## 4. Change list and needed interfaces

One file: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `TO_GATE` block only.

Replace the direct `hooks.setCheckpointGate(...)` call with this production path, keeping the surrounding timing and report-row shape:

1. Import `withProgression`, `advanceFromChecked`, `armManualCheckpointGate`, `getCheckpointGate` from the hooks `hook-state.ts` facade and `withLeaseLock` from `session-lease`, using the same `join(REPO, ...)` dynamic-import style as the current block.
2. Resolve the state path with the imported `getStateMdPath()` (never a hardcoded path) and write frontmatter: `mode: blueprint`, `blueprint: satellite-network-v2`, `phase: network-review-verify`, `current_phase_index: 10`, `phase_entered_at: Date.now()`, `blueprint_bindings: { network_id: fixture-network-2026-q1 }`, `selected_extension_ids: []`. The run root already symlinks `.claude`, so the real v2 manifest resolves.
3. Run `withLeaseLock(null, () => withProgression(...))`: inside, resolve effective phases with `parseEffectivePhases(snapshot)`, call `advanceFromChecked('network-review-verify', phases, snapshot, content)`, resolve the entered index from `advancement.to`, call `armManualCheckpointGate`, and fold the pending block after `advancement.write` when armed. Throw on any non-advanced outcome.
4. After the call, read `getCheckpointGate()` and assert all five gate fields plus the STATUS file at `join(ctx.artifactRoot, 'STATUS-preapproval.html')`.

Chunks that must land first: U1 core arming. Paths this unit owns: `run-fixture-network.ts` only. Shared test resource: none. Consumed output: U1 `armManualCheckpointGate` signature from the plan.

## 5. Do-not, reasons and exceptions

- Do not touch `execGate` or the `:499` v1 line; v1 is frozen. Exception: none.
- Do not change hook runtime files or `checksums.json`; U1 owns them. Exception: none.
- Do not change the step table, determinism compare, or child-run protocol. Exception: none.
- Do not hardcode the state path; the run root moves per run. Exception: none.
- Do not open or write `.env` files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Reasons restated: frozen v1, clean unit boundaries, per-run paths, no secrets in worktrees. Exceptions restated: only a revised brief from B changes scope or an interface.

## 6. Ordered steps

Step 0 names no criterion: run `bun install` in the worktree, then show red by grepping the `TO_GATE` block for its direct `setCheckpointGate` call.
Step 1 (run-fixture-network.ts, U2-1, U2-2): rewrite the block per section 4, keeping the report row id `network-human-gate` and status pass.
Step 2 (run-fixture-network.ts, U2-3): diff-confirm the v1 line is untouched.
Step 3: run section 7 commands, fix within this brief, then commit only the one owned file.

Advisory size: about 1 file and under 8 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root with the `./` prefix and a 600s timeout:

```text
bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts --to-gate
```

Then the changed-test command with the supplied base:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
bun run hooks:parity && bun run contracts:verify
```

Do not run the full selftest; B runs it.

## 8. Done-when, evidence and report

Done when U2-1 through U2-4 hold with pasted command results and one commit on the worker worktree containing only the owned file. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
