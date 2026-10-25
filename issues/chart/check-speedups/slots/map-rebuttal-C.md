# Rebuttal, seat C

Only disagreements. New measurements below are mine today at load ~0.4, in the shared tree (same pre-existing dirty-tree fails in both modes of every A/B run, noted where relevant).

## Wrong or mis-attributed claims

1. **I2 gain is stated backwards.** Map: "~38 s off a 98 s check (−61%)". Arithmetic: 98.17 − 60 = ~38 s remaining, ~60 s off. 38 s off would be −39%.
2. **Shared baseline "(A,B,C)" for "cheap runs a median of 4 times per leaf (p90 10)".** C2 never computed per-leaf run counts. C2 supports only the 27-36 s median and the totals (699 leaf cheap runs, 6.2 h, `issues/verify-runs.jsonl`).
3. **I4's magnitudes are load-mismatched before/after pairs, and two of its five suites do not clear 20% on an idle baseline.** My idle A/B today (`bun test` vs `bun test --parallel=4`, same targets as the package scripts):
   - `test:satellite-network`: 28.3 → 23.6 s (−17%, 127 tests, exit 0 both). C-r1's "106 to 23" compares a loaded sequential run with an idle parallel one. Fails the 20% bar idle.
   - `test:meta-content-coverage`: my idle sequential run is 40.8 s, not 63 s. Per-file sums from that run: `storefront-evidence.test.ts` alone is 31.5 s of the 40.5 s timed total (the three 10.5 s tests are all in that one file, `storefront-evidence.test.ts:92,244,292`). Bun `--parallel` shards files, not tests within a file, so the floor is ~31.5 s plus the sequential `test-meta-content-coverage-cases.ts` second half of the script. Best case ≈ −20%, not −44%.
   - The other three do clear 20% idle: `test:satellite-update-discard` 6.1 → 2.5 s (−59%, exit 0 both), `test:satellite-network-plan` 23.0 → 12.9 s (−44%, same single pre-existing fail both modes), `test:cf-pages-deploy` 13.0 → 7.6 s (−42%, exit 0 both). Absolute savings are 3.6, 10.1 and 5.4 s, much smaller than C-r1's loaded deltas imply.
4. **I4 does not clear 20% on its claimed axis (merge-verify wall), against the map's "only item that moves the merge-verify wall" and A's "only candidate that could".** The three suites sit in rest-a (discard), rest-c (plan, cf-pages) and rest-d (satellite-network) per `package.json` `framework:verify:rest-*`. Idle lane savings total ~24 s spread over three lanes whose poles are 211-215 s. Even a perfect re-deal spreads that to ~6 s per lane, about −3% on the pole, before any whole-run contention discount (the selftest-shard precedent: faster in pieces, 295 s vs 284 s whole, per the lanes report the map already cites). 20% of core needs 43 s off the pole. I4 cannot reach it.
5. **I1 risk list overstates two pins and understates one.** `browser-owner.test.ts:456` only asserts the `framework:verify:cheap` string contains `test:browser-owner`. Full `--parallel` keeps that token and passes as-is; B's two-lane version with nested lane scripts would break it. The contracts ledger write (`contracts-verify.ts:1352`, `appendLedgerLine`) is inside the single `contracts:verify` member, which runs once per cheap in either mode; parallel cheap adds no second writer. The real pin is `verify-aliases.test.ts:318`, which asserts cheap starts with `bun run --sequential --no-exit-on-error `; every I1 variant must edit that test on purpose, existing tests at :332,377,382 do not remove it.
6. **Correction to my own C2 claim, which strengthens I1:** my sequential cheap run did not fail only on backlink-audit-spine. Five members fail in this shared tree (`test:schema-version-bumps`, `test:backlink-toxicity-spam-kits`, `test:backlink-disavow-build`, `test:backlink-disavow-tail-build`, `test:backlink-audit-spine`). I ran the full-parallel variant today: `bun run --parallel --no-exit-on-error` over the same 20 members, **14.1 s vs 26.7 s sequential (−47%), with exactly the same five failing members and no new failures**. One run is not the leaf's full proof, but it converts C's −44% projection into a measurement and weakens the case for B's two lanes (projected −24.7% whole cheap, close to the bar and unmeasured as a whole).

## Drop, merge, re-rank

- **I4: re-rank last and split.** Drop `test:satellite-network` and `test:meta-content-coverage` from it (point 3). Keep only adding `--parallel=4` to `test:satellite-update-discard`, `test:satellite-network-plan` and `test:cf-pages-deploy`, gated on a whole-run keep-rule (full `framework:verify` wall and fail set vs a same-day idle baseline), since solo gains inside an already-parallel core may not transfer. Drop the "then re-deal the rest lanes" half unless the whole-run result actually moves a pole; re-dealing for ~6 s/lane is churn. As written (five suites plus re-deal) it is also not one small leaf.
- **I5: drop** (as the map proposes; listed here only because my ranking below excludes it).

## My ranks and 20% verdicts

| Rank | Item | Clears 20%? |
|---|---|---|
| 1 | I1, full-parallel cheap | Yes on cheap and leaf-check latency, now measured: 26.7 → 14.1 s (−47%) idle, same fail set. No on full verify (~5%). |
| 2 | I2, playback 60 s burn | Yes on its check: 98.2 → ~38 s (−61%), if the leaf's diagnosis holds. No verify-wall effect today (parallel member below the lane pole). |
| 3 | I3, networkidle floor | Probably on `test:cf-workers-deploy` (est. −40 to −50%), but uninstrumented; the only item needing a product-behaviour decision. |
| 4 | I4, split version above | Yes on three individual suites idle (−42 to −59%). **No on merge-verify wall** (~−3% after a perfect re-deal, before contention). |

## D1-D4 where I differ

- **D1:** If the bar is merge-queue wall, the honest answer is that no item on this list clears 20%, including I4 (point 4). The map's framing leaves I4 as a live "could". Judge the bar on the changed check or leaf-loop latency, or expect a bigger, multi-leaf core-pole programme, not one leaf.
- **D2:** Full parallel, not two lanes (point 6 measurement; point 5 pin direction).
- **D4:** I1 and I4 both edit verify script lines in `package.json`; run them in parallel leaves only with an expected rebase on that file, or sequence I4's script edits after I1. I2 (`playback-probe.test.ts`) and I3 (`unchanged-output.ts`, deploy tests) are path-disjoint from both.
