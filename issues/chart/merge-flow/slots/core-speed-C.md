# Core speed notes, slot C, 2026-10-11

Blind. Read: INTAKE, core-speed.md Question and Carries, package.json:164-166, deploy-core.test.ts, unchanged-output.ts, deploy-core.ts, logs under /tmp/akrogon-1000 (read-only). Probes ran in a scratch clone under the session scratchpad with the checkout's node_modules linked read-only; nothing in the checkout was written. Scratch deleted after.

## Measured

| what | time | tier, source |
| --- | --- | --- |
| core wall, 8 runs | 295.7, 299.0, 299.9, 303.6, 304.8, 307.0, 327.0, 363.0 s | T1 `verify-stage` lines |
| test:cf-workers-deploy in lane, same 8 runs | 295.7, 298.9, 299.8, 303.6, 304.8, 307.0, 313.4, 319.9 s | T1 `Ran 355 tests` lines. Equals the core wall in 6 of 8 runs |
| test:cf-workers-deploy alone | 280.1 s | T2 scratch, 2026-10-11 |
| of which deploy-core.test.ts | 312.5 of 313.4 s (274 tests); emdash-profile 0.1 s, access-gate 0.04 s | T1 per-test ms summed per file, merge-base-verify.log |
| deploy-core families | gate wiring NN-* 29 tests 142.4 s (5.2-6.2 s each, stable over 200 runs); join prep 10 tests 138.2 s, of which two tests 37-54 s each (8 runs), one 15.3 s, seven 6-9 s; everything else 32 s | T1 same log; 49 tests over 1 s carry 308 of 313 s |
| rest-a in lane | 327 s (the one run where it set the wall); other runs under the cf time | T1 |
| rest-a alone, 82 members sequential | 235.5 s. Top five 134 s: test:motion-probe 41.1, test:satellite-content 25.5, test:satellite-network 24.8, test:sb-runner-reporting 21.5, test:factory-update 21.4. 66 members under 2 s sum 21.6 s | T2 scratch, 2026-10-11 |
| concurrency inflation (6 lanes on 32 cores) | rest-a +39 % (235 to 327), cf +12 % (280 to 313) | T2 vs T1 |

## Where the cf time goes (T2, scratch copy with lap logs, 2026-10-11)

- Gate wiring tests: two `chromium.launch` per test, one context per route, two viewport widths per route, each width a `goto` plus a 500 ms `networkidle` wait (unchanged-output.ts:85, :668-671, :747, :756). About 5 routes x 2 widths x 0.5 s plus two launches = 5.3 s. The fixture dists are tiny; the time is the protocol.
- The two 40 s join prep tests ("still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped", deploy-core.test.ts:6359; "refuses an emdash hub when a protected live-built route is dropped", :6476). Builds take 0.0 s (`bun install` on a dependency-free fixture, `bun emit.mjs`). Both captures take 17-19 s each instead of 2-3 s: every Playwright round trip (newContext, setViewportSize, goto, close) takes about 1 s instead of 50-200 ms. No sleep, no timer over 100 ms other than networkidle fires, bun at 5 % CPU, chromium idle.
- Cause isolated by swapping one line between the slow test and its 5.6 s sibling (:6343): the slow tests await the gate inside `await expect(runPrep(...)).rejects.toMatchObject(...)`. Replacing that line with try/catch plus `expect(thrown).toMatchObject(...)` gives 5.2 s. Wrapping the sibling's resolving call so it rejects and asserting it with `.rejects` gives 48 s. Removing the fixture change (the `rm` of /about and the commit) changes nothing. Bun 1.4.2 locally, 1.4.3-canary.1 in the lane logs, same 40 s in both. So `expect().rejects` slows the event loop while it awaits; a promise that drives a subprocess protocol pays about 1 s per round trip. deploy-core.test.ts has 92 `.rejects.` and 27 `.resolves.`; only these two wrap browser work, so only these two pay.

## Q1 Smallest change that cuts the core wall

Pick: two edits, both in package.json and deploy-core.test.ts only.
1. Assert the two join prep rejections with try/catch instead of `.rejects` (two lines, :6369 and :6485). Moves test:cf-workers-deploy from 296-320 s to about 230-250 s (minus 70 s). Cost: none to coverage, the same object is asserted.
2. Split framework:verify:rest-a into two sequential lists in package.json:165 (rest-a1, rest-a2, balanced by the table above, about 118 s each alone) and add both to the core list at :164. Needed because once cf drops, rest-a (235 s alone, 327 s in lane) is the new pole. Moves the core wall to about max(cf 240, rest-a half 150-200) = about 240 s, from 296-327 s today. Cost: one line moved, no test changes, one more concurrent lane on 32 cores.

Rejected:
- O3 `--parallel` on test:cf-workers-deploy as is. Three files, one holds 312 of 313 s; file-level parallelism moves nothing until deploy-core.test.ts is split. Splitting the 29 gate wiring tests into their own file (the loop at :7299-7313 is self-contained) and running the suite with `--parallel` would take the lane to about max(170, 142) s before pick 1 and about 100 s after. Larger diff, second step if 240 s is not enough. Fixture paths are already per pid and time (:fixturePaths), so the split is parallel-safe.
- O4 cut capture cost (one browser per capture call, fewer widths, no networkidle). Moves gate wiring 142 s, but WIDTHS and networkidle define what the unchanged-output gate proves; a product change, not a test speed change. Off route per Carries (dropping coverage without a decision).
- O5 move test:motion-probe (41 s, browser) out of rest-a. Moves rest-a alone from 235 to 194 s; does not move the wall while cf is above 240 s. Fold into pick 2's balancing instead.
- O6 shorten the 66 small rest-a members. They sum to 21.6 s; nothing to gain.

## Q2 Risk per option

- Pick 1: zero behavioural risk; the finding is version-specific to bun's `.rejects`, so a later bun may make the two lines a no-op, never slower. Pitfall: the 15.3 s test (:6449) already uses try/catch and still pays about 2 s per route for a 404 document; not this bug, leave it.
- Pick 2: adds a lane; 6 lanes already inflate rest-a by 39 %, so expect both halves to land nearer 150-170 s than 118 s. A member that depends on an earlier member's side effect would break when split; the list is `--sequential --no-exit-on-error`, so nothing today relies on ordering for pass/fail, but check the two halves run green alone once.
- O3: splitting a 7877-line test file moves shared helpers; a wrong split hides tests. Prefer an import of the helpers over copying.

## Pitfalls seen while measuring

- test:factory-update went red in the scratch clone ("Release history ended at d4bafe03 before reaching genesis"): the clone lacks the release history walk's refs. Not a repo red; a check that runs in a fresh clone would see it, so a leaf clone needs the same refs.
- `bun test --timings` takes a JSON file path, not a directory; the per-test `(pass) [ms]` lines appear only under a TTY or bun's --parallel prefixing, not when stdout is a file. Measure with a pty or parse the lane log.

## Questions the fork does not ask

- Does `expect().resolves` show the same slowdown? 27 uses in deploy-core.test.ts; none wrap browser work today, so untested.
- Repo-wide 46 test files use `.rejects.`; any that await a subprocess or browser inside it pay the same tax. The selftest hot spots (subagent-stop-completion, phase-advance-replays, playback-probe) use neither form, so the fast lane is not this bug.
- Should the two 40 s tests become a bun upstream report with the minimal repro above (Playwright calls under `expect().rejects`)?
