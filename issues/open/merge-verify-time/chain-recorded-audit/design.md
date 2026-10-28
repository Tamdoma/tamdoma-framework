# Design: chain-recorded-audit

## Binding decisions, verbatim

### chain-evidence (issues/chart/merge-verify-time/forks/chain-evidence.md)

#### Taken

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

### build-count (issues/chart/merge-verify-time/forks/build-count.md)

#### Taken

A's pick under autopilot, 2026-10-28.

No change to the build count. Reason: the measurement shows the cost was the live tools, not the builds; once the replay lands, the remaining builds cost seconds, and removing them would touch the determinism plan and three owners' criteria for no material gain. Removing over adding favours not touching working proofs. Rejected: run-2 chain skip (2 s for a D13 trace and a mode split), shared build (couples criteria), dev-source pass removal (seconds, needs a consumer trace). A changed its own map position (2a/3a) on this measurement. Consultants: C and B picked the run-2 skip on the 293 s estimate the measurement replaces; their check on this shape is recorded in [final-check](../slots/final-check-B.md) and [final-check](../slots/final-check-C.md).

### lanes-and-loop, parts owned by this leaf (issues/chart/merge-verify-time/forks/lanes-and-loop.md)

- Q2 parts 1-3 and the corrections "Chain proof target restated" and "Uncovered live path": owned here.
- chain-evidence: the replay, the refusal at replay and `tool_checks` are owned here; capture, manifest, evidence key and font refusal belong to chain-evidence-capture. Leaf review correction (A, slots/leaf-review-B.md F8): the correction's "Machine-level tools ... not enforced" replaces Taken Q3's sentence that version binding covers a browser runtime change.
- Excluded: Q1 lane rebalance and the "Lane target" correction belong to verify-lane-balance. The total-time regression sensor is off route (akrogon).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Recorded-output rule: the chain replays chain-evidence-capture's committed recordings; a missing or stale recording refuses, never a silent live fallback.
- Replay support already exists (`renderSites` `audit_evidence_dir`, audit-core `*_recorded_output`); capture machinery comes from the prerequisite leaf chain-evidence-capture, so this leaf builds no machinery.
- Every chain stage other than the three tool outputs stays real on the current head; no chain assertion is dropped (criterion 2).
- Criterion 3 shows a deliberate break turning red.
- No merge requires a live run: after this leaf the chain-bearing scripts start no lighthouse or blepsis process.

## Leaf architecture

Owned surfaces:
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: `chainRunBuild` stops deleting `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` and stops prepending `node_modules/.bin` for the audited pass; it compares the manifest's per-input hashes and key with chain-evidence-capture's function over the current tree, naming the first differing input and installed lighthouse version first, sets the pin from the manifest, then passes `audit_evidence_dir` for the current package state. The summary's `tool_checks`. The run time limit for the fixture-network script, covering its `--child` runs and the phases in `fixture-network/phases/phases.ts` that run in the main process (C).
- The chain-building bun tests (`site-design-chain.test.ts`, `site-nav-routes.test.ts`): their 900 s timeouts.

Time-limit contract (B F4, C N2): when a limit expires the command fails and its active child work stops; a parent that exits while children keep rendering does not meet criterion 5. The runner's `Bun.spawnSync` blocks its own event loop, so an in-process timer cannot fire: the `--child` runs use `Bun.spawnSync`'s own `timeout` option, and the `test:satellite-fixture-network` package entry runs under an outside watchdog that kills the whole process group on expiry (for example coreutils `timeout`), covering the main-process phases (A,C). Open for the plan: the measured post-change durations under a normal parallel verify, not a quiet host; whether bun's test timeout stops a chain test's spawned children, and if not, the same watchdog form for those tests.

Criterion 1 proof (B F1): both scripts run with `lighthouse` and `blepsis` replaced on PATH, including `node_modules/.bin`, by stubs that log and exit non-zero; the stub logs show no call.

Consumers of the changed state:
- `render-sites.ts` reads `audit_evidence_dir/<siteId>/{lighthouse,contrast,exiftool}.json`; audit-core reads them through `lighthouse_recorded_output`, `contrast_recorded_output`, `exiftool_recorded_output`, and still runs its sample-drift checks (`LIGHTHOUSE_SAMPLE_DRIFT`, `CONTRAST_SAMPLE_DRIFT`) on them.
- audit-core `readinessVersion` reads `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` or spawns `lighthouse --version`; with the pin set from the manifest nothing spawns.
- `execChainSiteRender` and the accept leg of `execChainVarietyReview` call `chainRunBuild`; the accept leg runs after the site-2 repair package lands, so the helper selects the recording by package state.
- `phases/chain-negative.ts` runs the design steps through site-render with the same helper and recordings.
- `homepage-chain-spine.test.ts` asserts the step table; the step list does not change.
- A package font change trips `SITE_PACKAGE_FONT_SHA` in the design-check step before `chainRunBuild`, so criterion 3 uses chrome.json, not a font (C).

Exclusions:
- `test:lighthouse-floor` keeps its own live lighthouse use.
- The exiftool version pin stays.
- Lane membership belongs to verify-lane-balance; capture, manifest and evidence key to chain-evidence-capture.
- `--isolate` stays on every `bun test` script.
- Operator amendment 2026-10-28: criterion 1's tools-unable-to-start result excludes chain-evidence-capture's live-browser capture cases (`chain-capture-font-gate.test.ts`, `chain-capture-refresh.test.ts`), which stay in `test:satellite-network` and run live unchanged; the rejected `SATELLITE_TOOLS_UNAVAILABLE` skip is not used (brief criterion 1).
