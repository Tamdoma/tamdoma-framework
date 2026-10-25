# Seat B: one candidate worth taking forward

## O1. Overlap static validation with the browser ownership check

**Recommendation:** change the cheap-check scheduling so its existing static checks run in one sequential lane alongside `test:browser-owner`. Keep the pin/schema prerequisites and remaining fixture checks in their present order. This is one scheduling change, with no checks removed and no product behavior changed.

Files: `package.json:177` (`framework:verify:cheap` and small composition aliases), plus the affected alias assertions in `.claude/hooks/tests/verify-aliases.test.ts` and `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`. Keep concurrency at two lanes. Do not fan every cheap check out independently.

### Baseline and measured gain

At HEAD `746bb3f87810cf180dd29e998a14a3d86238075e`, I ran the same nine commands serially, then as two lanes, then reversed that order for a second pair. The static lane was, in this order:

`hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck contracts:verify lint skills:scan sections:scan`

The other lane was `test:browser-owner`. Each command was invoked as `bun run <name>`. Python `time.perf_counter()` measured elapsed wall time, and `ThreadPoolExecutor(max_workers=2)` overlapped the complete static lane with the browser command. All 36 command invocations exited 0. Every browser invocation ran six passing tests.

| Pair | Existing serial batch | Two lanes | Reduction |
| --- | ---: | ---: | ---: |
| 1, serial then parallel | 22.294 s | 13.460 s | 39.6% |
| 2, parallel then serial | 36.508 s | 15.473 s | 57.6% |

The host became busier during pair 2. Do not sell its larger percentage as a stable gain. Pair 1 gives a measured saving of **8.834 seconds** for the affected batch.

Historical whole-cheap baseline: `issues/timings.jsonl` has **63 successful cheap checks since 2026-10-24T00:00Z, median 35.748 seconds**, last observation 2026-10-25T09:31:09.047Z. Reproduce:

```python
import json, statistics
rows = [json.loads(line) for line in open("issues/timings.jsonl")]
times = [r["duration_ms"] for r in rows
         if r.get("kind") == "check_end" and r.get("name") == "cheap"
         and r.get("exit") == 0 and r.get("ts", "") >= "2026-10-24"]
print(len(times), statistics.median(times) / 1000)
```

Expected whole-cheap gain: `8.834 / 35.748 = 24.7%`, projecting **35.748 → 26.914 seconds**. This combines a local scheduling experiment with a historical baseline. **It is an estimate, not a measured end-to-end result.** The affected batch itself already cleared 20% in both pairs. Axis: speed. CPU cost and output quality are not claimed to improve. Full `framework:verify` will save seconds, not 20% of its several-minute runtime.

### Why the waste exists

- **F1:** `package.json:177` puts static compilation/scanning and the browser check into one `--sequential --no-exit-on-error` list. They cannot overlap today.
- **F2:** browser ownership tests include five executed 1.5-second sleeps at `browser-owner.test.ts:250`, `:304`, `:395`, and `:413` (the last runs twice). That is 7.5 seconds of intentional waiting. The complete browser command measured 13.487 seconds in an initial baseline run. Static work can use that time without shortening the waits.
- **F3:** the four typechecks use `tsc --noEmit`; scanners read source, and contract verification may append refusal evidence through `contracts-verify.ts:1352`. The browser tests use private temporary lanes (`browser-owner.test.ts:30`, `:174`). There is no demonstrated producer/consumer dependency between these two lanes. All four overlap/serial experiments passed, but that is bounded evidence, not a proof against every race.

### Risks and what addresses them

- **R1, hidden failure or dropped check:** reuse Bun's existing `--parallel --no-exit-on-error` composition. Existing coverage and duplicate-run checks in `verify-aliases.test.ts:332`, `:377`, and `:382` already cover missing/duplicate checks. Do not add a second inventory.
- **R2, tests pin script text:** `verify-aliases.test.ts:318` pins the sequential prefix, and `browser-owner.test.ts:456` requires a direct textual browser reference in cheap. Keep the outer cheap stage sequential, and update the browser reachability assertion to recognize grouping through the existing alias traversal. Do not disable browser coverage to make the assertion pass.
- **R3, host contention or future shared writes:** overlap only the sequential static lane with browser ownership, leave fixture checks outside this overlap, and benchmark under actual leaf pressure. The leaf must reject the proposal if whole-cheap savings fall below 20% or any unchanged green run becomes red. Contracts' ledger writes and browser temporary roots must remain independent.
- **R4, weakened cleanup proof:** retain all browser waits, kill paths, and assertions. The 1.5-second wait at `browser-owner.test.ts:239` deliberately exercises cleanup after Chromium clears its environment tags. Removing waits blindly would change the test's meaning.

### Leaf proof

- **A1:** on the same fixed base and dependency/runtime setup, run at least three alternating before/after pairs of the complete `framework:verify:cheap`, with the lifecycle's real `AKROGON_BASE`. Record wall time, individual command completion, and exit codes. Accept only if after median is at most 80% of before median with every existing check still reached once. Separately run the normal full verify gate.
- **A2:** plant a real TypeScript error in one overlapped typecheck target in the isolated proof checkout. Cheap must exit nonzero while retaining the failed command's diagnostics, and full verify must refuse to proceed into core (`run-verify-stages.ts:112`). Restore the plant afterward.
- **A3:** make the browser cleanup implementation deliberately fail to kill an owned browser in the isolated proof checkout. Its existing kill/death assertion must still fail through the new grouped cheap command. The test cleanup must remove the planted survivor. No new product test is needed for this scheduling-only change.

Confidence: **high** that the affected batch can improve by at least 20%, **medium** that the complete cheap command clears 20% under normal shared-host pressure. A full-command paired result below that threshold, or evidence that these lanes share mutable inputs, changes the recommendation.

## Material forks for the operator

**D1:** Is the acceptance boundary the cheap check, or total leaf/merge elapsed time? This proposal targets cheap-check wall time. It does not establish a 20% improvement in the whole development lifecycle.

**D2:** If a cheap-check improvement qualifies, approve one scheduling leaf with the measured 20% acceptance gate. Do not chart a wider verification redesign from this evidence.

## Practitioner questions

**Q1:** Does the gain hold with the usual number of active leaves and their Chrome processes on this host?

**Q2:** Does the grouped command preserve failure propagation, complete diagnostics, cancellation, and once-only coverage under the pinned Bun used by lifecycle checks? The direct shell reported Bun 1.4.4, while `bun run test:browser-owner` reported test runtime 1.4.3-canary.1. Benchmark through the real lifecycle entrypoint rather than assuming those runtimes are interchangeable.

## Evidence tiers

- **E1, operator:** the supplied brief defines one small change and the ≥20% objective. The operator still chooses the denominator in D1 and whether to enable autopilot.
- **E2, better-than-training:** F1–F3 source inspection, the timing-log query, four local scheduling measurements, command exit codes, and existing assertion behavior. The table records observations from this session, not committed benchmark artifacts. No repository source/configuration files were changed.
- **E3, model-knowledge/inference:** the 24.7% whole-cheap projection, the expectation that a two-lane composition is safe, and the proposed acceptance/negative controls. These require leaf verification before being called proven.
- **E4, practitioner:** no external practitioner evidence was consulted. Q1–Q2 are the operational checks still needed.

I am returning one candidate because its scheduling benefit was directly measured. The schema flake list and potential browser-wait reductions did not receive comparable causal proof and should not be offered as established ≥20% wins.
