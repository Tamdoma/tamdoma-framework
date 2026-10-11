# Q1: core speed, slot B

## 1. Pick, reason and cost

D1. Start with one scheduling change: remove `test:motion-probe` from sequential rest-a and run it once as a separate core member. Keep its runner, assertions and failure propagation intact. This removes an independently rooted 56.54 s member from the 327.02 s lane without changing production capture semantics or reducing coverage. Cost: package wiring, an ownership check for its fixture dependency installation, and a measured aggregate core run in scratch. Its observations must still precede its four probe processes.

The arithmetic, assuming unchanged member durations, is rest-a **327.02 → 270.48 s**, motion **56.54 s**, Workers **313.37 s**, rest-b **293.19 s**. Core therefore becomes approximately **313.37 s**, saving **13.65 s**, not 56.54 s. This is a projection, not a benchmark. More simultaneous browser work can change all those durations. Adopt only after the complete core run proves a shorter wall time and unchanged outcomes.

D2. For a larger gain, pair D1 with a process-isolated split of the slow Workers tests. The existing three-file boundary is useless for this purpose. Separate the real join-prep/build/capture tests and the unchanged-output capture matrix into disjoint test processes, retaining every case and giving each process its own fixture setup and cleanup. Balance by the logged durations rather than test counts. Keep the remaining unit tests in their current process. Cost is materially higher than D1: moving tests and shared fixture helpers, checking global mocks, and proving all 355 cases still execute and fail normally.

The number this targets is **Workers 313.37 s**. After D1, reducing it below **293.19 s** would expose rest-b as the limit. Even ideal Workers acceleration then buys only another **20.18 s** before rest-b needs attention. Do not promise a 156 s core from a two-way Workers split. No split timings have been measured here.

## 2. Other options and why I reject or defer them

| Option | Number it moves | Reason and cost |
| --- | --- | --- |
| O1. Extract only `test:satellite-network-plan` | Rest-a 327.02 → 311.90 s, projected core 313.37 s | Even smaller non-browser extraction with the same projected 13.65 s headline gain. Only 1.47 s headroom below Workers, so it is fragile under normal variation and leaves rest-a limiting the next Workers improvement. Prefer D1's larger headroom. |
| O2. Parallelize all rest-a members | Rest-a's sequential 327.02 s | Reject unbounded fan-out. Browser load and fixture writers need ownership checks. A bounded partition is a later option, but one extracted member already clears the current bottleneck. |
| O3. Parallelize the three existing Workers files | Workers 313.37 s | Reject. The two other files contain only 0.123 s of summed test bodies. The 312.46 s file remains intact. |
| O4. Mark Workers tests concurrent in one process | Workers 312.46 s test-body total | Reject. Tests replace `globalThis.fetch`, `Bun.spawn`, `Bun.sleep`, environment values and browser APIs. Per-test reset does not make overlapping tests safe. Use separate processes. |
| O5. Fix the two roughly 40 s Workers cases first | Their combined 81.25 s within Workers | Defer a speed claim until their internal stages are timed. If both somehow became free, Workers would be about 232.12 s, but core would remain 327.02 s without D1 and at least 293.19 s with it. Their complete real-build and dropped-route refusal assertions must remain. |
| O6. Change capture implementation | Repeated 5–7 s captures and potentially the outliers | Defer. Routes and two viewport widths are serial, with network-idle observation. Parallel capture or a shorter readiness condition changes production behavior and can miss late assets. It has a larger proof cost than process isolation. |
| O7. Reduce ledger race iterations or replace browser captures with canned records | Network's 23.94 s pair or Workers' browser cases | Reject without an explicit coverage decision. These checks exercise real subprocess contention and real route/asset capture. Dropping repetitions or execution is not an equivalent scheduling change. |

## 3. Evidence, tier, source and date

