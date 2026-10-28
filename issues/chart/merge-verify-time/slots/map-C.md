# Map C: merge-verify-time (#456)

Slot C, blind. Evidence tiers: T1 = measured in a named log or jsonl. T2 = source inspected 2026-10-28. T3 = arithmetic or estimate from T1/T2, ranges given. No runs executed by C; the numbers below come from the 2026-10-28 merge log and `issues/verify-runs.jsonl`.

## 1. Where the 21 minutes go

T1, latest merge log (`secondary-census-audit/.../check-verify-1793170399790-1083587.log`, 2026-10-28T06:32Z run, 20.6 min in `verify-runs.jsonl`):

| Cost | Seconds | Share of verify |
| --- | --- | --- |
| `framework:verify:cheap` (serial stage before core) | 14.5 | 1% |
| Lane `rest-d` (critical lane, sets core length) | 1215.8 | 99% of core |
| `test:satellite-fixture-network` inside rest-d | 739.8 | 60% |
| `test:satellite-network` inside rest-d | 343.8 | 28% |
| Everything else in rest-d (variant-parity 51.6, lighthouse-floor 41.4, renderer-expectations 17.5, rest small) | ~132 | 11% |
| Next lanes: rest-b 255.2, rest-a 207.3, rest-c 192.2, cf-workers-deploy 150.3, motion-probe 104.0 | parallel, hidden under rest-d | 0 today |

Inside fixture-network (T1, run-1 `report.json` steps in same log): 294.8 s over 25 steps, of which `chain-per-site-site-render` 146.4 s and `chain-network-variety-review` 146.9 s. Every other step is under 0.5 s. Both chain steps are one `chainRunBuild` each (T2: `execChainSiteRender`, and the accept leg of `execChainVarietyReview` after the site-2 repair package lands).

How many times `chainRunBuild` runs per merge verify (T2, source count):

1. Fixture-network child run 1: 2 (site-render, variety-review accept).
2. Fixture-network child run 2 (D13 determinism `--child` loop): 2 more. `mainRelSet` limits the byte compare to the main network, so run 2's chain outputs are never compared.
3. Fixture-network phases after the runs: `phases/chain-negative.ts` runs the design lane again minus variety-review: 1 more. This accounts for the ~150 s of the 739.8 not in the two children's step lists (T3).
4. `test:satellite-network` (`bun test --isolate` over the same folder): `site-design-chain.test.ts` and `site-nav-routes.test.ts` each execute the design lane through site-render in a fresh temp root: 1 each. Both carry a 900,000 ms test timeout; no other file in the folder does. The other importing files (`homepage-chain-spine`, `homepage-chain-review`, `phases-run-fixture-network`, `run-fixture-network.test`) assert step registration or fixtures, not renders (T2).

Total: 7 `chainRunBuild` calls, each doing 2 `renderSites` passes (dev-source, then audited), so 7 audited passes. One audited pass (T2, `audit-core.ts`): per site, live `lighthouse` CLI per sampled page (`runLighthouse`, one page per page-kind plus home) and live `blepsis extract_text_style_evidence` per sampled page per color scheme (`liveContrastEvidence`), for 2 sites. That is the unit that costs ~146 s (T1 per-step; live-tool share of it is T3, see below).

Removable share (T3 unless marked):

