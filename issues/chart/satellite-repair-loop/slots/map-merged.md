# Merged map: satellite-repair-loop

Sources: map-A.md, map-B.md, map-C.md. Tags name the slots that hold a line. A's draft pick is marked "A's draft" and is what the rebuttal should attack.

## Agreed facts

- #914 fixed on main by 2c8ca105bf (A,B,C). Close naming the commit.
- No file overlap with issues/open/ leaves; satellite-sourced-names owns topic-facts.ts and content-weaver-contract.ts writes (B,C).
- `measurementIdentity` hashes prepare-rendered-review.ts itself (satellite-site-capture.ts:96-100), so every edit to prep recaptures peers today (B,C).
- photo-request.md has no program reader; stdout is the relay source (A,B). C proposes a merge instead.
- On package-era networks the first gate runs before homepage design, so no site has a package and prepare is skipped (photo-gate.ts:575); after a rewind the package exists and preview/favicon are written for the scoped sites (B,C).
- The full build writes tokens.yaml itself (site-dist.ts:1055), so gate prepare is not a build input (A, read 2026-11-28).
- #869's proof checked clause text only; its brief states the catch rate on real malformed photos is unproven (B, issues/closed/photo-rule-judges-anatomy brief.md:16) (A,B,C).
- #404/package-chrome-measure proofs never ran verify after a measurement-drift recapture (run-fixtures.ts:6452-6530) (B,C).
- advance-phase already closes `units: []` manifests (advance-phase.ts:508-517,724); SKILL.md step 7 documents the enter-blueprint bypass (A,B,C). Why the reported manifest kept a pending row is open (A,B); C names `null === null` and missing phase check in design-prep.ts sameEntry as candidates.
- Refresh consumers exist (prepare-briefs.ts:449 rejects stale `source_body_sha256`); only an operator producer is missing (A,B,C). No declared entry phase reaches content-prep (satellite-network-v2.md:11) (C, checked by A).
- Editing rendered-satellite-review.md changes rubric_blob and re-records 4 committed cases (distinct-15, nav-wrap, photo-carry, stub) (B,C).

## Forks with options

F1 photo-gate scoped run (#915 #916)
- 1a request file: delete the write, keep stdout (A,B). A's draft.
- 1b request file: merge scoped bullets into the existing file (C).
- 2a prepare (preview, favicon, tokens) runs only on the ask (`reply` undefined); reply runs consume placements only (B; C's 1B). A's draft.
- 2b leave prepare as is, documented output (A's map).
- 2c delete the package-site prepare branch (C's 1A). Cost: placement agent loses the preview on designed sites; favicon record path untested.

F2 peer freshness (#924)
- 2a drop the `measurement_hash` leg from peerCaptureCurrent for peers; peers recapture only on build, dist or package drift; verify unchanged (C; B's O3). A's draft. No added state check: a peer capture missing a newly required state already fails VARIETY_COVERAGE_MISSING loudly.
- 2b verify treats a peer fresh on build record and dist (B). Cost: two freshness rules plus the status twin.
- 2c prep emits review_only units for stale peers (A's map). Cost: model reviews of every peer after any prep edit.

F3 variety carry (#918)
- Key per site: site_package_hash plus the build record's renderer version (B, renderer version from B's own note). A's draft.
- Wider key: package hash + chrome.json + favicon + sitemap kinds; pooled sites on build record + dist (C).
- homepage_photos: always judged (B), A's draft; or carried when home photos unchanged (C).
- Pooled sites (no package): always judged (B), A's draft; or carried on build+dist (C).
- Mechanism: prep writes 08-review/variety-carry.json, the unit's carry_path names it, writeVarietyFindings merges carried pairs and stamps current capture hashes (B,C).

F4 photo anatomy (#917)
- 4a prep writes overlapping native-pixel tiles of each photo in `judge` with sharp (package.json:269), lists them in photo-carry.json; the Photos paragraph points the judge at them; rule 1.2.0 adds a full-resolution sentence so every 1.1.0 carry expires with no key code (B for tiles; A,C for the version bump). A's draft. Reason: the #917 reviewer was already told "judge from the image bytes" and judged from page captures; a 1600x1067 photo is about 1.7 MP and model vision input is downscaled near 1.15 MP, so a tile at native pixels is the view a crop would give, made without relying on an extra model step per photo.
- 4b rule text tells the reviewer to crop each hand, foot and face itself (bun + sharp), version 1.2.0 (A's map, C). Fewest lines.
- 4c version bump only. Rejected by all.
- Proof: deterministic tests that tiles exist for judged entries and a 1.1.0 verdict does not carry; 4 recordings re-record under the standing 3b answer; catch rate stays unproven and stated (no framework-made malformed-hand image exists; making one needs an outside image call). C proposed a new malformed-hand recorded case; A drops it for that reason.

F5 homepage zero close (#919)
- One close command, `advance-phase --manifest`, in SKILL.md step 7 (A,B,C). Done-criterion: re-entry after rewind with nothing owed writes `units: []` and closes through advance-phase. Cause found by a red-first fixture in the plan; C's sameEntry guard is the named candidate (A's draft). C would lock the guard now.
- replay-no-design.test.ts pooled shortcut in run-satellite-live-replay.ts stays (C).

F6 operator refresh (#923)
- republish.ts takes repeatable refresh slugs with an angle, reusing deployedEntryPlacement, appendCycleIdeas and pageBodySha256 (content-weaver-contract.ts); appends into an already open entry (A,B,C).
- Add content-prep to entry_phases (C). A's draft: yes, no declared entry reaches prepare-briefs.
- Runbook row: optional recorded-network citations + topic-facts refresh (existing steps), then republish with refresh, then enter at content-prep; the angle alone adds no facts (B,C).

## Leaves (A,B,C)

1 photo-gate-scoped-run (#915 #916), 2 peer-capture-freshness (#924), 3 variety-pair-carry (#918), 4 photo-anatomy-tiles (#917), 5 homepage-design-zero-close (#919), 6 republish-refresh-ideas (#923).
Order: 2 first (B: prep edits recapture peers until 2 lands; C: soft sequence). 3 and 4 share prep and records files: blocked-by 2 only, no dependency between 3 and 4.

## Points where slots differ

F1.1 (C merge), F1.2 (A leave, C delete), F2 (each slot a different option), F3 key width and homepage_photos, F4 tiles vs text, F5 lock guard now (C), F6 entry phase (B silent).
