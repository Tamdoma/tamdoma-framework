# Merged map: completion-false-stops

Sources: map-A to map-E, HEAD e5f8edf389, 2026-11-18. A tag names the slots whose own map says the claim.

## Reproduction

- All four defects are present at HEAD, and none is already fixed (A,B,C,D,E).
- #685: the live stop calls the stop rule with no child judge (`hook-state-tracking.ts:1984,1993`, `evaluateAgentStop :1942`), so a crashed child with no SubagentStop adds `child-not-terminal` forever (`:1935`). The suspended branch records the stop and prints nothing (`subagentstop-skill.ts:117-131`, also `posttool-skill.ts:207-216`). Recheck proves the same child terminal with `proveAbsentChildTerminal` (`recheck-completion.ts:313-392`) and closes at once. Reproduced by harness (B,C), inspected (A,D,E).
- #688: `collectObserved` counts every assistant entry and model string (`effort-evidence.ts:288-309`, callers `:784` and the inline path `:859-884`). A Claude Code `<synthetic>` entry has no effort and zero usage, so both model and effort checks fail (`effort-guard.ts:168-180`). The mismatch then vetoes unrelated dispatches (`verification-gate-failure.ts:100-126`). Reproduced by fixture (B,C,D,E), with real entries sampled on this host (A,C,D,E).
- #691: the report's phase-key hypothesis is disproved, because both sides derive `direct-mode` the same way (`run-verification-gates.ts:92-94`, `skill-completion.ts:220`) (A,B,C,D,E). The real cause: `home-display-complete` passes `${network_root}` as a `path` arg, and `gateInputs` hashes the whole tree (`verification-gates.ts:494-515`, `residue-triage.ts:458-475`, commit 2e9c75f9a3). Any write under the network root voids the run. The run is voided by completion's own `evaluateAttempt` writing `00-network/unit-outcomes.json` before `consumeVerificationGates`, even in serial (B,C), and by sibling sites' writes (B,C,D,E). Recheck re-runs the gate, so it passes (B,C,D,E).
- #691 side defect: `formatCompletionNotice` strips the words `complete` and `passed` (`skill-completion.ts:180`). That truncates `home-display-complete` and turns `set coverage to "complete"` into `""` (B,C,D). The regex is pinned by `completion-result-notice.test.ts:121` (C).
- #702: `pruneHandoffs` deletes every handoff the current prep did not emit (`design-prep.ts:231-235,481,834`), and `blueprintPhaseRecords` admits a record only if its handoff still parses (`advance-phase.ts:150-170`). A normal run therefore ends with no admitted record (A,B,C,D,E). The final manifest also holds `units: []`, so restoring a record alone makes the close pass vacuously, checking no site (B shown by probe, C, D low confidence).

## Mechanism and systems

- Four mechanisms, four leaves, no blocked-by (A,B,C,D,E). #685 and #691 share a shape: recheck holds the stronger or fresher judge, so the live path refuses what recovery accepts (D,E, A's divergence loop). #691 and #702 share a shape: evidence bound to bytes or files that normal later work rewrites or deletes (D,E,C).
- Loop: false stops are fixed inside recheck, not the live rule, so the next variant fails live again (A,D,E,C "replay crutch").
- Loop: each stale-evidence escape adds a condition every pass must meet, and parallel writers raise the false-refusal rate (D,E,C "ambient-proxy ratchet").
- Missing feedback: a suspended stop has no reader and no notice (A,B,D,E,C). Nothing counts stops that recheck clears with no change (D,E). Recorded only (D K6, E X4).

## Settled shapes (no disagreement)

