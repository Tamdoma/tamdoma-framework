# Review B: locked-state-mutations

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: c2f1bd27b

## Verification evidence

- Write boundary: grep over `.claude/hooks/infrastructure` + `.claude/workflow/scripts` (tests excluded) shows `writeHookState` only at hook-state-core.ts:246 (recovery), :364 (definition), and the facade re-export. `withState` absent. Criterion 1 met.
- Lost-update test: `bun test --isolate ./.claude/hooks/tests/hook-state.test.ts -t "concurrent locked mutations"` → 1 pass. Mechanism verified: parent-held lock forces both children to read empty state pre-change, so the second `writeHookState` drops `pending_log_reads` via `preserveStrictOwnedState` — deterministic fail on base.
- Renewal test: `-t "renewed pending-log"` → 1 pass; control case deletes dead entry.
- Baseline decisions: `bun test --isolate ./.claude/hooks/tests/pending-log-read.test.ts` → 13 pass; the 9 recorded decisions (WARN@4, BLOCK@5/6 reported; silent in-flight; silent+deleted dead) reproduced.
- Full suite (report): 1362 pass; parity 13 pass; contracts ok; typecheck clean.
- Checksums: reran `generate-checksums.ts` on reviewed head — only `_generated` timestamp differs; committed checksums match committed bytes.
- No AREA.md files in diff; index check not applicable.

## Findings

- N1 (Nit): `approveCheckpoint` deletes `state.checkpoint_gate` under the lock without checking it is the same gate that was prepared. A gate cleared and re-set between the pre-read and the mutation would be deleted and signaled as the stale gate. Pre-existing race shape (old code had it worse — it overwrote with stale state); narrowed, not introduced. No gate identity token exists to fix this cheaply.
- N2 (Nit): `updateToolCallCount` now persists state on every call even when there are no pending entries (no-op write). Accepted by the binding decision ("no-op callbacks still persist"); noted for the record since it runs on every tool call.

## Verdict

nits — all done-criteria verified, no blocking defect.
