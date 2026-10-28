# Brief: chain-recording-upkeep

## What

Three changes to the chain recording set delivered by chain-evidence-capture and replayed by chain-recorded-audit:

1. The manifest holds one entry per chain site and package state (site-1, site-2, site-2 repaired), each with its own input hashes, key and capture date. Shared inputs (chain-level config, renderer version, lighthouse version, Chromium revision) are entries of every state that binds them. One capture run replays the recordings of states whose key still matches and runs lighthouse and blepsis live only for the states whose key changed (B,C).
2. `test:satellite-fixture-network` moves from the core rest lists into `framework:verify:cheap`, so every leaf's own check runs the chain on the replay path and meets every replay refusal (changed input, missing recording, Chromium mismatch) before the merge lane. No second checker is written (A, from B F4 and C F4-F5).
3. The capture runs lighthouse in the Chromium pinned by the installed playwright-core and refuses when the launched browser is not that version; the Chromium revision is a key entry, so a playwright-core upgrade invalidates every state and forces a real re-capture (B F3, C F1, C F3).

## Why

issues/chart/verify-time-tradeoffs: chain inputs changed in about 45 fixture commits and 54 renderer commits in two weeks, so re-recording is routine. A whole-set re-capture costs about 7 min, and a stale recording found only in the serial merge lane costs a red merge. The capture today uses the machine's Chrome (156.0.8078.47 here), which updates by itself, while playwright-core 1.63.0 pins Chromium 153 through the lockfile. This leaf consumes chain-recorded-audit's replay and manifest check, chain-evidence-capture's capture script and evidence-key function, and verify-lane-balance's lane arrangement and its measured stage times.

## Done-criteria

1. After one byte changes in an input bound by exactly one site and package state, a capture starts lighthouse and blepsis only for that state's pages; every other state's recording files and manifest entry stay byte-identical. After a change to a shared input, every state that binds it is re-captured (B F1, C F1, C F2).
2. With a chain input changed and the recordings not re-captured, `bun run framework:verify:cheap` fails naming the changed input, the state and the capture command, and starts no lighthouse or blepsis process; with matching recordings it passes (A,B,C).
3. On this host, `bun run framework:verify:cheap` followed by `bun run framework:verify:core` stays below 4.01 min and below the total at this leaf's base, and `bun run framework:verify:cheap` alone takes no longer than the longer of its own base time and the moved script's own base duration, all measured at this leaf's base, with before and after stage and lane times recorded (C F2); if moving the script cannot meet this, the report names the measured cost and the leaf stops instead of claiming done (B F2, C F2).
4. A capture launches lighthouse in the Chromium of the installed playwright-core whatever Chrome the machine has, records the report's browser version per page, and refuses when that version's major differs from playwright-core's pinned Chromium `browserVersion` (C F3).
5. With the installed playwright-core Chromium revision different from the manifest's, the chain refuses before its audited render naming both revisions and the capture command, and a real capture clears it (B F3, C F1).
6. The committed recording set is re-captured under the pinned Chromium, with per-state capture dates shown in the fixture summary's `tool_checks` (C F7).