E1. **Measured execution, retained log, read 2026-10-11.** `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/merge-base-verify.log`: core 327.0 s at line 12609, rest-a 327.02 s at 12608, Workers 313.37 s at 12584, rest-b 293.19 s at 12274. Other concurrent members finish in 68.39 s (audit), 81.26 s (variant review), and 134.68 s (render). These are one retained run, not fresh measurements of current main.

E2. **Measured rest-a members, same log/date.** These eight account for 225.03 s of its sequential lane:

| Member | Seconds | Log line |
| --- | ---: | ---: |
| motion-probe | 56.54 | 7649 |
| satellite-content | 38.30 | 12256 |
| factory-update | 28.51 | 9804 |
| satellite-network | 27.57 | 10893 |
| cast-satellite-status-report | 23.04 | 10543 |
| sb-runner-reporting | 22.85 | 12607 |
| satellite-network-plan | 15.12 | 11442 |
| index-urls-runner | 13.10 | 7868 |

E3. **Measured inner tests, same log/date.** Network's real-process interleaving test takes 18.113 s at 10800 and its CLI/deploy ledger race takes 5.826 s at 10841. Reporting's corrupted script-execution self-test takes 10.906 s at 12587. Satellite-content spreads 38.28 s across 254 tests in 19 files, with its slowest logged case 2.122 s. Factory-update and cast report expose no comparable individual-duration breakdown in this log. Do not assign their member totals to a guessed single case.

E4. **Measured Workers bodies, same log/date.** Parsing its prefixed Bun test lines gives deploy-core: 274 cases, 312.458 s; emdash-profile: 50 cases, 0.093 s; access-gate: 31 cases, 0.030 s. Forty-nine cases exceed 1 s and sum to 308.17 s. The dropped live-built route case is **40.998 s** at 7686. The emdash protected dropped-route case is **40.255 s** at 9969. The protected-route 404 case is **15.291 s** at 8410. There are two 40 s cases, not one.

E5. **Source inspection, current checkout, 2026-10-11.** `package.json:164–166` wires parallel core and sequential rest lanes. `test-audit-design-impeccable/test/motion-probe/run.js:69–95` runs Playwright then four probes serially with run-scoped external scratch. `admin-factory-update/test/run-fixtures.ts` sequentially spawns fixture files. `cast-satellite-status-report/test/run-fixtures.ts:17` owns a fixed `.temp/cast-satellite-status-report` directory. `satellite-ledger-concurrency.test.ts:57–115` runs 50 rounds per race, including real subprocesses and a 25 ms lock hold.

E6. **Source inspection, same date.** Workers `test/deploy-core.test.ts:920–935` resets globals around tests, and lines 6359–6374 and 6476–6503 exercise actual join prep and dropped-route verdicts. `scripts/deploy-core.ts:1599–1602` builds both commits then captures both outputs sequentially. `scripts/libraries/unchanged-output.ts:665–671` visits two widths and waits for network idle; lines 728–786 isolate each route in its own context but process routes sequentially. Its 30 s timeout is a ceiling, not evidence of a 30 s wait in either passing outlier. Stage-level timing is absent.

## 4. Pitfalls and what removes each

R1. Optimizing the wrong lane gives no wall-time gain. Use the complete core duration and all concurrent lane durations, including rest-b, as the adoption evidence.

R2. Added concurrency can create browser contention or fixture races. Audit each moved member's owned paths and mutable process state, retain separate process boundaries, and compare aggregate runs under the actual core workload. Motion's optional dependency installation is a write and needs particular attention.

R3. A split can omit cases or hide a failing process. Preserve the case inventory and fixture discovery, retain collect-all failure behavior, and prove a deliberate failure returns nonzero while other groups finish.

R4. The retained log and current source may differ. Record the exact candidate revision and same-run lane timings before adopting either change. No fresh benchmark or checkout-writing command was run for these notes.

## 5. Question the fork does not ask

Q2. Is the required first gain roughly 14 s, or substantially more? The former needs only a rest-a extraction. The latter requires Workers work too, and the present evidence puts rest-b at the next 293 s ceiling. Choose that budget before paying for a wider split or changing capture behavior.
