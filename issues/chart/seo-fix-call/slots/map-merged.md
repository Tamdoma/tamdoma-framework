# Merged opening map: seo-fix-call

Sources: map-A.md, map-B.md, map-C.md. Tags name the slots that hold each line.

## Agreed facts

- Same-workspace caller and callee share one `orchestrator/state.md` and one `.hook-state.json`. `enterBlueprintChecked` writes a leaving receipt, deletes the caller's dispatch records and armed gate, and resets tuple, bindings and extension selections. Nothing restores them. (A,B,C)
- Tuple-only restore (`entry_phases` plus `--at`) is not a fix, because records, gate and selections are lost. (A,B,C)
- Moving technical-seo-fix into the seo package is wrong, because it is a website-side consumer by contract. (A,B,C)
- No other same-package call exists. There are six blueprint call edges plus one extension call phase (`journey-strategy-buildout`, cross-workspace). The refs test does not enumerate extension-inserted call phases. (B,C)
- Return logic, if built, belongs in checked progression code beside `enterBlueprintChecked`, behind a thin CLI, under the lease and progression lock. Activation and the blueprints cannot own it. (A,B,C)
- History: the June design (commit e9beae750, operator-approved) intended this exact same-workspace call and rejected "run the fix as a later walk" because it fails mid-walk return. The September tuple guard (afe70c7c6) removed the restore mechanism. (A)

## D1 same-workspace handling

- **Real call, whole caller state parked and restored** (A,C). A: move the caller's two orchestrator files aside at call open, enter the callee fresh, put them back byte for byte at return or abort. Same semantics as cross-workspace, with nothing rebuilt. C: park `state.md` plus `.hook-state.json` and restore. Cost: a new checked operation pair in sensitive state code, for one callee today (C).
- **Refuse same-workspace calls and inline the fix phases into the three callers** (B recommended, C alternative). This removes caller replacement with no runtime state. Cost: four homes for the same five phases, so they drift (C), and `redirect-continuity` and the EmDash branch must be carried into each caller (A,B).
- **Refuse, drop `seo-fix-call`, run the fix as the next walk** (A, rejected). This is the June fallback the operator rejected. Indexing would come before the fixes.
- **Per-call orchestrator directory through path resolution** (A, rejected). It crosses 28 hardcoded orchestrator path sites.
- **Extension carrying the five phases** (C, unproven; A, rejected). An extension cannot nest `redirect-continuity`, and selection timing after the audit is unproven.
- **Package move** (A,B,C rejected).

## Sub-forks under a real call

- What is saved: the whole caller orchestrator state, not a reconstructed frame (A,C). B lists the same contents (bindings, entry time, gate, pending text, selections, records) as what a snapshot must cover.
- Pending caller handoffs: refuse callee entry while they are pending, which is the existing switch rule (A,C).
- Callee after abort: keep it parked and inspectable or resumable, or discard it after its receipt (C D4, A D2, B R3). Open.
- Restore index drift: A says the byte-exact restore plus the existing startup rule and `reconcile-phase.ts` repair by name. C says restore by name in the new operation.
- Crash mid-swap: the live side must be identifiable, and startup step 5 halts on mismatch (A,C). B wants durable transition stages, replay-safe return, and an interruption test at each boundary.
- Point-of-use refusal: `enter-blueprint.ts` refuses when a same-workspace frame is open and the live state is still the caller's (A).

## Pitfalls and what removes them

- Records, gate and selections lost: removed by the whole-state park (A,C).
- Wrong caller landing: removed by a scenario done-criterion driving a real caller through return, gate approval and `url-indexing` (A,B,C).
- In-process hook-state cache during the swap: removed by running the swap under the hook-state lock and lease (A).
- Receipt consumers treating the caller walk as ended: removed by never running checked entry over the caller's state, which writes no caller receipt (A). C flags it as uninspected.
- Consumer projects get the fix only on sync: operator step, outside the leaves (C).

## Split

- Real-call route: L1 checked park/return pair plus refusals, synthetic proof. L2 protocol words plus a real-caller scenario, blocked by L1 (A,C). B: same two leaves if a real call wins.
- Inline route: L1 inline phases in three callers, L2 same-package guard plus protocol, blocked by L1 (B,C).

## Where slots differ

- D1 pick: A real call. B inline. C says both are defensible and makes the real-call split primary.
- Restore drift: A relies on existing reconcile, C wants restore by name.
