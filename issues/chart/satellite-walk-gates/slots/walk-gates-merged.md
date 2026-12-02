# walk-gates, merged notes (A from walk-gates-A.md, B from walk-gates-B.md, C from walk-gates-C.md)

## Q1 (#1000) leftover same_design pairs

Options:
- 1a (A,B,C) Delete the `design-blocked` path: no envelope `repairs` entry for a pair no member can repair or a pair outside scope, and no `00-network/homepage-design-blocked.json`. Deletes in verify-rendered-review.ts `BlockedVarietyRow`, `BLOCKED_VARIETY_ROWS_SCHEMA`, the `blocked` map and `blockSite` branches, `mergeBlockedVarietyRows`, the `design-blocked` envelope loop, the blocked file write and the halt line; in design-prep.ts the blocked-row imports, `writeBlockedRows`, `blockedRows`, `savedBlockedRows` and its `gate_reasons` use; doc lines in rendered-review-verify.md steps 5-6 and runbook.md:75; tests pinning the path (B,C). The hold is `repairs.length > 0` at advance-phase.ts:880-881 and resolve-gate.ts:87-88 (A,B,C). Approval then works with leftover pairs: `p2_coverage` is built from all judged rows and resolve-gate reads neither blocked file nor findings (B,C).
- Where the operator sees them: STATUS reads `08-review/variety-findings.json` directly and lists every `same_design: true` pair with sites, kind or state and the four reasons (B,C). A new envelope field copying the pairs (A) is dropped: it duplicates a file verify already checked fresh in the same run, and a copy can drift (B,C). B: render through existing `risks[]` and `sites[].warnings[]` in gather-network-state.ts with no state-model version bump; absent or unparsable file goes to `partials` like `gatherSiteReview`.
- Bound on automatic rounds: today unspent sites can still take pair requests in rounds 2 and 3 (#1000 round 3, sites 2 and 6). C: write pair-driven requests only while no in-scope site has spent its allowance, which also removes most of the fold/pick casework (verify-rendered-review.ts:788-848); lean yes, no new state. B asks the same question (one round per walk vs per-site). A: yes.
- Spent site with a real per-site `design` finding (review result `fail`): B: collect `DESIGN_REPAIR_REQUIRED` beside the other collected classes so verify halts naming the site and the `operator_named_sites` route. C: let it reach the gate, where approval refuses `SATELLITE_APPROVAL_REVIEW_FAILING` naming the site.
- Rejected (A,B,C): operator waive record per pair (second accept record, keeps the hold); raising the allowance or a round counter (lengthens the loop, adds state); planning distinct chrome patterns per site (additive, separate leaf, does not remove the hold). B also rejects allowance 0 and dropping pairs without showing them. C rejects dropping the variety review.

Evidence: resolve-gate.ts:83-154; advance-phase.ts:446,880-881; verify-rendered-review.ts:666-876, :1055-1066, :1238-1297, :1299-1334, :1402-1420; homepage-design.ts:16-28; design-prep.ts:532-557, :798-802, :832, :845-847; gather-network-state.ts:146-193, :243-278; rendered-review-verify.md steps 5-6 (all better-than-training, read 2026-12-02). Report #1000 (operator intake, not reproduced).

Pitfalls:
- Look-alike sites approved unread: STATUS lists them; done-criterion shows them in the rendered STATUS (A,B,C).
- Redesign reasons lose the blocked-row source: `operator_reasons` is already mandatory (design-prep.ts:550-554), so nothing replaces it (B); C offers reading reasons from variety-findings.
- Leftover blocked file on in-flight consumer networks: inert once no reader exists (B).
- STATUS rendered outside verify could show a stale findings file (B,C): only verify's render is the gate's; the section names its review session.
- Operator redesign resets `repairs_used` to 0 (design-prep.ts:832), reopening an automatic round per redesign (C Q-b, B Q1); the one-round rule above closes it.
- Manifest `acceptance` has no gate reader (B,C); out of scope here, candidate for satellite-truth (C).

Differences: STATUS-from-file (B,C) vs envelope copy (A, withdrawn). Spent-site design finding: verify halt (B) vs approval refusal (C).

## Q2 (#975) unanswered photo gate

Shared facts (A,B,C): every answered reply (`done`, `skip`, `keep`) writes `06-images/photos.json` for each affected site (photo-gate.ts:659-674); `awaiting_reply` writes none and exits 0 (:584-586, :759-763); the phase auto-advances (posttool-core.ts:459-470); `loadPhotosFile` must stay lenient because read-only peers, deployed snapshots and review records legally lack the file (photos-file.ts:53-54; satellite-review-records.ts:492,566,637,1658; verify-rendered-review.ts:652). `network-homepage-design` and `network-build` are entry phases (satellite-network-v2.md:11), so a stop at the gate phase alone does not cover a walk entered past it (B,C).

Options:
- 2a (C) One stop at the consumers: design-prep and the build refuse an affected site with no `photos.json`, halting with the route to answer the gate. No hook, blueprint or CLI change. After an `awaiting_reply` dispatch the walk advances one phase, halts in design-prep before any paid unit, and the operator re-enters at `network-photo-gate`.
  - Placement (B): design-prep must check before `emitPlanOnly` (design-prep.ts:506), else a paid network-plan run still happens; the build check belongs in render-sites.ts's before-write pre-pass for targets at or above `PHOTO_MIN_VERSION` 1.2.0, because frozen bundles carry their own compiled `loadPhotosFile` (renderers/1.19.0/render.js:22753-22756), so a check in site-dist.ts `loadPhotos` would miss pooled builds.
- 2b (B) 2a plus a blocking route-scoped verification gate for dev-render-satellite `photo-gate` (new `verification-gates.json`, about 30-line script) requiring each affected site's `photos.json` written in the current phase visit (mtime at or after `phase_entered_at`). A blocked completion keeps the phase, so a later dispatch carrying `--reply` is not stale and no re-entry is needed. A proposed this gate alone (A), which B and C show misses entry past the gate.
- Rejected (A,B,C): `checkpoint: true` (adds a second operator stop on every walk; B shows approve or SKIP advances with no `photos.json`); halting inside `loadPhotosFile` (refuses legal peers and misses frozen bundles); CLI `awaiting_reply` as a `HALT:` line (depends on the forked agent relaying it; skill-completion.ts reads the worker's text, not the inner exit).

Evidence: as above plus skill-completion.ts:433-532 (GATE_FAILED and GATE_UNRUN block progression), design-satellite-homepage/verification-gates.json and write-satellite-content/verification-gates.json (route-scoped gate pattern), render-sites.ts:461-469, :606-647, learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md (better-than-training, 2026-12-02).

Pitfalls:
- Old `photos.json` from an earlier round on re-entry: presence passes 2a and means `keep` (C, accepted, not photo-less); 2b's gate adds the mtime check (B).
- Tests run `renderSites` or design-prep on fixtures with no or stub `photos.json` (`design-prep.test.ts:154` writes `"{}"`): seed a valid empty file (B).
- Lesson retirement: a test drives the lifecycle through an `awaiting_reply` dispatch rather than calling the gate function (A,B,C), and the leaf names learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md.
- design-prep halt vs `needs_photo_gate` deferral with zero handoffs (B Q2): open.
- Gate site set vs handoff `site_ids` (A,B): only matters under 2b.
- photo-gate.md step 3 text: under 2a it keeps "auto-advances" and names the halt and re-entry route (C); under 2b it says a later dispatch may carry the reply (B).

Differences: 2a (C) vs 2b (B). The cost of 2a is one operator re-entry after an early-ended dispatch; the cost of 2b is a second check of the same fact (a duplicate veto under signpost 2a) and a new gate file and script.

Open (C Q-e): photo-gate halts print `HALT <code>` without a colon (photo-gate.ts:768-770) while the hook matches `HALT:` (halt-signal.ts:13). Not this chart's outcome; recorded.
