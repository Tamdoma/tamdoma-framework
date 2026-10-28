# Intake: merge-verify-time

## Scope

framework: bring the merge verify (`bun run framework:verify`, run by `akrogon verify` in the serial merge lane) back below its pre-cutover 4-6 min, and replace the cutover's live lighthouse/blepsis chain renders in the merge gate with a proof that keeps the same evidence property at a fraction of the cost. One destination (framework); grouping decided at the split.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#456
- Operator: /chart-issues arguments, 2026-10-28T07:05Z, door pane wA:pMT

## Source: Tamdoma/tamdoma-framework#456

# framework:verify takes ~21 min, up from 4-6 min, since renderer-package-cutover merged (suspected: live lighthouse/blepsis chain renders in fixture-network tests)

Source: Tamdoma/tamdoma-framework#456
URL: https://github.com/Tamdoma/tamdoma-framework/issues/456

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`akrogon verify` for the merge scope (`bun run framework:verify`) went from 4-6 min to a near-constant 20.6-21.3 min. The change was a single step, not a gradual drift.

From `issues/verify-runs.jsonl` (scope `merge`, wall time per run):

- 2026-10-25 00:08Z to 2026-10-26 21:45Z: 3.9-6.4 min. A burst of red runs on 10-26 took 7-12 min.
- 2026-10-27 00:10Z, `renderer-package-cutover` (its own merge attempt): 15.9 min.
- 2026-10-27 01:02Z onward, every run (about 45 so far): 20.5-21.3 min.

From `issues/merge-attempts.jsonl`, the median attempt duration per day was 4-9 min from 10-20 to 10-26, then 21 min on 10-27 and 10-28 (minimum 18).

In the latest merge verify log (`issues/open/template-image-slots/secondary-census-audit/implementation/check-verify-1793170399790-1083587.log`), lane `framework:verify:rest-d` ran for 1215.84 s, which is the whole verify. Within it:

- `test:satellite-fixture-network`: 739.80 s
- `test:satellite-network`: 343.82 s
- The next-slowest script in any lane: `test:version-migration`, 101 s, in rest-b.

`framework:verify:rest-d` runs its scripts with `bun run --sequential` (package.json:222), so these two scripts set the length of the whole verify.

Impact observed on 2026-10-27/28: 24 leaves passed review within about 20 minutes of work each, then waited a median of 4.3 h to merge. The merge lane was busy 654 of 657 minutes from 19:56Z to 06:53Z. 8 of 27 attempts were red, and each red cost a full 21-minute verify.

## Location

- `package.json:206`: `test:satellite-fixture-network` → `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- `package.json:124`: `test:satellite-network` → `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`
- `package.json:222`: `framework:verify:rest-d`, sequential lane holding both
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- The merge check, `akrogon verify --attempt <id>` (`merge_checks.verify` in akrogon config). The leaf `checks` run only `cheap`, so the full verify runs only in the serial merge lane.

## Reproduction

Run `bun run framework:verify` (or `bun run test:satellite-fixture-network`) on current main, then compare against a checkout from before `renderer-package-cutover` (for example the base `8b583fd39` or `831ce1a57` from 10-26 evening). Every merge verify since 2026-10-27 01:02Z reproduces it. Per-script timings come from the `| Done in <n>s` lines in any `check-verify-*.log`.

## Expected behavior

Not provided. The previous baseline was a 4-6 min merge verify.

## Urgency

Merge throughput fell about 4×, from one merge every 5 min to one every 21 min, and every red merge attempt costs 21 min of the single serial merge lane. One night's queue of 24 leaves took about 11 h, where the old baseline was about 3 h. No workaround is known, other than accepting the queue time.

## Suspected cause

Supported hypothesis: `renderer-package-cutover` added a chain site-render stage to the fixture-network runner that does real renders with live lighthouse and blepsis. The runner then repeats that stage several times per verify.

Main condition:

- `chainRunBuild` (run-fixture-network.ts:809-867) runs `renderSites` twice per call: a dev-source pass, then an audited pass.
- The audited pass deliberately runs live tools. Lines 812-816 say "The audited pass runs real lighthouse + blepsis (review-B F2): no recorded outputs are staged, so the audit falls back to the live tools". Line 829 deletes `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` so that the live tool runs.
- Blame on lines 809-855: 32 lines from 9da1567f6, "feat(renderer-package-cutover): chain spine site-render stage", committed 2026-10-26 22:35 +01. 11 lines from ab877fb3e, "fix(renderer-package-cutover): real lighthouse/contrast evidence + a11y/font fixture corrections (F1-tests, F2)", committed 2026-10-27 00:47 +01. Both landed in the cutover merge, whose verify was the first slow one.

Contributing conditions (the pattern that multiplies the cost):

- `chainRunBuild` is called twice per run: by `execChainSiteRender` (line 955, step `chain-per-site-site-render`) and again by the accept leg of `execChainVarietyReview` (line 999, after the site-2 repair package lands).
- The runner then executes the whole step list twice for the D13 determinism compare (lines 1457-1468, `for (const n of [1, 2])`, each a `--child` subprocess). But `mainRelSet` (lines 1408-1419) limits the byte compare to `seo/satellite-network/<NETWORK_ID>`, and the comment says "so the second chain network's outputs never enter the D13 compare (D9)". The second run's chain renders are therefore pure cost for the determinism check. That makes about 4 chain builds, 8 `renderSites` passes and 4 live lighthouse/blepsis audited passes per `test:satellite-fixture-network`.
- `test:satellite-network` (`bun test --isolate` over the same test folder) contains test files that also import the runner or call chain renders: `homepage-chain-spine.test.ts`, `site-design-chain.test.ts`, `homepage-chain-review.test.ts`, `site-nav-routes.test.ts`, `run-fixture-network.test.ts` and `phases-run-fixture-network.test.ts`. They likely pay the same render cost again.
- Both scripts sit in one `--sequential` lane, so their time adds up instead of overlapping with other lanes.
- The summary still prints `tool_checks: { lighthouse: 'not run', blepsis: 'not run', ... }` (line 1473), which no longer matches the audited pass that runs them live.

Whose view: agent. The reporter supplied the slowdown and the request to find exactly what happened.

Files read: `package.json` (lines 124, 177-178, 206, 222); `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (lines 1-1010 and 1394-1480); `issues/verify-runs.jsonl`; `issues/merge-attempts.jsonl`; the verify log named above. I ran `git log` on `origin/main` for `.claude/workspaces/seo/satellite-network/test/` since 10-24, and `git blame` on run-fixture-network.ts lines 809-855.

