# Rebuttal: merge-speed, seat B

## F1. The pool projection needs a green baseline and the actual longest items

The merged map's lanes fork carries A's `414 / 3 ≈ 138`, then `core ≈ 140 s`. That division is a lower bound under fixed durations, not a demonstrated schedule. A's map says the underlying scratch run had three red items, with causes not investigated. The merged map omits that qualification. Failed cases can execute different work, so this run cannot establish the proposed green wall or its savings.

A's supporting claim that the longest rest item is 33.5 s is also wrong for the rest set. The latest green merge log reports `test:variant-parity` 54.32 s, `test:e2e:emdash-kit` 67.64 s, and its required preceding unit suite 20.86 s. The emdash pair must be scheduled as approximately 88.50 s of ordered work. These durations are from a different run than A's idle measurement and must not be combined into a claimed measured schedule, but they disprove the stated whole-set maximum.

Correction: label 138 s as an ideal lower bound from a red-run timing sample. Calculate the candidate schedule using all actual task groups and validate its wall with a green full run before treating 140 s as attainable.

Evidence: map-A.md opening evidence paragraph and Pick; map-C.md F5; latest verify log `issues/open/declined-guide-publish/declined-guide-publish/implementation/check-verify-1792451021117-3714970.log`, read through `akrogon log` from the framework root; package.json rest-c keeps the emdash unit → e2e pair together.

## F2. Width three does not preserve the load profile

A's Pick says, “Same concurrency as today, so the load profile does not change.” I disagree. Three active script processes can contain very different browser, build, subprocess and memory work. Longest-first scheduling changes which heavy items overlap each other and core's nine direct members. Keeping the width does not remove shared-state or contention risks.

The merged map already names former lane neighbours sharing scratch, but it should also state this resource-composition risk. Width is a limit on script jobs, not browser processes. Preserve the existing keep rule and require a candidate-versus-control load comparison. Do not describe width three as evidence that the new schedule has the same load.

Evidence: package.json has heterogeneous rest items, including Playwright e2e, Bun test collections, fixture runners and typechecks. The measured emdash pair in F1 alone occupies a worker much longer than most rest items.

## F3. I still prefer removing waits, then editing existing lanes

I hold this position against A/C's pool-first choice. The repeated-chart argument overstates the evidence for ongoing drift: suite-reshape's recorded lanes decision split the rest-b remnant into rest-b/rest-c and explicitly left rest-a as a possible next bottleneck. Today's rest-a bottleneck does not by itself prove that a previously balanced three-lane arrangement drifted out of balance.

There is a concrete smaller candidate: remove F3's mocked retry sleeps, then move factory-update to rest-c if independence holds. Using the latest green member times, that predicts approximately 162/151/161 s. This estimate also requires a green measurement, but it needs no custom spawn, signal, failure-aggregation or timing-order logic. A pool may improve that further. Establish the remaining measured gap before taking on its maintained runner and ordering rules.

Evidence: my map F3/F4; suite-reshape/forks/lanes.md, Taken; latest green rest-a 205.51 s, rest-b 151.26 s, rest-c 130.86 s, factory-update 30.27 s and mocked retry waits approximately 13 s.

## F4. One selftest-overlap probe cannot settle the flake risk

I retain fast-before-core against A/C's proposed selftest move. The merged map says “one probe measures it,” but a successful probe establishes one completion and wall time, not an unchanged inconsistent-failure rate. Selftest already varies from roughly 45–77 s across recent green merges. The current layout also produced an identical-tree red/green pair elsewhere, so a clean single run is weak evidence for accepting additional overlap.

If the operator reopens placement, compare candidate and control under comparable load and report every red, not only the fastest green. Do not combine the selftest move with the pool change: otherwise a new red has two changed scheduling causes. This is a separate operator fork under the existing lock, not a free consequence of idle cores.

Evidence: my map F1/F6; map-A.md Findings and Pick; verify-speed Off route; suite-reshape/forks/lanes.md, Taken, explicitly keeps fast before core.
