# Brief 2 — unit U3: frozen per-call envelope copy in batch-lane repair (gate-rerun-supersede)

Worktree: /home/ivan/.akrogon/worktrees/framework/gate-rerun-supersede-u3 (detached at leaf HEAD f5e4146c81b02b64cb3201b43737984d466de389)

## 1. Goal

Plan decision D4: `batch-lane.ts repair` stages each emitted repair handoff from a frozen copy of the validated envelope, placed in the gate's receipt dir under a basename unique per `repair` call: `<gate handoff id>.<source envelope basename>`. Reason: gate runs share one receipt folder and overwrite `repairs.json`; a repair record must always resolve to its issuing gate and its own entries, never a later run's envelope.

## 2. Numbered acceptance criteria

1. Two `repair` calls for the same gate with different source basenames (`repairs-N.json`, `repairs.prod-a.json`) leave two frozen copies, each earlier copy unchanged, and each emitted handoff's `inputs.manifest_path` parses (via `parseRepairsEnvelope`) to the envelope that call validated.
2. The emitted `manifest_path` never names the live source file; its basename starts with `<gate id>.`.
3. The batches sidecar keeps living at `<source>.batches.yaml` (existing assertion at batch-scripts.test.ts ~L527 stays true).
4. `GATE_HANDOFF_ID_MISMATCH` and `GATE_RECEIPT_UNBOUND` refusals still fire before the copy is made (existing adapter tests stay green).
5. Committed red tests go green:
   - `repair stages each call from a frozen per-call envelope copy` (gate-repairs-adapter.test.ts)
   - `a repair unit staged from a frozen copy reads complete at close` (same file)
   - `repair emits repair units with extra keys passed through` (batch-scripts.test.ts — the manifest_path block ~L532)
   - `linksOf resolves gate_handoff_id off a frozen-copy manifest_path` (satellite-trial-ledger.test.ts — already green; stays green)
6. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` — `repair` (starts ~L433). Key lines: `rAbs` = resolved source path; `GATE_RECEIPT_UNBOUND` check at ~L451 computes `receiptDir = dirname(rAbs)`; `batchesAbs` ~L475 = `rAbs + '.batches.yaml'`; `manifestRel: relPath(rAbs)` inside `fitFields` ~L563 and again inside `emitHandoffs` ~L620.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `gateReceiptDirs`/`gateRunDir` for what "receipt dir" means (already validated: `dirname(rAbs)` is the bound dir).
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — the two new tests at the file end are the contract; `boundRepairs`/`runRepair` helpers ~L155 show the call shape.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Exactly one file: `.claude/skills/_shared/scripts/batch-lane.ts`.

In `repair`, immediately after the `GATE_RECEIPT_UNBOUND` check passes (after line ~454, before the gate-log checks or after them — your judgment; the design places it after the unbound check):

```ts
const frozenAbs = join(receiptDir, String(gateId) + '.' + basename(rAbs));
copyFileSync(rAbs, frozenAbs);
```

(`join`/`basename`/`dirname` come from `node:path` already imported; `copyFileSync` from `node:fs` — check the file's existing imports and reuse.)

Then replace every use of `rAbs` as the manifest path for emitted handoffs with `frozenAbs`: `manifestRel: relPath(frozenAbs)` in `fitFields` (line ~563) and in `emitHandoffs`' fields (line ~620). `batchesAbs` stays `rAbs + '.batches.yaml'` — the sidecar name is asserted by the sibling test. The source file is never modified.

A second `repair` call re-copying the same source path writes byte-identical content (idempotent by construction); a second round has a different gate id, so no clobbering.

Owned paths: `.claude/skills/_shared/scripts/batch-lane.ts`. No shared test resource. Chunks that must land first: none.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: the criterion tests are committed; a red that stays red after this change is a mismatch returned to A with evidence.
- Do not change `batchesAbs`, `emitHandoffs` batch naming, `probeFit`, or the refusal order of `GATE_HANDOFF_ID_MISMATCH`/`GATE_RECEIPT_UNBOUND` — existing tests pin all of them.
- Do not delete or rename the source envelope; the copy is an add, the source is read-only input.
- Do not add config, flags, or a directory scheme other than `<gateid>.<basename>` in `receiptDir` — locked by the design.
- Standing exclusion: never run `git stash` in the worktree; to set work aside, commit it as a WIP commit, then before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Any deviation needs a revised brief from A first; otherwise return a mismatch with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Run the three targeted test files; note the three frozen-copy reds (`the frozen copy sits beside its source in the bound receipt dir`, the close-test basename assertion, `manifest_path: /.temp/.../repairs.yaml` not starting `gate-test-1.`).
3. Make the change in `batch-lane.ts`.
4. Rerun; all green.
5. `bun run hooks:typecheck`.
6. Commit as one commit: `feat(gate-rerun-supersede): stage repair handoffs from a frozen per-call envelope copy`. No Test-Change trailer (no test file changed by this commit).

Advisory size: 1 file, under 15 turns.

## 7. Commands

```bash
bun test --timeout=30000 --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/batch-scripts.test.ts
bun run hooks:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All criteria green in your worktree; one commit on the detached HEAD; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
