# Fork rebuttal, slot B: exits (2026-12-03)

Read: exits-merged.md only. Paths are relative to `.claude/`. Q1 and Q3 as merged: accepted.

## Disagreement

**Q2, option 2b fails the no-idea case and keeps a halt with no exit.** 2b acts only where a refresh idea exists. `predeploy-dilutor-swap.ts` writes the withdrawal as its first ledger write (`skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:153`) and can then halt `PREDEPLOY_NO_CANDIDATES` (`:245`, `:344`) with no idea opened. The page still links the withdrawn URL, no idea resolves, and 2b's drop never runs. 2b keeps `WITHDRAWN_DILUTOR_LINK` as a backstop for exactly this case, and all three slots agreed its remedy line goes. That leaves a halt with no remedy, which is the stuck state #1003 reports and the hand edit signpost 4a rules out. Option 2a covers it because it acts on `withdrawnRows` (`skills/write-satellite-content/scripts/verify-network.ts:1137-1186`), which needs no idea.

If the halt is kept for read-only peers only (C's position on peers), it must say so in code and name a remedy the operator can run in the peer's own network. A halt in this network for a page this network cannot write blocks the walk on another network's state.
