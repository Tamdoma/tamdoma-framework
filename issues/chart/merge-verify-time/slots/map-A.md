# Opening map, slot A

Written before reading map-B.md or map-C.md.

## Where the 21 minutes go

Evidence tier: better-than-training, inspected 2026-10-28 (latest merge log check-verify-1793170399790-1083587.log, issues/verify-runs.jsonl).

- `framework:verify:cheap` 14.5 s, `framework:verify:core` 1215.8 s. Core is a parallel set of lanes, so its length is the longest lane: rest-d 1215.8 s. Next lanes: rest-b 255 s, rest-a 207 s, rest-c 192 s, cf-workers-deploy 150 s.
- rest-d is `--sequential`: satellite-fixture-network 739.8 s + satellite-network 343.8 s + the rest about 132 s.
- satellite-fixture-network: run-1 steps total 294.8 s, 293.3 s of it in `chain-per-site-site-render` (146.4 s) and `chain-network-variety-review` (146.9 s). Each is one `chainRunBuild`. The runner runs every step twice (`--child` run-1, run-2) for the D13 compare, whose `mainRelSet` excludes the chain network. So about 590 s is 4 chain builds, 2 of which nothing compares.
- satellite-network: per-test times in the same log: `site-design chain stages > the site-render stage builds audited package dists` 150.0 s, `site nav routes > every dist page emits the chrome.json nav_routes selection` 146.9 s, ledger concurrency 24.3 s + 7.1 s. Everything else is small. So about 297 s is 2 more chain builds.
- Total: 6 `chainRunBuild` calls per verify, about 880 s, all on the critical lane, each running a dev-source render and an audited render with live lighthouse and blepsis.
- `--isolate` (bun-test-isolation, 022d40cf1, 2026-10-27T15:48Z) did not move merge time: 21.1/20.9 min before, 21.0/21.2 min after.

Unknown: how a chain build's 146 s splits between rendering and the live lighthouse/blepsis audit. That split decides whether recording the audit alone is enough or whether the build count must also drop.

## System view

Stock: merge-verify wall time. Flow in: each leaf that adds a proof. Flow out: occasional speed charts run by the operator (verify-speed 10-08, test-cost 10-13, suite-reshape 10-19, merge-speed 10-20, check-speedups 10-25, verify-core-waves 10-26).

- R1 (cost ratchet): a review finds a weak proof, the fix makes the proof "more real" inside the merge gate, the gate gets slower. Nothing pushes the other way, because the leaf that adds cost never pays it: leaf `checks` run only `cheap` (14.5 s), and the full verify runs only in the shared serial merge lane. The cost lands on every later leaf.
- R2 (queue): slower verify, longer queue, more rebases while waiting, more reds from drift, each red costs a full verify, longer queue. 8 of 27 attempts were red last night.
- Missing balancing loop: no target for merge time, and the sensor is too coarse. verify-runs.jsonl records one wall time per command (`verify`), per-script and per-test times exist only inside a 2.6 MB log nobody reads. The only correction is the operator noticing hours later, so each fix decays at the next costly leaf.
- Wrong target: review-B F2 judged "real evidence" without weighing cost. The standing design already sets the right target: an outside stage replays output recorded from one real run with provenance, and no merge requires a live run. F2 was right that fabricated scores (96/98/97/96 written by `writeToolEvidence`) prove nothing. The repair swapped fabricated for live, skipping the recorded-real middle.
- Wrong output: the summary still prints `tool_checks: lighthouse 'not run', blepsis 'not run'` while the audited pass runs them live. The sensor that should show the cost says the opposite.
- Wrong input: the second determinism run repeats chain steps its compare never reads.

## Which fix "from yesterday"

Most likely the cutover's review-B F2 repair (2026-10-27 00:47 +01, ab877fb3e): live lighthouse and blepsis in the chain's audited pass. The better fix keeps F2's point (real measurements, not invented ones) by recording one real lighthouse/blepsis run of the fixture build with its capture command, tool versions and the dist hash it measured, and replaying it in the merge gate. A replay whose dist hash no longer matches refuses loudly and names the capture command, so a fixture change cannot silently reuse stale scores.

Second reading: `--isolate` (bun-test-isolation). Data shows it did not cost merge time, so it needs no rework for this goal.

## Forks

1. Chain audit proof. 1a recorded real capture keyed to the built dist, replayed in verify (pick: removes the live tool from every merge, keeps F2's realness). 1b live tools but once per verify (still a live outside tool in the gate, still minutes). 1c drop the audited pass from the chain (loses F2's criterion 2 proof).
2. Build count. 2a build each chain network once per verify and share it: the variety-review accept leg and the two satellite-network tests read the build site-render made (needs a shared on-disk build or a single owner test). 2b keep each test's own build but make it cheap (only if 1a makes a build cheap). 2c leave count. Pick depends on the render/audit split measurement.
3. Determinism run 2. 3a chain steps leave the fixture-network runner and become their own test that runs once (the D13 compare never covered them). 3b keep them in the runner and skip them in the child run 2 (a mode flag). Pick 3a: removes the cost and the flag.
4. Lane balance. After 1-3 rest-d drops near 130-200 s and rest-b (255 s) becomes the floor. To beat the pre-cutover 4-6 min, the longest scripts must not stack in one sequential lane. 4a order the heavy scripts as their own parallel members of core (one-line package.json change). 4b a duration-ordered scheduler (machinery, rejected unless 4a cannot reach the floor).
5. Balancing loop. 5a a deterministic guard: the merge verify refuses a live lighthouse/blepsis launch (the audit resolves tools only from recordings when the verify env pin is set; the runner never deletes `AUDIT_SATELLITE_LIGHTHOUSE_VERSION`). Removes the class "live outside tool in the merge gate". 5b a per-script duration sensor written beside verify-runs (akrogon destination, off route here). 5c a wall-time budget that fails verify (flaky on a shared host, the shapes audit refuses guessed caps). Pick 5a here; record 5b for akrogon.

## Pitfalls

- A recording that silently goes stale when the fixture build changes: keyed by dist hash, refuses on mismatch with the capture command.
- Re-recording by hand-patching: capture command committed, re-recorded never hand-patched (standing design).
- Moving tests out of the critical lane without cutting them: lane wall goes down but CPU contention slows other lanes; measure the whole verify on the same host before and after.
- Losing coverage: every assertion the chain tests make today still runs on a real render; only the outside tool output is replayed.
- Determinism: chain outputs were never in D13; moving them out changes no compared byte.
- A leaf that slims the suite while the queue is full: its own merge verify takes 21 min once.

## Split (one destination: framework)

- L1 chain-audit-recording: record one real lighthouse/blepsis capture for the chain fixture build, replay it in `chainRunBuild`, refuse on dist mismatch, truthful `tool_checks`. Proof: chain steps still pass on a real render, a changed dist refuses.
- L2 chain-build-once: chain network built once per verify and shared by its consumers; chain steps out of the D13 double run.
- L3 verify-lanes: heavy scripts not stacked in one sequential lane.
- L4 merge-live-tool-guard: merged with L1 if L1's replay is the only tool path in verify.
Dependencies: L2 and L3 independent of L1 in code; L3's benefit is measured after L1/L2.