Not inspected, or would disprove:

- No verify log from before the change survived (closed leaves' implementation logs are gone). So the old per-script times of these two tests are not directly shown; only the total verify time is.
- I did not run the scripts or read the per-step `duration_ms` in the runner's `report.json`, which would attribute the 740 s step by step.
- I did not break down which test files make up the 344 s of `test:satellite-network`.
- I did not measure the cost of a single live lighthouse/blepsis call.
- This hypothesis is wrong if `report.json` shows the chain steps are a small share of the 740 s.

Related reports: Tamdoma/tamdoma-framework#427 is in the same area (renderer chrome.json/nav_routes in the chain) but is a different defect. Search: `gh issue list -R Tamdoma/tamdoma-framework --state all --search "fixture-network verify slow"` and `"satellite-fixture-network lighthouse"` (limit 10 each), plus the filing account's issues since 2026-10-26 (limit 30). No covering report was found.

## Source: operator 2026-10-28T07:05Z

Check the latest issue that just came in. We need to bring back down the testing time. We cannot afford having tests run all night like this. Yesterday, or the day before yesterday was much better, but we also need to address the issue that we fixed yesterday but in a better way. Think about it from a system stinker perspective. Look at the system as a whole, look at the reinforcing and balancing loops and what's wrong with the targets, with the sensors, and with inputs and outputs. ome up with the best possible solution. Consult with slot B and slot C. Slot B should be codec's default effort and default model, and also slot C should be pi with muse wonder full contributor 1.0 model. Do it on autopilot. Goals: drastically simplify and cut down the testing time so that the merges pass fast and even faster than before the update.

## Agent findings

- F1 Merge verify per run (issues/verify-runs.jsonl, scope merge): 3.9-6.4 min through 2026-10-26T21:45Z (red bursts 7-12 min); 15.9 min at the cutover's first attempt 2026-10-27T00:10Z; 20.5-21.3 min on every run from 02:28Z onward, about 45 runs.
- F2 bun-test-isolation (`--isolate` on every package-script `bun test`, 022d40cf1, landed 2026-10-27T15:48Z) did not move the merge time: 21.1/20.9 min before it, 21.0/21.2 min after. Its cost, if any, sits off the critical lane.
- F3 Latest merge log (issues/open/template-image-slots/secondary-census-audit/implementation/check-verify-1793170399790-1083587.log): lane rest-d 1215.84 s = the whole verify; rest-b 255 s, rest-a 207 s, rest-c 192 s, cf-workers-deploy 150 s, motion-probe 104 s. Inside rest-d: test:satellite-fixture-network 739.80 s, test:satellite-network 343.82 s, test:variant-parity 51.6 s, test:lighthouse-floor 41.4 s.
- F4 Fixture-network summary in the same log (run-1 steps): 294.8 s total over 25 steps, of which chain-network-variety-review 146.9 s and chain-per-site-site-render 146.4 s; every other step under 0.5 s. Each is one `chainRunBuild` (run-fixture-network.ts `chainRunBuild`): a dev-source render plus an audited render with live lighthouse and blepsis. The runner repeats all steps in a second child run for the determinism compare, whose `mainRelSet` excludes the chain network, so run 2's chain renders are not compared.
- F5 Prior speed charts on this repo: verify-speed (10-08), test-cost (10-13), check-speedups (10-25), suite-reshape (10-19), merge-speed (10-20), verify-core-waves (closed 10-26). Each removed cost once; no merge-time target or alarm exists, so the time rose again with the next leaf that added cost (cutover).