- Run 2's 2 chain passes: removable today with zero evidence loss. The compare set already excludes them (T2). Worth ~293 s of fixture-network.
- Live lighthouse/blepsis in the remaining 5 passes: the pre-cutover baseline (3.9-6.4 min total verify through 2026-10-26T21:45Z, T1 jsonl) ran the same renders with staged evidence, and the step to 20.5-21.3 min lands exactly on the cutover merge (first slow run 2026-10-27T00:10Z, 15.9 min, the cutover's own attempt). The +15 min is therefore almost all live-tool time inside `chainRunBuild`, roughly 120-135 s of each ~146 s pass. Render itself is the small remainder.
- The dev-source pass inside each `chainRunBuild`: its stated purpose was writing the dist that the old fabricated evidence sampled. The audited pass rebuilds and audits its own dist. With committed recordings (section 4), the dev pass has no remaining consumer that I found (T2, to be proven in-leaf). Worth about half the remaining render cost per pass.

Projected after sections 3-4 (T3, ranges): fixture-network 740 → 40-80 s, satellite-network 344 → 60-100 s, rest-d 1216 → 230-300 s. Verify then becomes rest-b-bound: 255 + 15 ≈ 4.5 min. Rebalancing lanes (D5) puts the ceiling near 180-200 s, so ~3.5 min total. That beats the pre-cutover 4-6 min only with the rebalance; the recording change alone lands at 4.5 min.

Context cost already paid (T1, jsonl via intake F1/F3): ~45 merge runs at ~21 min, merge lane busy 654 of 657 minutes overnight 2026-10-27/28, 8 of 27 attempts red at 21 min each, median reviewed-to-merged wait 4.3 h.

## 2. System view

### Loops that pushed verify time up

- R1 Proof escalation. Review finds fabricated evidence (`writeToolEvidence` invented Lighthouse scores 96/98/97/96 and one synthetic contrast record per page, T2 from pre-fix source at 9da1567f6). The cheapest way to make evidence "real" inside one leaf is to run the live tools in the gate. The gate gets slower. Slower gates raise the cost of being wrong, so the next review demands still stronger proof in the same gate. Each turn adds live cost; nothing removes it.
- R2 Shared-helper multiplication. Cost added once in `chainRunBuild` is paid 7 times per verify: spine steps, determinism child, a phases file, two bun-test files. No seat owns the total; each caller sees one reasonable call. Reuse, normally the good pattern, is the multiplier here.
- R3 Queue pressure. Merge lane is serial (one `akrogon verify` at a time, T2 akrogon config: `merge_checks.verify`). Slow verify → long queue → leaves wait hours and rebase more → more red attempts → each red attempt costs a full verify (rest lanes run `--sequential --no-exit-on-error`, so a failed early script does not stop the chain renders; failure only short-circuits at the cheap/core stage boundary, T2 `run-verify-stages.ts` and package.json) → queue grows further. 8 red of 27 attempts on 2026-10-27/28 (T1).
- R4 Timeout ratchet. Two tests carry 900 s timeouts, and the test file comment normalizes it ("Real lighthouse + contrast runs per audited site need minutes"). A minutes-long test is now an accepted shape, so the next one needs no argument.

### The missing balancing loop

Cost is created at leaf time and paid at merge time by a shared serial lane. Leaf `checks` run only `cheap` (T2, akrogon config), so the leaf that adds a 15-minute cost never runs it, never sees it, and gets no signal back. The queue absorbs the cost silently. There is no budget, no per-script cost owner, and no point where "this leaf made merge slower" becomes a fact someone must act on. That is why five prior speed charts (intake F5: verify-speed, test-cost, check-speedups, suite-reshape, merge-speed, verify-core-waves) each removed cost once and the time rose again with the next leaf that added cost. One-off removals without a loop are a sawtooth, and the cutover is the latest tooth.

### Targets, sensors, inputs, outputs

- Target wrong in two ways. Verify has a pass/fail target and no time target, so 21 min is as "correct" as 4 min until a human notices the queue. And the cutover's criterion 2 target was "real audit evidence" with no cost bound; review-B F2 correctly rejected fabricated evidence, but "real" got satisfied at maximum strength (live tools on every run of every caller) instead of cheapest sufficient strength (real measurement, recorded once, replayed against an identical dist).
- Sensors exist and nobody reads them. `verify-runs.jsonl` records every merge run's start/end; each log has per-script `Done in` lines; `run-verify-stages.ts` prints stage wall times; `report.json` has per-step `duration_ms`. The 15.9 min step-change was visible in the jsonl from the cutover's own merge attempt. No threshold, no reader, no alarm. One sensor also lies: the fixture summary still prints `tool_checks: {lighthouse: 'not run', blepsis: 'not run'}` while the audited pass deleted the version pin specifically to run them live (T2).
- Inputs wrong. A merge gate should be a function of the tree. The current gate's result and duration also depend on live Chrome/lighthouse/blepsis behavior, tool versions on the machine, and machine load. It also takes the same input from every leaf: a docs-only leaf pays the full satellite live audit because nothing in the gate is sensitive to what changed, and leaf checks being cheap-only means the full verify's first run for most leaves is in the serial lane.
- Outputs wrong. Verify outputs one bit (pass/fail) plus unpriced queue delay. A red output costs the same 21 min as green because lanes do not stop on first failure. The queue delay, the actual damage, appears in no output the system acts on.

## 3. Material forks

### D1. How the audited pass gets real evidence in the merge gate

- O1. Keep live lighthouse/blepsis in merge verify, cut only repetition (run 2, dedupe). Saves ~40% at best, keeps a non-deterministic live browser in the serial gate forever. Breaks nothing today; invites repeat of this chart at the next site or page-kind added to the fixture.
- O2. Go back to staged synthetic evidence (`writeToolEvidence` as it was). Fast, and exactly what review-B F2 rejected: scores invented in the test prove nothing about the rendered site. The h1-order, missing-label, missing-`lang`, unapplied-font defects the real audit caught in the fixture packages would pass again. Rejected.
- O3. Real recordings, recorded once from the live tools, committed with provenance, replayed in the gate through the existing recorded-output path. **Pick.** Same evidence property as live for a byte-identical dist (D2 makes "identical" checkable), at read-a-file cost. Matches the standing recorded-output rule ("a stage replays output recorded from one real run with source, revision or date and the capture command", and "no merge requires a live model run" — a live browser audit is the same class). The product code already supports it end to end: `renderSites({audit_evidence_dir})` → per-site `lighthouse/contrast/exiftool_recorded_output`, and the audit still runs all its other checks real on the current dist every time, including the static contrast carrier check, token parsing, sample-drift checks on the recording itself (`LIGHTHOUSE_SAMPLE_DRIFT`, `CONTRAST_SAMPLE_DRIFT`), schema, readiness and network comparison (T2). Precedent in-repo: `lighthouse-floor.test.ts` already keeps a captured fixture with `captured: {page, distRecipe, lighthouseVersion, date, command}` and asserts the captured tool version equals the installed one. What O3 can break: a dist change that keeps the same slugs could hide behind a stale recording — that is D2's job. What it invites later: re-recording becomes a routine step in leaves that change the fixture or renderer; that is intended, since the cost then lands on the leaf that caused it.

### D2. What binds a recording to the current build, so stale cannot pass silently

- O1. Slug/sample drift checks only (already in the audit). Catches added/removed pages; misses a same-slug content or CSS change that drops a score or breaks contrast. This gap is the honest core of F2; leaving it open repeats F2 in recorded form.
- O2. Bind to build inputs: the capture manifest records the site's `currentBuildInputHashes` (existing function used for build-record, T2), renderer version, and lighthouse version. The gate recomputes input hashes before the audited pass and refuses on mismatch, naming the re-record command. Deterministic renderer plus identical inputs means identical dist, so the recording was measured on this dist. **Pick.** Fail-closed, no silent live fallback in the gate (standing rule: a fresh call is never a silent fallback). Breaks: any leaf touching fixture packages, seed sites, renderer, or lighthouse version must re-record, including some changes that would not have moved a score. That false-positive cost is the balancing loop working as designed; it is paid once by the causing leaf, not 45 times a day by the queue.
- O3. Bind to dist tree hash after render. Equivalent in strength, but the evidence is consumed during the audited render, before a final dist hash for the audited pass exists; input-hash binding (O2) is checkable up front with existing code. Rejected on plumbing, not strength.

Recordings needed: three package states, not two — site-1, site-2, and site-2-repair (the accept leg rebuilds site-2 from the repair package, T2). `chainRunBuild` must select evidence by package state. Exiftool stays in the same recorded set; the current pinned fake version string is the same fake-evidence class in miniature, harmless only while chain sites carry no photo evidence — the capture set should include a real exiftool recording (empty when there are no images), not a version string that claims a check ran.

### D3. The determinism child's chain steps

- O1. Skip `chain-*` steps in child run 2. **Pick.** `mainRelSet` already excludes the whole chain network from the D13 compare, so these renders prove nothing in run 2. Saves 2 passes regardless of D1. Risk: a later main-network step secretly reads chain output. The step table declares reads/writes per step (T2), so the leaf can prove no main step reads chain paths before skipping; if one does, that dependency is itself the finding.
- O2. Extend the compare to include chain outputs and keep run 2. Buys determinism coverage for chain dists at 2 passes forever. Live-tool outputs (scores, timestamps in audit files) are not byte-stable, so this only becomes clean after D1 anyway; even then it pays full render cost to compare dists that input-hash binding already pins. Rejected.

### D4. Duplicate chain renders across the two bun-test files and chain-negative

- O1. Leave them; after D1+D2 each pass is render-only. **Pick, conditional on L1's measured numbers.** site-design-chain asserts audited dists and null acceptance; site-nav-routes asserts nav output on every dist page; chain-negative asserts the tamper refusal. Different criteria, different owning leaves. Merging them into one shared run couples criteria so one leaf's failure blocks another's signal, to save what may be 20-40 s after D1.
- O2. Merge nav assertions into the site-design test's single run, and let chain-negative reuse run 1's dists. Saves 2 more passes. Invites shared-state flakiness and muddy ownership; take only if post-D1 numbers still miss the target. Decide on L1 evidence, not now.

### D5. Lane shape after the cost is gone

- O1. Rebalance existing lanes only: move a few scripts from rest-b (255 s, new ceiling) and rest-a into the emptied rest-d so all four rest lanes sit near 180-200 s. **Pick.** Pure package.json list moves; every script already runs parallel to three other lanes today, so concurrency exposure changes in degree, not kind. Risk: a moved script now runs alongside a heavier neighbour and CPU contention eats the gain, or two scripts sharing a port/browser land together (`test:port-parallel` and `test:browser-owner` exist because this class is real). Mitigate by moving few scripts, and proving with a merge log before/after, not by argument.
- O2. Split rest-d's two satellite scripts into separate parallel lanes and keep live tools. Hides ~340 s behind parallelism but adds CPU pressure to every lane, live browsers still run 7 passes, and total machine work is unchanged. Treating wall time while keeping the cause. Rejected.
- O3. Put `test:satellite-network` under `bun test --parallel`. Rejected for now: these tests bind cwd, `CLAUDE_PROJECT_DIR`, and a repo-root cache in-process (T2, `chainRunBuild`), which is exactly what parallel file execution stresses; and after D1 the file no longer needs it.

### D6. The balancing loop to install, so this does not recur

- O1. Hard wall-clock budget that fails verify over N minutes. Punishes whichever leaf happens to merge on a loaded machine, and turns a slow machine into red merges. The sensor (wall time on one shared machine) is too noisy for a hard gate. Rejected.
- O2. Structural guard plus named target. **Pick.** A cheap-stage test (same owner and shape as the bun-isolation guard in `hooks:selftest`) that fails if merge-verify code paths reach live lighthouse/blepsis without recorded evidence — in practice: `chainRunBuild` must pass `audit_evidence_dir`, and no code in the fixture runner deletes `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` to force a live run. The named target: merge verify ≤ 5 min, no single script in a merge lane over ~60 s without a recorded reason. Enforcement of the target is by review using sensors that already exist (`Done in` lines, `verify-runs.jsonl`), now that the target is written down. Invites: a future leaf with a genuine whole-run live criterion must name it and keep it out of the merge gate, per standing design. That friction is the point.
- O3. Per-script timing budget read from `verify-runs.jsonl` history in the cheap stage. The history is generated state, not a stable committed input, and it cannot attribute a cost increase to the leaf being checked. Rejected.

### D7. Where live proof lives after it leaves the gate

- O1. A named capture script (not in any verify lane) that runs the live audited pass once and writes the recordings plus capture manifest; the leaf that changes a bound input runs it and commits the result, with the live run's output kept as leaf evidence. **Pick.** Live-tool wiring itself also stays covered outside the chain: the audit skill has a real-lighthouse `--integration` mode, and `test:lighthouse-floor` exercises the lighthouse gate; the leaf should confirm which of those run live today and say so, rather than assume. Breaks: if nobody runs the capture for months, live tool drift is found at re-record time, in a leaf, with time to fix it — acceptable, and better than finding it as a red merge queue.
- O2. Keep exactly one live audited pass in merge verify as a smoke. Costs ~2 min of every merge forever to re-prove a property of unchanged inputs. Rejected.

## 4. "The issue fixed yesterday"

Two fixes landed 2026-10-27. Candidates:

1. **Renderer-package-cutover review-B F2** (commits 9da1567f6 chain spine, ab877fb3e "real lighthouse/contrast evidence", merged 2026-10-27 early Z). The issue fixed: the chain's audited pass ran on fabricated evidence — `writeToolEvidence` wrote invented Lighthouse scores and synthetic contrast records and passed them off as recorded audit output. F2 was right that this proved nothing; the same review round also caught stub font bytes that failed a real browser load. The fix's shape (delete the staged evidence so the audit falls back to live tools, on every run, in every caller) is what created #456.
2. **Bun test isolation** (`--isolate` on all package-script `bun test` runs, 022d40cf1, landed 2026-10-27T15:48Z, chart `bun-test-isolation`). The issue fixed: one test file's unstubbed globals (`launch-sequence.test.ts`) poisoned later files in shared `bun test` runs.

My call: the operator means **F2**, for three reasons. It sits inside the same sentence as bringing testing time down and inside issue #456's suspected cause. Intake F2 shows the isolation fix did not move merge time (21.1/20.9 min before, 21.0/21.2 after), so "doing it better" cannot recover time. And the isolation fix is already the systemic shape: one flag at the boundary plus a guard test; there is no better way on the table.

The better fix for F2's underlying issue keeps its full evidence property and drops its shape: evidence must be a real measurement of the current fixture dist, not an invention and not a live rerun. D1-O3 plus D2-O2 delivers that — live capture once, committed recordings with provenance (source, command, date, tool versions), input-hash binding so a recording only ever replays against the dist it measured, and every other audit check still running real on the current dist in the gate. The fixture defects F2's live run exposed (h1 after h2s, unlabeled fields, missing `lang`, unapplied font, stub fonts) stay fixed in the packages and stay covered: the recording was captured from those corrected packages, and any future package change forces a re-record that runs the live tools again in the causing leaf.

Explicitly rejected reading: that "better" means removing `--isolate` to go faster. It saves nothing on the critical lane (T1 above) and reopens cross-file stub leaks, including 200-second polling failures that are slower than anything `--isolate` costs. If the operator did mean isolation, the answer is the same work minus D1: nothing to change there.

## 5. Pitfalls over the work's lifetime

- P1 Stale recording passes a changed dist. Removed by D2-O2 input-hash and tool-version binding, fail-closed with the re-record command in the error. A deliberate-break case must exist: mutate a bound input, recording must refuse.
- P2 Capture-day flakiness frozen in. Lighthouse performance scores vary between runs; a recording captured near a floor may be luck. Mitigation: at capture, record the scores and keep them in the manifest where review can see the margin above floors; if a site sits near a floor, that is a fixture finding, not a reason to rerun until green.
- P3 Renderer or lighthouse version bump invalidates every recording at once. By design under D2. The bump leaf re-records all three package states; budget for it in that leaf's plan. This is the cost landing on the causer, once.
- P4 Hand-patched recordings. A recording edited by hand is the old fabrication with better formatting. Rule from standing design: recordings are re-recorded, never hand-patched. Capture command in the manifest makes the honest path the easy path.
- P5 Live tools creep back into the gate through a new helper or a deleted env pin. Removed by the D6-O2 structural guard in the cheap stage, which runs at leaf time, where the cost is created.
- P6 Lane rebalance creates a resource clash (ports, browser owner, CPU oversubscription) that makes wall time worse or tests flaky. Move few scripts, measure with merge logs, keep rest-lane membership a one-line revert.
- P7 Removing the dev-source pass breaks a hidden consumer of the dev dist (variety-review captures are the suspect). The leaf proves consumers from the step table's declared reads and from a full fixture run before deleting it; if a consumer exists, the dev pass stays and only its evidence role goes.
- P8 Skipping chain steps in run 2 hides a real cross-network dependency. Same proof as P7 via declared reads/writes; determinism compare result must be unchanged (same file count compared).
- P9 Contrast recordings are bulky (per-text-node records per sampled page per scheme). Accept the size once; it is still a file read at gate time. If size is extreme, that is a reason to shrink the fixture sample through the existing sample rules, not to synthesize records.
- P10 Machine-dependence at capture (fonts, Chrome version) makes recordings non-reproducible on another machine. The manifest's tool-version fields bound this; re-record on version change is already forced. Scores recorded as integers per category keep the replayed surface small.

## 6. Proposed leaf split

One destination: framework. Three leaves, ordered by same-file conflicts and by measurement, not by logical dependency alone.

- L1 `chain-recorded-evidence` (D1, D2, D7, dev-pass question, `tool_checks` truth fix, timeout removal). Capture live recordings for site-1, site-2, site-2-repair with manifest (input hashes, renderer version, lighthouse version, date, command); `chainRunBuild` passes `audit_evidence_dir` selected by package state, stops deleting the lighthouse version pin, refuses on input-hash or version mismatch naming the capture command; capture script exists as a named package script outside every verify lane; summary prints what actually ran; 900 s timeouts drop to match post-change reality. Proof: fixture-network and satellite-network green with live binaries unreachable (renamed off PATH in proof run), deliberate input mutation refuses, acceptance still written by the accept leg, measured step times in the report. This leaf alone takes verify to ~4.5 min.
- L2 `determinism-child-chain-skip` (D3, and D4-O2 only if L1's numbers demand it). Skip chain steps in child run 2 after proving no compared or main-network output reads them; determinism compared-file count unchanged. Touches the same runner file as L1, so it runs after L1 to avoid conflict, not because it needs L1's product. Could fold into L1 if the door prefers fewer, larger leaves; keeping it separate keeps L1's evidence-property review clean of a pure-deletion change.
- L3 `verify-lane-balance-budget` (D5, D6). Rebalance rest lanes toward 180-200 s each using L1/L2 merge-log numbers; add the cheap-stage structural guard against live-tool reach from merge-verify paths; write the named targets (merge verify ≤ 5 min, single merge-lane script ≤ ~60 s without recorded reason) where reviewers will see them. Depends on L1 (new lane numbers) for the rebalance half; the guard half only makes sense once L1 has removed the live reach it forbids.

Off route: bun-test-isolation (no change, section 4); making red attempts cheaper via fail-fast lanes (real, but a different chart — with verify at ~3.5 min a red attempt costs 3.5 min, and changing `--no-exit-on-error` alters how much failure evidence one run returns); per-leaf full-verify in checks (rejected by the current cheap/merge split, and unnecessary once merge is fast).

Most important: remove live lighthouse and blepsis from the merge gate entirely and replay real, input-hash-bound recordings instead (L1). That one change keeps review-B F2's evidence property, returns merge verify to about 4.5 minutes, and shifts live-tool cost to the rare leaf that changes the inputs. Everything else in this map is secondary to that.
