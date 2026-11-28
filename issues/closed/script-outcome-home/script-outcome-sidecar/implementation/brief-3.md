# Brief 3 — U3: repair lane (batch-lane.ts)

## 1. Goal

Implement plan decision D7 in `.claude/skills/_shared/scripts/batch-lane.ts`: the repair lane reads the gate outcome through `readLogFacts` and skips its `matchHaltSignal` body scan when a valid sidecar exists. Make the red sidecar tests in `gate-repairs-adapter.test.ts` pass without editing any test.

## 2. Numbered acceptance criteria

1. `batch-lane.ts repair` replaces `parseLogFacts(gateLog, null)` with `readLogFacts(logField, context)` where context is `contextFromHandoff(gateHandoff, gateHandoff.skill)` when the gate handoff carries a string `skill` (real gate handoffs always do) and null otherwise — malformed input degrades to no id check rather than crashing the lane.
2. The `matchHaltSignal(gateLog)` body scan runs ONLY when `validSidecarFacts(logField, context)` returns null. When a valid sidecar exists, the sidecar outcome decides: FAILED or residue coverage refuses `GATE_LOG_HALTED` exactly as today; DONE/complete dispatches regardless of any HALT lines or residue-shaped text in the log body.
3. A mismatched-id or malformed sidecar surfaces as the read's `UnresolvedLogFacts` throw (non-zero exit, never dispatched) — no special handling beyond not swallowing the throw.
4. Targeted tests pass: `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts -t "sidecar"` — all 5 sidecar tests pass (at base 4 fail, 1 passes; the passing one is the deletion negative control that must keep passing).
5. The full file passes: `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts` — agent-authored gate logs (no sidecar) keep today's halt behavior byte-for-byte (brief criterion 4 pins this).

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` — the `repair` gate-log check (~455-470: `matchHaltSignal(gateLog)` at ~464, `parseLogFacts(gateLog, null)` at ~465, `fail('GATE_LOG_HALTED:'+logField)`), plus how `gateHandoff` is read before it
- `.claude/hooks/infrastructure/log-facts.ts` — the U1 surface: `readLogFacts`, `validSidecarFacts`, `contextFromHandoff`
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — the 5 sidecar tests at the end of the file define exact expected behavior (the `writeSidecarLog` helper shows the exact sidecar file shape)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/_shared/scripts/batch-lane.ts`

Chunks that must land first: U1 (log-facts core) — already on the lane at your creation commit; the interfaces below exist there.

Interfaces you consume (already landed, do not reimplement):
- `readLogFacts(logPath: string, context: LogFactsContext | null): LogFacts` — sidecar-aware, throws `UnresolvedLogFacts` on malformed/mismatched sidecar
- `validSidecarFacts(logPath: string, context: LogFactsContext | null): LogFacts | null` — null = no sidecar file; throws on malformed/mismatched
- `contextFromHandoff(handoff: ParsedHandoff, skillName: string): LogFactsContext` — now carries `handoff_id`

Implementation shape (binding from plan.md D7): compute the context once, then `const sidecar = validSidecarFacts(logField, context)` inside the same flow — when non-null use it as the outcome source and skip the body scan; when null, run today's exact body scan + body facts read. Careful ordering: `validSidecarFacts` throws for malformed/mismatched sidecars, and that throw must propagate (criterion 3) — so do not wrap it in a catch. Note the asymmetry: when the sidecar exists but is malformed, the throw escapes before any body scan runs, which is correct — a malformed script outcome is never silently repaired around.

Check how the current code orders `matchHaltSignal` vs `parseLogFacts` and what `fail` does; keep the exact same refusal strings (`GATE_LOG_HALTED:<logField>`).

Tests you must NOT edit: `gate-repairs-adapter.test.ts` is read-only. If a planned test is wrong or stays red once your implementation is correct, return a mismatch.

Worker worktree creation commit: fe4db3513f30698492a50a3aef63ff4967576374
Shared test resources: none — the adapter harness uses its own scratch fixture root. Parallel unit: U2 (disjoint paths).

## 5. Do-not, reasons and exceptions

- Do NOT edit the test file — planned-test wrongness is a mismatch return. Exception: a revised brief from A.
- Do NOT touch log-facts.ts or any other unit's files. A missing/wrong U1 interface is a mismatch.
- Do NOT weaken the no-sidecar path: the halted-fixture and residue cases for agent logs must behave exactly as today — the full-file run pins this.
- Do NOT swallow the `UnresolvedLogFacts` throw into a `fail()` or a skip — the lane exiting non-zero via the throw is the specified behavior (the mismatched-id test asserts the ids appear in output; the throw's message carries them).
- Do NOT run `git stash` in any form — worktrees share one stash. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's single returned commit.

Restated: tests read-only; no-sidecar behavior frozen; throws propagate; no local interface fixes.

## 6. Ordered steps

1. Read the repair flow in batch-lane.ts around the gate check; read how gateHandoff is loaded.
2. Implement the D7 flow (context derivation, validSidecarFacts branch, scan skip, readLogFacts replacement).
3. Run the targeted sidecar tests, then the full file.
4. `bun run hooks:typecheck` — no new errors in batch-lane.ts.

Advisory size: 1 file, under 15 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line:

- `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts -t "sidecar"`
- `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts` (full)
- `bun run hooks:typecheck` — no new errors in your owned file.

## 8. Done-when, evidence and report

Done when: the 5 sidecar tests pass and the full adapter file passes, work committed as ONE commit on the worker worktree branch. No test file is touched, so no `Test-Change` trailer is needed.

Report with these four lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
