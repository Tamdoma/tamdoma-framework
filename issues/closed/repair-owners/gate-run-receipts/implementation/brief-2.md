# Sub-brief 2 (unit U2): batch-lane repair bound-directory check

## 1. Goal

Make `batch-lane.ts repair` read a receipt only from the directory bound to its gate handoff (brief done-criterion 2; plan decision D4). A receipt from another gate run must still refuse with `GATE_HANDOFF_ID_MISMATCH`; an id-matching receipt outside the bound dir refuses with the new `GATE_RECEIPT_UNBOUND`.

## 2. Numbered acceptance criteria

1. In `repair`, after the existing `GATE_HANDOFF_ID_MISMATCH` check and before the `GATE_LOG_*` checks, compute `dirname(rAbs)` and require it to equal one of `gateReceiptDirs(gateHandoff)` (imported from `./gate-repairs`, U1 landed). Mismatch → `fail('GATE_RECEIPT_UNBOUND:' + <dirname rAbs> + ':' + <first candidate>)`. Order is binding: foreign-id envelopes still hit `GATE_HANDOFF_ID_MISMATCH` first.
2. `gateReceiptDirs(gateHandoff)` — `gateHandoff` is the already-parsed JSON the function holds; pass it directly. The function signature is `gateReceiptDirs(handoff: GateHandoffLike, phaseOutputs?: Record<string, unknown> | null): string[]` — call it with one arg so it resolves `inputs.phase_handoff_path` itself. It returns absolute paths; compare against `rAbs` dirname with the same normalized absolute strings (the fixture uses `/.spec/...` and `/.temp/...` leading-slash fields, resolved identically by both `absPath` and `resolveRepoPathField` in this repo).
3. In `gate-repairs-adapter.test.ts` (this commit): update every existing `runRepair` call whose receipt must pass the bound-dir check to write its envelope inside the bound dir — i.e. into `<fixtureRoot>/logs/<id>/repairs.json` when the gate handoff has only `outputs.log_path`, or `<fixtureRoot>/logs` parent-of-`report_dir` when it has one — matching what `gateRunDir`/`run-dir` produces. Concretely the existing tests' gate handoffs declare only `outputs.log_path`, so the bound dir is `dirname(logPath)/<id>`; write the envelope there (use the new `gateRunDir` export or `run-dir` CLI in the helper — worker's choice, smallest diff wins). This covers: `stale` (mismatch runs first, envelope location irrelevant — still move it for realism), `stale-ok`, `nolog`, `halted`, `noid` (REPAIRS_ENVELOPE_INVALID precedes dir check — still move it), `ok`, `xtra`, `xtra-empty`, `coerce` (parse failure precedes dir check — still move it). The cited brief outcome authorizing these moves: bound-directory enforcement is the brief's criterion-2 requirement; old locations now contradict the new reader contract.
4. Two new adapter tests: (a) a correctly-id-bound receipt under `dirname(log_path)/<id>` is accepted (exit 0); (b) the same id-matching receipt at bare `dirname(log_path)` or a foreign `<id2>` dir refuses `GATE_RECEIPT_UNBOUND` and writes no handoffs. (a) overlaps `stale-ok`; write (b) only if (a) is already covered by the updated existing tests — if `ok`/`stale-ok` land at the bound path, that is (a). Name the concrete consequence for (b): a caller staging a receipt in the wrong directory must not have it accepted as the gate's own.
5. `bun test .claude/hooks/tests/gate-repairs-adapter.test.ts` all green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/scripts/batch-lane.ts` lines 340-470 (the `repair` function; `absPath`, `parseJsonFile`, `jqRender`, `fail`, `isRecord` are already in scope)
- `.claude/skills/_shared/scripts/gate-repairs.ts` in YOUR worktree — U1 landed; read `gateRunDir`, `gateReceiptDirs`, `GateHandoffLike` and use them verbatim
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` (whole file — helpers `gateHandoff`, `runRepair`, `writeJson`, `rootRef`)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` only if a resolution question arises

## 4. Change list and needed interfaces

- `.claude/skills/_shared/scripts/batch-lane.ts`: one import line + one check block (~6 lines) inside `repair`.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`: move existing `runRepair` receipts into bound dirs (helpers may gain a `boundRepairs(...)` writer) + new UNBOUND refusal test.

Owns: those two files. Shared test resource: none. Must land after U1 (consumes its exports); U3 (`advance-phase.ts`) touches different files and shares your wave.

## 5. Do-not

- Do not change the `GATE_HANDOFF_ID_MISMATCH`, `GATE_LOG_MISSING`, `GATE_LOG_HALTED`, `REPAIRS_ENVELOPE_INVALID` refusal lines or their order relative to each other beyond inserting the dir check where criterion 1 places it.
- Do not weaken the id check into the dir check or vice versa — both must exist.
- Do not delete the moved-out receipts' assertions; relocating a fixture is not a content change — keep every assertion (stderr strings, emittedIn counts, byte-identical checks).
- Do not touch `advance-phase.ts`, `test-verify/SKILL.md`, `parallel.md`, `gate-repairs.ts` — other units own them.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from A.

## 6. Ordered steps

1. Read the landed `gate-repairs.ts` exports in your worktree.
2. Add the bound-dir check to `batch-lane.ts repair` (criterion 1-2).
3. Update the existing `runRepair` fixture receipts to bound dirs; run the file — existing refusal tests must still refuse with their original codes.
4. Add the UNBOUND test (criterion 4); red-then-green by temporarily checking: run it against a stash of the check? No — write the test, confirm it fails without the code change via `git stash` only if cheap, else verify by reading. Prefer the real sequence: write test before the code edit in step 2 if practical.
5. Run Commands.

Advisory size: 2 files, under ~35 turns.

## 7. Commands

```bash
cd <your worktree> && bun install --silent
cd <your worktree> && bun test .claude/hooks/tests/gate-repairs-adapter.test.ts
cd <your worktree> && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`AKROGON_BASE=3e9545c2c2aece124e3846e211c80678564a7557`

## 8. Done-when, evidence and report

All green with pasted results; every existing refusal still fires its original code. Commit message ends with `Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts moved repair receipts into bound dirs per bound-directory enforcement (brief criterion 2); added GATE_RECEIPT_UNBOUND case` in the final trailer block.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