- K1 #685: move `proveAbsentChildTerminal` to shared infrastructure and pass it on every live stop path (`recordAgentStop`, both ledger backends, `posttool-skill.ts`), so live and recheck share one rule. When a stop whose own obligations are met still ends suspended, queue a notice through the existing notice surface naming the conditions and `replayCommand` (A,B,C,D,E). The existing refusals stay: a child still running in the task snapshot, a transcript with no terminal entry, or a child stamped at or after the worker stop (B,D,E). C adds: judge and notify only once the handback obligation is met, so intermediate waits stay silent. B adds: the receipt-before-stop order must carry the proof too.
- K2 #688: drop `message.model === '<synthetic>'` entries before observation in both the fork and inline collectors, so models, efforts, versions and the count stay aligned. An all-synthetic run reads `no-model-request` (A,B,C,D,E). Keep `<synthetic>` entries where they mark a crashed child (`inspectWorkerTranscript`), or K1 breaks (C). B adds: retained evidence for an already-blocked attempt is reclassified before demanding a rerun, where it still exists.
- K3b notice text: delete the word-stripping regex at `skill-completion.ts:180` and rewrite its pinning test to the property (B,C,D).

## Open forks

- F-a #691: what a passed gate run stays bound to.
  - O1 Never tree-hash a directory arg. Bind file inputs, `evidence.path` and declared `gate.artifacts`. Gates that need a deliverable bound declare it, for example arch-create-analytics-config (C,D). Applies to every skill (`homepage-directions-valid`, `chrome-copy-complete`, `editorial-direction-complete` share the pattern) (C,D).
  - O2 Directory args bind per-file revisions of files present at run time: new files don't void the run, edits to existing files do (E).
  - O3 Each gate declares its own read set (sidecar, config, dossier, persona, sitemap, dilutors, citations), so an edit to a file the check reads still voids the run (B).
  - Also raised: E's first step is a fixture naming the failing sub-condition, and a consume that finds a passed but stale run must say "stale: <which input>" instead of "unrun" (D,E). C would also drop `manifest_path` from the display-copy handoff. Nobody else raised that.
- F-b #702: where a phase close finds its admission evidence and its unit inventory.
  - O1 Stamp mode, blueprint, phase, route, `manifest_path` and unit ids on the dispatch record at admission, and have readers use the stamp. Unstamped old records keep the file read and get a named recovery (D, and part of C). This covers 31 re-read sites and `walk-receipt.ts:41`, `hook-state-checkpoint.ts:799,985` (C,D).
  - O2 Stop pruning dispatched handoffs. Keep or revision the filenames, and name what prevents relaunch: DONE logs and consumed markers (E, and part of C with revisioned names).
  - O3 Separate the current dispatch list from a durable phase inventory of obligations, so the manifest never ends `units: []` after a worked phase (B, and part of C).
  - Common ground: a close after a full run must check the sites actually worked, not pass vacuously (B,C,D X1).

## Pitfalls

- P1 The live judge must not close over a running child. The existing refusals and a failing still-running fixture remove this (A,B,D,E).
- P2 A global `<synthetic>` strip breaks crashed-child detection. Scope the strip to observation only (C).
- P3 Narrowing gate inputs could reopen edit-after-gate. The chosen F-a option must keep a failing case where an edit to a file the gate checked voids the run (B,E).
- P4 Keeping or stamping handoffs could reopen relaunch of finished units (`design-prep.ts:227-230`). A failing case, a finished handoff not re-dispatched, removes this (E,D).
- P5 Tests pin literal GATE_UNRUN, the notice text and the no-judge live path. Rewrite them to the property per 4a (A,C,E).

## Outside the intake (recorded only)

- The `<synthetic>` entries also break `forkCostCoverage` in `satellite-trial.ts:244` (C).
- `userprompt-controls.ts:371-385` reports a suspended background worker as "Batch complete" (C).
- `gateRunKey` omits `window_key` (D X3).
- 31 handoff re-reads and 26 `'direct-mode'` literals are copies of one rule (D X4).
- `advance-phase.ts:333-337` calls a suspended worker "still running" (B).
- #706 is recorded in satellite-build-blockers.
