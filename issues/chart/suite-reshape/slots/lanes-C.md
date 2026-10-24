# Blind notes: lanes (seat C)

Read: fork lanes (Question), spawn-cost (Findings, Taken), capture-cost (Taken, held from earlier rounds), CHART (Forks taken, Open forks). Log evidence read 2026-10-19. No test, verify or browser command run; no repository file changed.

Framing fact that drives every answer below: after the two taken forks, the numbers the fork carries (same-load arithmetic, 463 / 497 / 312 / 266 s) are stale. They assume 45 s captures. After sharing (2 captures left in storefront-evidence) and the session (about 22-25 s of a 46.7 s capture is process-start overhead, spawn-cost Findings), a capture should cost roughly 22-25 s and meta-content-coverage should land near 90-110 s: 2 shared captures about 46 s, spaced-checkout 30 s, repairs' 4 single-route captures shrinking from 28 s, other files about 2 s. The rest-b remnant's heavies (e2e:emdash-kit, variant-parity, offer-tracking, version-migration) are Playwright and Astro-build work, not blepsis ops, so the remnant stays near 235 s. Lane layout must be decided from post-fix measured times, not rebalanced now on pre-fix numbers.

## Q1 Where meta-content-coverage runs

Pick: its own core member, moved in the lanes leaf after sharing and transport have landed and been measured.

Reason: even at its post-fix size (90-110 s), leaving meta in rest-b makes rest-b about 330 s and keeps it the pole by a wide margin. As its own member it runs beside the remnant, and the pole becomes the remnant (about 235 s) or rest-a (188-193 s across the green logs I read). The move is one token in package.json (`framework:verify:core` gains a member, `framework:verify:rest-b` loses one), no script rename, no test file moves, and verify-aliases still sees the script reached exactly once.

Cost: one more browser-heavy process in parallel during core. That is a load question, answered by the keep/drop rule in Q4, not a correctness question: meta already runs beside 9 other core members, uses per-run temp dirs and an ephemeral-port static server.

Rejected:

- Stays in rest-b. Costs about 90-110 s on every merge for zero benefit once the remnant is the alternative pole. The only argument for it is fewer parallel browsers, which Q4's measured rule can revisit if inflation eats the gain.
- Split by test file. It shreds one skill's test directory across lanes, needs new script names for file subsets plus a home for the cases script that `test:meta-content-coverage` chains after `bun test`, and every future file added to that directory must be assigned or the exact-once and orphan checks in hooks:selftest fail closed. The gain over own-lane is internal parallelism of meta (spaced-checkout and repairs beside storefront), at most about 30 s, bought with permanent assignment upkeep. Revisit only if meta is still the pole after getting its own lane.

## Q2 The rest-b remnant (about 235 s, 44 members)

Pick: two sequential lists balanced by measured duration (rest-b and rest-c), balanced from the post-fix core log, with `test:emdash-kit` and `test:e2e:emdash-kit` kept together in one list in that order.

Reason: balanced halves put the remnant near 115-120 s per list, below rest-a, so the pole moves to rest-a instead of a hand-picked heavy member. Keeping the emdash pair together is not a preference: hooks:selftest pins it (verify-aliases test "emdash-kit unit and e2e stay in one lane in order", which searches lanes named `framework:verify:rest*`), so a rest-c list satisfies the pin while moving members out to core level breaks it. No member changes what it runs; only list assignment changes.

Cost: hand-balanced lists drift as members grow or are added. Accepted, with Q5's recording as the counterweight. One more parallel lane of mostly small processes; the browser-heavy members should be spread across both lists, not stacked in one, so the two lists' browser peaks do not align with each other. Balance by measured seconds and secondarily by not putting e2e:emdash-kit (60 s, Playwright), variant-parity (49 s) and mpa-navigation in the same list.

Rejected:

