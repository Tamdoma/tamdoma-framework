# Rebuttal B: temp-root-restore (#705)

Checked 2026-11-19 at HEAD 682e96b9e.

- D1 (Q1 O1, "returns env to the newest root still open"). I contest this half of the merged O1. A root left open by a timed-out case or a mid-setup throw is in that list. When the next case cleans up, env goes back to the leaked root, so code between cases resolves into a root the lock says must not matter. My map restores the pre-test values instead. The stack is only needed if a file opens a file-scope root and a per-case root at the same time. I found no such file: a grep for files with a top-level call plus further calls returned none (heuristic, low confidence). Ask: A names one importer that nests roots, or the leaf drops the stack and keeps "owner restores baseline, non-owner leaves env alone".
- D2 (C, `resetWorkspaceCache()` on restore). Not needed in the helper as a separate step. `setTestSpecRoot` already calls it (`.claude/hooks/infrastructure/paths.ts:314-317`). If the helper must reset the cache, it should set env through that function, not add a second call site.
- D3 (Proof c). The merged case "first case times out with a body that later cleans up" depends on timers. This chart exists because of load flakes (`issues/chart/verify-load-flakes`), so a timer-ordered proof will flake under the same load. Make the order explicit: case 1 awaits a module-level promise that only case 2 resolves, so it always times out. Case 2 creates its root, resolves the promise, awaits case 1's "late body finished" promise, then asserts its own env and files. No sleep decides the result.
- D4 (Proof c, location). The case "writes through the snapshot path" belongs in the discard suite's tests, not in the harness tests. A harness test that imports satellite-network production code ties the helper to one workspace.
- D5 (C only, `bindEnv: false`). Still contested. It adds a second mode to the helper (env-bound and not), and the owner rule already covers the reported failure.

No other disagreement. Reading R1 plus the discard path (O1+) is my position.
