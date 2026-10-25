# Seat B rebuttal

## Corrections

**F1, I1 is not proven at the whole-check boundary.** My 39.6% measurement covers nine commands, not complete cheap or leaf-loop latency. Whole cheap was a 24.7% projection against the historical 35.748 s median. Against the map's newer 26.7 s solo baseline, the same 8.834 s saving projects 33.1%, still unmeasured end to end. D1 must not label I1 a demonstrated ≥20% leaf-loop improvement. I did not measure the “four runs per leaf” statistic or establish that no other single item could cut total verify by 20%, so remove B's attribution to those broader claims.

**F2, I1's existing tests do not remove its text pins.** `verify-aliases.test.ts:318` explicitly requires a sequential prefix, and `browser-owner.test.ts:456` requires a direct textual reference in cheap. Coverage/duplicate tests detect missing or repeated checks but cannot make those assertions accept grouping. The leaf must adapt the affected assertion to actual reachability. Also drop “tsc build info” as an evidenced current shared-write risk: `tsconfig.base.json:7` sets `noEmit`; `rg -n '(incremental|composite|tsBuildInfoFile)' tsconfig*.json` returned no matches. Contract refusal-ledger writes remain real (`contracts-verify.ts:1352`).

**F3, I2's arithmetic and quality claim need correction.** Saving 38 s from 98.2 s is **38.7%**, not 61%. Removing one complete 60 s stall would be 61.1%. Reducing the named test from 68.1 s to 15 s saves 53.1 s, or **54.1% of the suite**. These are different targets. A permanent no-op click is not silently accepted today: `playback-probe.test.ts:180–190` retries then asserts an observed pause. Product code also intentionally retries and reports failure when no pause follows (`playback-probe.mjs:570–585`). Recovering a missed first click does not by itself prove a hidden product defect or a quality gain. Keep this as a speed diagnosis until the particular missed transition is traced.

**F4, I3's 20% claim is not established, and one delayed-fetch fixture does not remove its risk.** Ten 500 ms waits explain 5 s in one case, not by themselves the claimed 35–45 s saving from the 89.7 s suite. Instrument total wait time before predicting that reduction. `unchanged-output.ts:650–657` records completed responses, while `:641–645` tracks active interception handlers. Neither observes a future request before it starts. After capture, listeners are removed (`:691`) and the context is closed (`:779`). An empty handler set immediately after navigation can therefore omit a request that the current idle window would include. A fetch at 300 ms tests one delay, not equivalent capture semantics. Re-rank this as investigation, not an approved optimization leaf.

**F5, I4's component speedups do not establish a ≥20% merge-wall reduction.** Using the map's own savings and current lane positions (`package.json:179,181,222`), the recorded solo lane walls `175.5 / 198.0 / 211.4 / 214.9` become approximately `145.9 / 198.0 / 174.2 / 131.9` before another re-deal. Rest-b then limits core to 198 s: **7.9% faster core, 7.0% faster total verify**, not 20%. `test:meta-content-coverage` is already a separate core member, so its 63→35 s saving does not shorten those four lanes. Perfect rebalancing would give an optimistic 162.5 s average lane and 21.7% total gain, barely above the bar before contention and other core members. I ran Python arithmetic for these values. The source baseline is the report's “Commands and full-run results” section, `issues/closed/verify-revisit/verify-lanes-rebalance/implementation/report.md:36`. Keep the per-suite experiment, but separate adding concurrency from a subsequent measured re-deal. I4 is not yet a proven merge-wall win. Also “the only item that moves the merge-verify wall” is false literally: I1 shortens its serial cheap stage too (`package.json:182`).

## Revised ranks and threshold status

| Item | My rank | Does it clear its claimed 20% boundary? |
| --- | ---: | --- |
| I1 | 1 | Yes for the measured affected batch. Whole-cheap speed remains projected. Whole leaf-loop latency is unproven. |
| I4 | 2 | Reported component reductions exceed 20%, but were not established on clean green runs. Whole-verify ≥20% remains an optimistic hypothesis requiring re-deal and measurement. |
| I2 | 3 | A plausible ≥20% suite-speed target, not yet a measured improvement. No demonstrated quality improvement. |
| I3 | 4 | Neither ≥20% suite speed nor equivalent capture coverage is established. Keep as investigation only. |

## D1–D4

**D1:** Give each item a named complete-command denominator. Accept ≥20% cheap or suite speed as a scoped win, but report full-verify savings separately. Do not convert component gains into leaf-loop or merge-throughput claims without measuring those boundaries.

**D2:** Prefer two lanes for I1. The measured design overlaps one sequential static lane with browser-owner. Full cheap parallelism is a separate, unmeasured proposal that needs its own shared-write and contention proof.

**D3:** Do not authorize new capture wait semantics on the current evidence. First define which requests the comparison must include and measure the removable wait budget.

**D4:** Keep a ranked list in one chart, but order the shared scheduling work I1 → I4 and serialize performance measurements. Both touch `package.json` and change host contention, so simultaneous benchmark leaves would spoil attribution. I2 can be diagnosed independently. I3 should remain investigative until F4 is resolved.

No additional measured candidate to add.