- One sequential list. Leaves about 115 s on the table after Q1 (pole 235 s instead of rest-a's 190 s) to avoid a package.json edit. Not worth it at merge frequency.
- Heaviest members out as core members. `test:e2e:emdash-kit` cannot move alone: the alias pin requires it in a rest lane after its unit sibling, so this option means editing that test and re-deciding why unit-before-e2e was pinned (fixture installs belong to the tests, per the same test). It also turns each moved heavy into a named pole that grows silently as a single-member lane, where a list at least shows its total in one Done line. The motion-probe precedent moved one member out of rest-a to cut that lane (merge-flow core-speed, taken 2026-10-11); here the remnant needs breadth split, not extraction.
- Run all remnant members in parallel (`bun run --parallel` over 44 scripts). The fork does not list it; I reject it anyway because it will be suggested. Pole would become the slowest single member, but 44 concurrent processes on top of 9 existing lanes, several launching browsers, is exactly the load shape that produced browser launch failures under today's milder parallelism (test-cost browser-cost, 2026-10-13: one core run at 409 Chrome processes, 8.3 cores average). Bun's parallel runner has no concurrency bound to set.

## Q3 Does fast keep running before core

Pick: yes, unchanged. Fast stays a stage before core, and this fork does not reopen it.

Reason, cost first: stage order is worth real host time on red leaves. Of 271 merge rows in issues/verify-runs.jsonl, 134 are red and 78 of those finished in under 150 s (read 2026-10-19); a sampled one (neutral-identities, 87 s) shows `framework:verify:fast` exit 1 and core `not_run`. Overlapping fast with core makes every one of those runs pay for core anyway. Accuracy second: verify-speed already rejected fast beside core for selftest under browser load (2026-10-08, off route in that chart), and nothing in this chart's fixes reduces browser count in core; the session reduces client processes, not browsers. Cheap itself contains test:browser-owner (13.6 s), so even splitting fast does not give a browser-free stage to overlap.

Cost of keeping: after Q1 and Q2, fast's 70-78 s is about 30% of a roughly 260 s suite and the second-largest block. That is the accepted price of fail-fast. If core later drops under fast's time, this question earns its own fork with a measured selftest-under-load run.

Rejected: fast parallel with core as an extra lane (cost and load above, plus failure reporting changes shape: run-verify-stages `not_run` lines disappear and a cheap-red leaf reports core failures too, which changes triage if not verdicts); moving hooks:selftest into core or leaf checks (off route since the intake locks; selftest at 44-52 s would also become a mid-size core lane and lose the fail-fast property for the checks it owns, including the verify-alias pins the lane moves depend on).

## Q4 Which load probes, and what keeps or drops a move

Pick: no new probe runs before the taken leaves land. The probe sequence is: (1) spawn-cost 3a's counted core run, already taken, which sizes blepsis starts per member and predicts post-session lane times; (2) the framework transport leaf's own merge verify log, which is a full core run at real load with per-script Done times, giving the post-fix lane table for free; (3) only if a proposed move is close, one targeted concurrent run of the two affected lanes on an idle host, comparing each member's Done time against its in-verify Done time.

My earlier A1/A2 probes are withdrawn for this fork: they measure today's suite (420 s meta, 45 s captures), which stops existing after the taken leaves. Probing lane load now would size the wrong layout, and any run today would also pollute seat A's counted run.

Keep/drop rule, stated in numbers the logs support. Green core walls are stable (655-667 s in the four green logs I read) and most lane times repeat within a few seconds, but browser lanes vary hard: test:playback-probe took 105 s in two logs and 45 s in another. So a move is kept only if all hold: the post-fix log shows the target lane is the pole by at least 40 s over the next lane; the predicted saving stays at least 30 s after inflating moved members by the historical parallel factor (rest-a 235 s alone, 327 s in parallel core, about 1.4x, merge-flow measurements 2026-10-11); and the lanes leaf's merge verify is green with no previously-green member inflating past the old pole. Below those thresholds, drop the move: the gain is inside browser-lane noise and not worth a layout change. Any red that appears only under the new parallelism drops the move regardless of time; it is never fixed by retrying or relaxing the test.

## Q5 What records or guards lane time

Pick: nothing new in the framework. Record using what already exists: every merge log already contains per-script Done times from bun's runner and the two verify-stage wall lines, and issues/verify-runs.jsonl already records every merge run's duration and log path. The lanes leaf's done-criteria should include the post-change lane table (member, Done seconds, from its merge log) in the leaf evidence, so the next reshape starts from a baseline instead of re-deriving one.

Reason: verify-speed already decided this ("recorded time no ceiling", round 4, 2026-10-08) and the evidence since supports it. A ceiling turns load noise into false reds: playback-probe's 45 s versus 105 s across green logs is a 2.3x swing with no code change, so any ceiling tight enough to catch drift fires on noise, and any ceiling loose enough to be safe catches nothing. New timing-collector code is stacking: bun already prints the numbers; a parser adds a thing that itself needs tests and maintenance to produce a report nobody is tasked to read.

Rejected: per-lane time ceiling in selftest or verify (false reds above); a balance assertion over package.json member counts (counts are not durations; rest-b's 45 members include 30 ms and 60 s scripts); a new report script in the framework (unowned output). The honest cost of the pick: regrowth is visible only to someone who reads the logs or the verify-runs trend. That is the same visibility that produced this chart, and it worked, 360 s of growth inside meta notwithstanding. If regrowth must be pushed rather than pulled, that belongs to akrogon's verify-runs reporting, not to framework code.

## Q6 Leaf split for the remaining work

Pick, in merge order: (1) capture sharing (framework, one test file plus its read helpers); (2) framework transport (page-measure bc() session client, capability probe, fake-blepsis harness adaptation), blocked-by the blepsis leaf; (3) lanes (package.json only: meta to core, rest-b split into rest-b and rest-c), conditional on Q4's rule applied to leaf 2's merge log. The blepsis session leaf is first overall per spawn-cost Taken and proceeds in its own repo; capture sharing does not depend on it and should not wait for it.

Reason: sharing is the largest single gain (about 270 s), touches one test file, and its proof is self-contained (68 tests, 343 expects, a deliberately broken shared capture reddening the same tests). Transport is a shared production library change with the widest blast radius in the chart; it lands alone so a red in any browser lane is attributable. Lanes last because Q4's rule needs post-transport numbers, and the lanes diff is pure package.json, so its merge verify is a clean before/after wall measurement. Each leaf's merge pays the then-current wall (about 463 s, then about 400 s, then about 312 s by the stale-arithmetic update above), and each of those runs is the acceptance measurement for its leaf, so the proof cost is not overhead on top of delivery.

Rejected: sharing plus transport in one framework leaf (delays the 270 s gain behind the blepsis leaf, merges two unrelated failure surfaces, and makes savings attribution impossible); lanes combined with transport (balances lanes on pre-session durations, which Q4 forbids); lanes first (balances around a 420 s meta that is about to shrink to about 100 s, guaranteeing a second rebalance).

## Evidence

- better-than-training · issues/verify-runs.jsonl, parsed 2026-10-19 · 271 merge runs, 134 red, 78 red finishing under 150 s; sampled fast-red log (neutral-identities) shows fast exit 1 at 83.9 s and core not_run. Basis for Q3's fail-fast value.
- better-than-training · four green merge logs read via `akrogon log` (url-serving, cadence-ideation, launch-recovery, pool-parity), 2026-10-19 · core 656-667 s, rest-b equals core wall in each; meta 420-425 s; rest-a 188-193 s; e2e:emdash-kit 60-61 s, variant-parity 49 s, offer-tracking 37 s; hooks:selftest 44-52 s, cheap 25.5-25.6 s; playback-probe 45 s in one log, 105 s in two others. Basis for the noise thresholds in Q4 and against ceilings in Q5.
- better-than-training · package.json scripts `framework:verify:core`, `:rest-a`, `:rest-b`, `:fast`, `test:meta-content-coverage`, `test:emdash-kit`, `test:e2e:emdash-kit`; read 2026-10-19 · lane layout is plain script lists; meta is one token in rest-b; emdash unit and e2e are adjacent in rest-b.
- better-than-training · .claude/hooks/tests/verify-aliases.test.ts (exact-once coverage, orphan preservation, emdash-kit one-lane-in-order test) and playback-lane.test.ts (hard-coded lane name list); read 2026-10-19 · lane moves are guarded by hooks:selftest, and adding a rest-c name must be checked against tests that enumerate lane names.
- better-than-training · issues/chart/merge-flow/forks/core-speed.md, taken 2026-10-11 · rest-a measured 235 s alone and 327 s inside parallel core (about 1.4x inflation); a lane move (motion-probe) was kept only if the measured wall was shorter. Direct precedent for Q4's rule.
- better-than-training · issues/chart/test-cost/forks/browser-cost.md, 2026-10-13 · one `framework:verify:core` measured at 409 Chrome processes, 8.3 cores average, 15.9 GB; host is 32 cores, 123 GB (measured 2026-10-19 in the map round). Basis for rejecting unbounded parallelism in Q2.
- better-than-training · issues/chart/verify-speed CHART and forks, handed off 2026-10-08 · five-lane design origin, "recorded time no ceiling", fast-beside-core rejected for selftest under browser load. Precedent for Q3 and Q5; reopening either needs new measurement, which this fork does not have.
- estimate, not measurement · post-fix sizes in the framing paragraph · capture about 22-25 s (46.7 s measured minus 22-25 s fixed overhead, spawn-cost Findings), meta about 90-110 s, remnant about 235 s unchanged. All Q1 and Q2 picks are conditional on Q4 confirming these from the transport leaf's log.

## Pitfalls

- P1 More lanes, more concurrent browsers, launch failures and timeouts at the margin. The sample logs already show browser_launch_failed retries in rest-a under today's load. Removed by: Q4's rule (any parallelism-only red drops the move), spreading browser heavies across both new lists, and never raising a timeout to make a lane layout pass.
- P2 Balance computed once, then drift: a member grows (as meta grew about 360 s inside one script name after its fixture landed 2026-10-16) and its list quietly becomes the pole. Removed by: nothing automatic under Q5's pick; the lane table in the lanes leaf's evidence plus verify-runs durations make the next drift findable in one log read. Named honestly as pull, not push.
- P3 Adding `framework:verify:rest-c` breaks a hard-coded lane list somewhere (playback-lane.test.ts enumerates fast, rest-a, rest-b; docs may too). Removed by: grepping for the lane names as part of the lanes leaf and updating pins in the same diff, with hooks:selftest as the detector since it runs before core.
- P4 The emdash pin is about order within a lane, and a careless rebalance that splits the pair or reverses it reds selftest on every leaf until fixed. Removed by: Q2's constraint stated in the leaf brief, verified by selftest in fast before core ever runs.
- P5 Lane moves change which tests run beside each other, exposing a latent shared-resource bug (fixed port, shared file) that sequential order was hiding. Ports and files audited clean in the map round, but only for inspected members. Removed by: Q4's drop-on-red rule treats the first such red as evidence against the specific move, and the fix (own port, own temp dir, per test-cost precedent) lands as its own leaf before the move is retried.
- P6 Post-fix estimates are wrong in the interesting direction: if the session also shrinks remnant or rest-a members that use page-measure indirectly, rest-a may not be the pole and the balanced split is mis-sized. Removed by: Q4 step 2, balancing only from the measured post-transport log, and spawn-cost 3a's per-member counts predicting which members shrink.

## Questions the fork does not ask

- MQ1 What is the accepted end-state pole? After Q1 and Q2 the pole is rest-a (about 190 s), whose heavies are diffuse (factory-update 24 s, satellite-network 25 s, audit-design-impeccable 29 s, no single 60 s member). Does rest-a get the same two-list treatment now, or is 190 s the accepted core wall for this chart with fast in front (about 260-270 s total)? The fork asks only about rest-b, so the destination's target number is unstated.
- MQ2 Why lists at all? Bun runs sequential lists or all-parallel with nothing between. If the host supports more concurrency than 11-12 lanes but less than 50 processes, the missing tool is a bounded-concurrency runner, which is new code the operator's elegance lock pushes against. The fork should state that lists in package.json are the accepted mechanism for this chart, or ask the runner question outright.
- MQ3 Failure attribution under more parallelism: bun prefixes parallel output by script, and akrogon's log presentation groups by lane. Does anything, human or tool, depend on rest-b's output being one contiguous block? Splitting rest-b in two changes log shape for every future merge triage.
- MQ4 Host specificity: the destination says "on this host" (32 cores). Balance tuned here is wrong on a smaller host, where 12 lanes oversubscribe. Is that accepted permanently, or should lane count stay conservative enough for a plausible second host? Nothing in the taken forks states it.
- MQ5 Who owns the rebalance after the next big test lands? Q5's recording names data, not an owner or a trigger. If the answer is "the next chart, when merge time hurts again", state it; that is a defensible operating choice, and it is how the last three speed charts in this repo actually started.

Most important: do not rebalance lanes against today's numbers. Land sharing, land transport, read the lane table out of transport's own merge log, then move meta out and split the remnant only if the measured pole clears the keep rule.
