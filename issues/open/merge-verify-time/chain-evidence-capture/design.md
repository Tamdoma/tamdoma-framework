# Design: chain-evidence-capture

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

Leaf review correction (A, from slots/leaf-review-B.md F8): the correction's "Machine-level tools ... not enforced" replaces Taken Q3's sentence that version binding covers a browser runtime change; that runtime drift stays unproven by design.

Ownership here: the capture, the recording set, the manifest, the evidence-key function and the font refusal. Excluded: replay in `chainRunBuild`, the refusal at replay, `tool_checks`, and time limits belong to chain-recorded-audit.

### build-count (issues/chart/merge-verify-time/forks/build-count.md)

#### Taken

A's pick under autopilot, 2026-10-28.

No change to the build count. Reason: the measurement shows the cost was the live tools, not the builds; once the replay lands, the remaining builds cost seconds, and removing them would touch the determinism plan and three owners' criteria for no material gain. Removing over adding favours not touching working proofs. Rejected: run-2 chain skip (2 s for a D13 trace and a mode split), shared build (couples criteria), dev-source pass removal (seconds, needs a consumer trace). A changed its own map position (2a/3a) on this measurement. Consultants: C and B picked the run-2 skip on the 293 s estimate the measurement replaces; their check on this shape is recorded in [final-check](../slots/final-check-B.md) and [final-check](../slots/final-check-C.md).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- This leaf's product is recording machinery for an outside stage: capture of lighthouse and blepsis output. Its proof is one known-good capture (criterion 1) and deliberate breaks that refuse (criteria 3 and 4).
- Recorded-output rule: recordings come from one real run with the capture command, date and versions, are committed as test input, and are re-recorded never hand-patched.
- Writer and checker share one rule: the evidence-key function is the single definition, called by the capture (writer) and by chain-recorded-audit (checker); no second copy.
- The capture is a live local tool run outside every verify list; no merge runs it.

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: expose the existing live collection that `runLighthouse` and the contrast path (`loadContrastPages`, `liveContrastEvidence`) already perform, so the capture gets exactly the recorded shapes the replay reads, with the same sampling, slug and scheme order (C). Production audit behavior is unchanged (criterion 2). Open for the plan: export the functions or have the audit write the outputs it computed; prefer the form that adds no mode switch to the audit.
- The capture script and its package.json entry, outside every `framework:verify*` list.
- The evidence-key function, in the runner or a shared test library next to it (open for the plan), and the manifest shape: named per-input hashes plus the key over them, so the checker can name which input differs (A,B,C).
- The committed recording set under the existing `fixture-network/homepage-chain/` fixture tree (exact path open for the plan), one directory per package state, per-site files in the layout `render-sites.ts` `evidencePaths` maps.

Evidence key contents (C): every input the audited render reads. Per site: the `currentBuildInputHashes` entries (build-record.ts) plus what they pin to `EMPTY_SHA256` or leave out for package sites, at least `04-content/chrome.json`. Chain level: the seeded network config and ledger fields `renderSites` reads (site list, domains feeding `siteUrlFor`, lighthouse floors and sample size). Plus the renderer version and `node_modules/lighthouse/package.json` version. Open for the plan: the complete list, checked against `render-sites.ts` and `site-package-render.ts`, not assumed.

Font refusal contract (B,C): the capture refuses unless, on every captured page, each package font face the page declares reports loaded in the live browser and the page's text renders in it, and no font decode error is logged. A decode check alone or a computed-family read alone is not enough (B F3). Open for the plan: the browser read that observes this (for example `document.fonts` face status plus a rendered-text check), using the browser the capture already launches.

Consumers: chain-recorded-audit reads the manifest, the set and the evidence-key function. `site-design.ts` `SITE_PACKAGE_FONT_SHA` validation runs before the render; criterion 4 updates the manifest sha so only the capture's check can refuse (C).

Exclusions: `test:lighthouse-floor` and production audit callers keep live tools. The exiftool version pin stays. No `framework:verify*` list changes.
