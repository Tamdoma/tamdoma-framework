# Chain audit evidence

## Question

Q1. Where does the chain's audited render get its lighthouse and blepsis results in the merge verify: live tools on every call (today), real recordings replayed, or fabricated outputs?

Q2. What ties a recording to the build it measured, so a changed fixture cannot reuse stale scores?

Q3. Does the merge verify also need a separate current-build browser/font check beside the replay?

### Carries

- Cutover review-B F2 (issues/closed/satellite-generated-design/renderer-package-cutover/review-B.md): fabricated scores from `writeToolEvidence` and a stub font prove nothing. That point stays binding.
- Standing design: an outside stage replays output recorded from one real run with source, revision or date and the capture command, re-recorded never hand-patched; a fresh call is never a silent fallback; no merge requires a live run.

## Findings

- E1-E7 in [map-merged.md](../slots/map-merged.md). Live audited passes: 7 per verify (A,C).
- Replay path exists (B,C, inspected 2026-10-28): `renderSites({audit_evidence_dir})` (render-sites.ts) maps `<dir>/<siteId>/{lighthouse,contrast,exiftool}.json` onto the audit's `*_recorded_output` inputs; audit-core.ts uses a recorded file when given, else runs `runLighthouse` / `liveContrastEvidence` live. That silent live fallback is how the chain reaches live tools.
- Measurement 2026-10-28 (A, scratch worktree at 66fd8aee6, wrapped binaries, `site-nav-routes.test.ts`, one `chainRunBuild`): see [build-count.md](build-count.md) Findings for the live-tool share.
- Binding (C, rebuttal): input hashes via the existing `currentBuildInputHashes` are checkable before the audited render; a dist hash is not available until after the pass that consumes the evidence. A's "dist hash" gives way to input hashes.
- Package states needing recordings (C): site-1, site-2, and site-2 after the repair package lands (the variety-review accept leg rebuilds site-2).
- Q3 split: B keeps a current-build font/browser proof unless an existing independent proof covers the F2 font failure; C says input and tool-version binding already proves the recording measured this build. Inspected 2026-10-28: the recorded contrast evidence (`TextStyleEvidence`, contrast-core.ts) carries size, weight and colors, not font family, so font loading is not in the recording itself. The F2 font defect was repaired in the committed fixture assets; those assets are build inputs, so any font change breaks the input binding and forces a live re-record in the causing leaf.
- Exiftool (C): the `AUDIT_SATELLITE_EXIFTOOL_VERSION='13.10'` pin is a stand-in version, harmless while chain sites carry no photo evidence.

## Taken

A's pick under autopilot, 2026-10-28.

- Q1: replay real recordings captured once from live lighthouse and blepsis on the chain fixture build, through the existing `audit_evidence_dir` path. The chain helper stops deleting the lighthouse pin and stops putting live tools in reach for the audited pass. A missing recording refuses with a named error and the capture command, never falls back to live. Reason: removes the live browser from every merge (7 audited passes, see build-count) while keeping F2's property, real measurements of these packages. Rejected: live with fewer repeats (still a live browser and minutes per merge, invites the next chart); fabricated outputs (F2). Consultants: (A,B,C).
- Q2: each recording set carries a manifest with the capture command, date, renderer version, lighthouse and blepsis versions, and the build input hashes of each package state (site-1, site-2, site-2 repaired). Before the audited render the chain helper recomputes those hashes and versions and refuses on any mismatch, naming the capture command. The capture command is a package script outside every verify lane. Reason: fail-closed, checkable up front with existing code, and the re-record cost lands on the leaf that changed an input, once. Rejected: sample-drift checks only (miss same-slug changes); dist hash (not available before the pass, C). Consultants: (A,B,C) on intent; implementation per C.
- Q3: no separate browser check in the merge verify. Reason: the font assets F2 repaired are build inputs, so the merge verify can only replay a recording made from those exact assets; a font change breaks the binding and forces a live re-record in the causing leaf. A browser runtime change with identical inputs is covered by binding the lighthouse and blepsis versions. Standing dissent: B keeps that a changed browser runtime under the same tool versions is not covered.
- Exiftool stays as is: no photo evidence in chain sites, no cost, outside this outcome. Standing dissent: C would record a real empty exiftool output.
- The fixture summary's `tool_checks` reports what ran (recorded, with the manifest date) instead of "not run".

### Correction after final check (A's pick, 2026-10-28, from slots/final-check-B.md and final-check-C.md)

Verified before adopting: `currentBuildInputHashes` (_shared/libraries/build-record.ts) pins `chrome` and `chrome_plan` to `EMPTY_SHA256` for site-package sites while the package renderer reads `04-content/chrome.json`; the runner pins `AUDIT_SATELLITE_LIGHTHOUSE_VERSION='12.4.0'` while package.json installs lighthouse 12.8.2; `audit_evidence_dir` maps `exiftool.json` for every site.

- Binding covers every file the audited render reads (C F1.1): the build input hashes plus `04-content/chrome.json` and any other site input the package render consumes that those hashes leave out. Open for the plan: the full list of rendered inputs not in `currentBuildInputHashes` for package sites, checked against `site-package-render.ts`, not assumed.
- Versions bound are the ones the tree pins, read without spawning a tool (C F1.3): the renderer version and the installed lighthouse package version (`node_modules/lighthouse/package.json`, lockfile-pinned). At replay the chain helper sets `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` from the manifest after checking it equals the installed version, so the audit's readiness read spawns nothing and states the true version. Machine-level tools (blepsis 0.1.0 at ~/.local/bin, the Chrome lighthouse launches) are recorded in the manifest as provenance and not enforced: they update outside the tree, and enforcing them would turn an unrelated host update into red merges for leaves that changed nothing. Standing dissent: B wants the browser runtime bound.
- Font proof moves to capture time (B F1, C F1.2): the capture command refuses when a captured page's font fails to decode or apply, so the recording can only be made from packages whose fonts load. Open for the plan: the detection source (lighthouse console errors in the raw report, or a computed-family read), proven by a stub-font capture that refuses. The merge verify adds no browser check.
- Each recording set writes a real `exiftool.json` (C F1.4): an empty array when the site has no photo evidence. The exiftool version pin is unchanged.
