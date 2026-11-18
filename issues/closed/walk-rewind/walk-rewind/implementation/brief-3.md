# Brief 3: orchestrator docs — delete phase_reset, teach rewind (U3, wave 1)

## 1. Goal

Delete every `phase_reset` reader and the dangling Full Phase Reset Protocol
reference from the orchestrator docs, and teach the orchestrator the new
go-back command `rewind-phase.ts`. Plan decision D9. Leaf criterion 5 (doc
half).

## 2. Numbered acceptance criteria

1. `grep -n 'phase_reset\|Step 0a\|Full Phase Reset'
   .claude/workflow/orchestrator/invoke-contract.md
   .claude/workflow/orchestrator/interaction-checkpoints.md` prints nothing.
2. `invoke-contract.md` Step 8 names `rewind-phase.ts --to <phase>` among
   the checked tuple writers with one sentence on going back to an earlier
   phase; the progression-tuple guard sentence still reads correctly.
3. `parallel.md`'s tuple-writer enumeration (currently: "the progression
   tuple moves only through `advance-phase.ts` and `enter-blueprint.ts`")
   names `rewind-phase.ts` too.
4. `interaction-checkpoints.md`'s post-phase checkpoint state-update text
   keeps the `revision` guidance and loses only the `phase_reset` bullet.
5. `orchestrator.md`, `startup.md`, `state-and-modes.md`, `handoff-schema.md`
   unchanged (they carry no reset text).

## 3. Read-first list

- `.claude/workflow/orchestrator/invoke-contract.md` — "### Step 0a: Phase
  Reset Check" ~line 16; Step 8 ~line 184.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` — the
  "**Phase Reset:**" bullet ~line 184 inside Post-Phase Checkpoint
  Protocol step 1.
- `.claude/workflow/orchestrator/parallel.md` — line ~125 tuple enumeration.
- `.claude/workflow/scripts/reconcile-phase.ts` docstring (for how a
  checked writer is described to the agent).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

### `invoke-contract.md`

- Delete the whole `### Step 0a: Phase Reset Check` section (heading +
  "Read the `phase_reset` block from `/.spec/orchestrator/state.md`.").
- Step 8: the writer enumeration ("The checked writers are
  `advance-phase.ts`, `enter-blueprint.ts`, and `reconcile-phase.ts` in
  `.claude/workflow/scripts/`, the last for a stale index or a missing
  entry time.") gains `rewind-phase.ts`; append one sentence: a walk goes
  back to an earlier phase only through `bun
  .claude/workflow/scripts/rewind-phase.ts --to <phase>` — it keeps the
  blueprint, bindings and selected extensions, prunes the records of the
  phases it abandons and refuses while a dispatch is unfinished or a
  blueprint call frame is open.

### `interaction-checkpoints.md`

- Delete the `**Phase Reset:**` bullet in step 1 of the Post-Phase
  Checkpoint Protocol (the `phase_reset.phases_remaining` text and its
  `state-and-modes.md` "Full Phase Reset Protocol" link — the target
  section does not exist).

### `parallel.md`

- Line ~125: "the progression tuple moves only through `advance-phase.ts`
  and `enter-blueprint.ts`" → name `rewind-phase.ts` as the third
  (e.g. "…and `rewind-phase.ts` for a move back to an earlier phase").

## 5. Do-not, reasons and exceptions

- Do not edit `.ts` files or tests — U1/U2 own code and tests.
- Do not rewrite surrounding prose beyond the named spots; minimal diff.
- Do not touch `orchestrator.md`, `startup.md`, `state-and-modes.md` —
  verified clean of reset text.
- Do not mention `phase_reset` anywhere new (including in your commit
  message wording inside files is fine, but no file content).
- Do not run `git stash`. To set work aside: WIP-commit then
  `git reset --soft a6c0212e58` before your final commit so A's
  cherry-pick carries one commit.
- Keep the diff inside the three named files only.

## 6. Ordered steps

Advisory size: ~3 files, ~8 turns.

1. Delete Step 0a and update Step 8 in `invoke-contract.md`.
2. Delete the Phase Reset bullet in `interaction-checkpoints.md`.
3. Update the writer enumeration in `parallel.md`.
4. Run the greps in section 7; iterate until clean.

## 7. Commands

```bash
grep -n 'phase_reset\|Step 0a\|Full Phase Reset' .claude/workflow/orchestrator/invoke-contract.md .claude/workflow/orchestrator/interaction-checkpoints.md || true
grep -rn 'rewind-phase' .claude/workflow/orchestrator/invoke-contract.md .claude/workflow/orchestrator/parallel.md
```

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the
printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

The first grep prints nothing, the second shows the new references, one
commit on the worker worktree HEAD containing only the three named files;
report below.

Changed files and reasons: `.claude/workflow/orchestrator/invoke-contract.md` (deleted Step 0a Phase Reset Check; Step 8 checked-writer list gained `rewind-phase.ts` plus the go-back sentence), `.claude/workflow/orchestrator/interaction-checkpoints.md` (deleted the Phase Reset bullet with the dangling Full Phase Reset Protocol link; Revision bullet untouched), `.claude/workflow/orchestrator/parallel.md` (tuple-writer enumeration now names `rewind-phase.ts` for a move back to an earlier phase). Commit fb13e7e2cb94fec205f2cf2e49140cccd93ac105, 3 files, one commit.
Tests run: `akrogon run-check --name phase-reset-grep -- grep -n 'phase_reset\|Step 0a\|Full Phase Reset' invoke-contract.md interaction-checkpoints.md || true` → check phase-reset-grep: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-rewind/walk-rewind/implementation/check-phase-reset-grep-1794994227629-3793721.log (no matches printed). `akrogon run-check --name rewind-references -- grep -rn 'rewind-phase' invoke-contract.md parallel.md` → check rewind-references: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-rewind/walk-rewind/implementation/check-rewind-references-1794994227782-3793988.log (invoke-contract.md:180 and parallel.md:125 match).
Known limitations: `.claude/workflow/scripts/rewind-phase.ts` does not exist at this base commit; another worker (U1/U2) owns it. Read-first `ponytail.md` does not exist anywhere under the issue or worktree.
Unverified criteria: none
