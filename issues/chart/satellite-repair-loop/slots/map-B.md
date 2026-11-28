# Map B: satellite-repair-loop

Tiers: **read** = read on main this session at the cited line. **inferred** = follows from read code, not run. **open** = not established.
Paths are relative to `.claude/` unless they start with `issues/`. No test was run. No file was written except this one.

## 0. #914

Confirmed fixed. `skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:789` builds `idPrefix = rendered-review-<networkId>`, and `git log c0a508e2..HEAD` lists 2c8ca105bf (read). Side effect that matters below: that commit edited a file inside the measurement hash (P1).

## 1. Per report

### F1. #915 + #916 (one cause): still true
- `skills/dev-render-satellite/scripts/photo-gate.ts:411` scopes `targets` to `--sites`. `:523-525` writes `requestMessage(plans)` over `<networkRoot>/photo-request.md` on every run, with or without `--reply` (read).
- `photo-request.md` has no reader. `grep -rn photo-request .claude` returns only photo-gate.ts, its phase text (`subroutines/phases/photo-gate.md:39,67`), `kit/quickref.md:18` and three test asserts (`test/photo-gate.test.ts:327,407,1710`). The same text goes to stdout at `:526` (read).
- `:533-619` runs prepare for every plan before the `reply === undefined` return at `:621`, so a one-shot `--reply done` run also writes `06-images/preview/` and `06-images/favicon.png` (read).
- Why only the scoped sites carry them: on a package-era network the first gate runs before `network-homepage-design`, so no site has a package and `:575` skips prepare. After a rewind the package exists and `:537-571` runs (read `:537,575`, test `photo-gate.test.ts:1687-1708`, inferred for the consumer).
- Root cause: a network-scoped file is derived from a run-scoped list, and the gate's prepare half is not tied to the ask.
- Smallest change: delete the file write and the `requestPath` result field. Stdout stays the one home of the message. Preview and favicon are fork K1.

### F2. #924: still true
- `prepare-rendered-review.ts:322` makes a peer capture stale when `measurement_hash` differs. `:644-648` recaptures it. `:658` emits units for `planned` only (read).
- `skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:934-941` halts `PEER_REVIEW_STALE` when the peer review is not fresh. `skills/_shared/libraries/satellite-review-records.ts:1048-1060` makes freshness require `capture_manifest_hash` equality (read).
- `requirementsFingerprint` (`prepare-rendered-review.ts:279-292`) hashes the new manifests, so a rerun resumes with 0 units (read).
- Root cause: a peer's verdict is bound to capture bytes. Capture bytes change for reasons unrelated to the peer's build (measurement code). The build and dist legs already bind the verdict to what was reviewed.
- Smallest change: peer freshness in verify compares build record and dist only. Affected sites keep the capture leg. Prep is not touched.
- Why #404's line of proofs missed it: `test/run-fixtures.ts:6452-6530` (package-chrome-measure criterion 5) proves that peers are recaptured after a measurement-source change and stops. It never runs verify on the result. `run-fixtures.ts:6164-6168` pins the opposite behavior: a peer manifest byte change alone must halt (read).

### F3. #918: still true
- `prepare-rendered-review.ts:348` sets the variety unit `carry_path: null`. `:679` re-emits the unit on every new request (read).
- `verify-rendered-review.ts:1086-1090` turns any `same_design: true` pair into a design request. `skills/_shared/libraries/homepage-design.ts:16` caps repairs at 1 per site (read).
- Variety findings bind to `capture_manifest_hashes` (`satellite-review-records.ts:1147`, verify `:1060-1066`). Affected sites are recaptured on every new request, so that key never survives a round (read).
- Root cause: same as F2 from the other side. The pair verdict has no key that survives a recapture, so unchanged designs are re-judged by a probabilistic judge.
- Smallest change: a pair verdict carries when both sites' `site_package_hash` are unchanged. Prep writes the carry, the single writer `writeVarietyFindings` (`satellite-review-records.ts:1416`) merges it, the judge sees only the pairs to judge. Mirror of the photo carry at `satellite-review-records.ts:562-596`, `629-648`.

### F4. #917: still true
- The review text names the dist asset and says "judge from the image bytes" (`skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:97`). No step gives a closer view. Page captures are 360 to 1440 wide (`:58`) (read).
- The carry key is asset, page, placement, target, page source, rule text and rule version (`satellite-review-records.ts:501-518`). A pass in r1 carries through r4 (`:586-593`) (read).
- Why #869's proof missed it: its done-criterion 4 says "Unproven and stated: the catch rate on real malformed photos, since fixtures stay synthetic" (`issues/closed/photo-rule-judges-anatomy/photo-rule-judges-anatomy/brief.md:16`). The proof checked that the clause exists in three files, never that a judge can see a digit count (read).
- Root cause and fix: fork K4.

### F5. #919: partly refuted on main
- A closed state for a no-work entry exists. `workflow/scripts/advance-phase.ts:508-517,724,735` skips the admitted-record rule when the manifest has `units: []` (read).
- `skills/design-satellite-homepage/scripts/design-prep.ts:944-963` rewrites the manifest to the owed set on a new phase entry, which is `units: []` when nothing is owed (read). Every entry path stamps a fresh `phase_entered_at` (`hooks/infrastructure/hook-state-checkpoint.ts:1194,1258,1556,1783`, comments read).
- So by main's code the gated close should pass. The reported manifest still held a pending row at generation 3. Cause is **open**: prep saw the old entry time, or the file was restored from git by the same hand that restored `photo-request.md` in #915. design-prep.ts is unchanged since the reported release (`git log c0a508e2..HEAD` shows no commit on it).
- `skills/design-satellite-homepage/SKILL.md:54` (step 7) tells the orchestrator to skip the gate with `enter-blueprint --at network-build` on zero handoffs. That text is redundant with `units: []` and is the documented bypass.
- Missing proof: `design-prep.test.ts:2103` covers a zero-unit prep inside one entry (frozen manifest). No test covers a new entry with zero owed units and a pending row left from the prior entry (read test names, inferred gap).
- Smallest change: step 7 becomes one command, `advance-phase --manifest`, and a fixture proves the new-entry zero-owed close. If the fixture fails, the fix lands in prep at `:944-963`.

### F6. #923: still true
- `skills/admin-satellite-republish/scripts/republish.ts:99` writes `ideas: []`. The only refresh producer is `skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:363`. `appendCycleIdeas` is exported at `workspaces/seo/satellite-network/lib/update-cycle.ts:216` and has one caller, `dilutor-opener.ts:985` (read).
- `skills/write-satellite-content/scripts/prepare-briefs.ts:449` already rejects a refresh idea whose `source_body_sha256` is stale, so the consumer side is complete (read).
- `workspaces/seo/satellite-network/runbook.md:69-76` has no row for a page that lacks facts (read).
- Smallest change: `republish.ts` accepts refresh ideas for named slugs and appends them to the entry it opens or finds open. One runbook row.

### Grouping test
- G1 holds for F2, F3, F4: a verdict key must equal the inputs the judge depended on. F2 and F3 key on capture bytes (too wide, expires without cause). F4 keys without the view (too narrow, never expires). Three leaves, because each has its own file set and its own check.
- F1 fits the brief's candidate only loosely: it is a derived file with no reader. Deleting it is the fix, no merge logic.
- F5 does not fit "no closed state". The state exists. The skill text bypasses it.

## 2. Forks

### K1. Preview and favicon on a scoped reply run (F1)
- O1: leave them. They are the documented output for package sites (`photo-gate.md:64`). Breaks later: every repair keeps producing untracked derived files in a tracked folder.
- O2 (pick): run prepare only when `reply` is undefined. A reply run consumes placements and writes `photos.json`. Why: the preview exists for the placement lane (`photo-gate.md:51`), which runs between the ask and the reply. Breaks later: a walk that sends a reply with no ask gets no preview, and tests that call a reply on a fresh fixture and assert preview or tokens change (`photo-gate.test.ts:669,1434,1776`).
- O3: drop package-site prepare from the gate. Breaks: the photo binding-repair route (`photo-gate.ts:712-719`) loses its preview.

### K2. Peer freshness (F2)
- O1 (pick): verify treats a peer as fresh on build record and dist. Zero paid work, no redeploy. Breaks later: a new measured check never reaches live peers until they join a cycle. That matches a network with no open cycle today. The status twin `reviewFreshnessSync` (`satellite-review-records.ts:1073`) must use the same rule or STATUS shows peers stale.
- O2: prep emits `review_only` units for recaptured peers. Breaks: every framework update that edits one of three files (P1) pays a model review of every peer on every live network.
- O3: drop the `measurement_hash` leg at `prepare-rendered-review.ts:322`. Breaks: the variety judge compares new-measure captures against old-measure peer captures.
- Check before O1: `buildFreshness` (`_shared/libraries/build-record.ts`) lists the site package as a build input, so a package edit without rebuild still halts `BUILD_INPUTS_STALE` at `prepare-rendered-review.ts:566`. Not read (open).

### K3. Variety carry key (F3)
- O1 (pick): both sites' `site_package_hash`, written into the findings by the writer, compared by prep with the live package hash. Pooled sites without a package are always judged. `homepage_photos` is never carried because it depends on photos. Breaks later: a renderer change that alters layout with the same package carries a stale verdict. Add the resolved renderer version to the key if that matters.
- O2: also key on dist. Breaks: any photo swap re-judges the pair, which is the report.
- O3: judge-facing text only ("keep the prior verdict when the design is unchanged"). Breaks: the judge cannot know what changed, and the flip stays possible.

### K4. Photo anatomy (F4): rule text, captured inputs or carry key
- What let four hands pass: (a) the only image input is the whole asset, where a hand is a small part of the frame. (b) the carry key holds no trace of how the photo was viewed, so one miss is permanent. (c) no fixture ever held a malformed photo.
- Not the rule text. `PHOTO_RELEVANCE_RULE_TEXT` (`satellite-review-records.ts:39-40`) already fails these photos, and it is copied verbatim into two docs with a drift check (`check-photo-relevance-rule.ts:14-23`).
- O1 (pick): captured inputs plus carry key. Prep writes enlarged tiles of each photo in `judge` with `sharp` (already a dependency, `package.json:269`). The carry file names them. `photoKeyInputs` gains the tile-set identity, so every pass judged without tiles expires once. One sentence in the Photos paragraph points the judge at the tiles. Breaks later: image tokens per judged photo rise by the tile count. Cost under signpost 4a: every photo on every network is re-judged once on its next review round.
- O2: text only. The judge crops hands itself with Bash. Fewest lines. Breaks: no deterministic proof that a closer view was taken, which is how #869 failed.
- O3: bump the rule version only. Breaks: same judge, same view, same miss.
- Open: whether tiles raise the catch rate, and at what grid. See X2.

### K5. Where the refresh command lives (F6)
- O1 (pick): an option on `republish.ts`, repeatable `slug` plus operator angle. It reuses the placement check and `appendCycleIdeas`, and works on an already open entry. Breaks later: the script's header calls republish "idea-less", so that comment and SKILL.md step 3 change.
- O2: a new sibling skill. More files for the same ledger write.
- O3: steer cadence to named pages. Cadence chooses pages by design.
- Scope limit: this leaf adds the producer and the runbook row. New researched facts for a thin page belong to #922 and #925 in `satellite-sourced-names`.

### K6. Close command for a zero-handoff design entry (F5)
- O1 (pick): always `advance-phase --manifest`. Delete the `enter-blueprint` branch from step 7. Breaks: nothing if the fixture passes. The criterion-4 refusal text that names `enter-blueprint` for gone handoff records (`design-prep.test.ts:2360`) is a different path and stays.
- O2: a blueprint route that skips homepage design after a photo repair. New routing for a case the gate already accepts.

## 3. Proof per outcome

| Leaf | Cheapest proof at the boundary | Model-facing or recorded text changed | Charting observation |
|---|---|---|---|
| L1 | `photo-gate.test.ts`: full run, then a `site_ids: [site-1]` reply run. Assert the network root and every other site are byte-identical and no preview is written. | `photo-gate.md:39,41,67`, `quickref.md:18`. No recording pins it (only the review rubric is pinned, `workflow/scripts/lib/rendered-review-case.ts:45-46`). | none |
| L2 | Extend `run-fixtures.ts:6452` to run verify after the mutation and expect an envelope. Flip `run-fixtures.ts:6164` to a build or dist drift. | `rendered-review-verify.md` step 3. | Read `buildFreshness` inputs (K2 check). |
| L3 | run-fixtures: two preps with only a photo changed between them. Assert the carry holds every pair, and a planted `same_design: true` from the judge on a carried pair does not reach `design-review-request.json`. Second case: package change re-judges. | `rendered-satellite-variety.md`, `rendered-review-prep.md` step 3. Not the rubric. | Whether fixture `variety-findings.json` files under `hooks/tests/fixtures/unit-outcome/rendered-review/` must be regenerated for a new schema field. |
| L4 | Unit: a verdict whose key lacks the tile identity is not carried, and verify refuses it (existing key tests, per #869 criterion 2). Prep writes tiles for `judge` entries only. | `rendered-satellite-review.md` is the pinned rubric. Cases `photo-carry`, `nav-wrap`, `distinct-15` re-record, one after another (#869 criterion 3), paid, signpost 7a. | X2 |
| L5 | `design-prep.test.ts` close fixture: prior entry leaves a pending row, new entry owes nothing, prep, then `close(fx)` exits 0. | `SKILL.md:54`. | X1 |
| L6 | republish test: named slug gives a pending refresh idea whose hash equals the page body hash. Existing prepare-briefs fixture turns it into a rewrite unit. | `admin-satellite-republish/SKILL.md`, `runbook.md` Rework table. | none |

- X1: write the L5 fixture at charting. It decides whether F5 is a text-only leaf or also a prep fix.
- X2: one paid probe. The reviewer model judges one malformed-hand image whole, then tiled at 2x2 and 3x3. The image must be framework-made (signpost 8a). Without it the catch rate stays unproven, and the leaf must say so as #869 did.

## 4. Leaf split

- L1 photo-gate-scoped-run: #915, #916. Files: photo-gate.ts, photo-gate.md, quickref.md, photo-gate.test.ts.
- L2 peer-review-binds-build: #924. Files: verify-rendered-review.ts, satellite-review-records.ts, rendered-review-verify.md, run-fixtures.ts.
- L3 variety-pair-carry: #918. Files: prepare-rendered-review.ts, satellite-review-records.ts, variety-findings schema, rendered-satellite-variety.md, rendered-review-prep.md.
- L4 photo-anatomy-view: #917. Files: prepare-rendered-review.ts, satellite-review-records.ts, rendered-satellite-review.md, three recordings.
- L5 homepage-design-zero-close: #919. Files: SKILL.md, design-prep.test.ts, design-prep.ts only if X1 fails.
- L6 republish-refresh-ideas: #923. Files: republish.ts, its SKILL.md, runbook.md.

Dependencies:
- L2 before L3 and L4. Both edit `prepare-rendered-review.ts`, which is inside the measurement hash (P1). Shipping them first triggers #924 on every scoped cycle.
- L3 and L4 share two files. Run them one after the other. No logical dependency.
- L1, L5, L6 are independent.

Overlap with other charts: `grep` of `issues/open/*` for these files returns nothing. `satellite-sourced-names` (#921, #922, #925) will likely touch `prepare-briefs.ts` and topic facts. L6 reads that file and does not edit it.

## 5. Pitfalls

- P1: `measurementIdentity` hashes the full text of `prepare-rendered-review.ts` (`skills/_shared/libraries/satellite-site-capture.ts:96-100`). Any edit to that 994-line file, including the #914 fix, recaptures every peer on every network. L2 makes that recapture harmless. Removed by: L2 first.
- P2: L4 and any later rubric edit re-record three cases. Removed by: keep the tile instruction to one sentence and put the rest in the carry file, which no recording pins.
- P3: L3 and L4 each expire carried verdicts once. Live networks pay one full re-judge on their next round. Not removable. State it in each leaf.
- P4: `photo-request.md` and old previews stay on disk in existing consumer networks after L1. Signpost 4a: not repaired, say so in the leaf.
- P5: L2 leaves `reviewFreshness` with two rules (affected, peer). Removed by: one function that takes the site's role from the caller's existing `affected` set, used by verify and the status twin.
- P6: L5's cause is open. A text-only fix that ships without X1 can leave the same refusal in place.
- P7: L6 gives a rewrite with the same thin facts unless the sourced-names chart lands. The runbook row must say the angle does not add facts.

## Inputs
- Read: INTAKE.md, forks/signposts.md, photo-gate.ts (header, 200-290, 400-722), photo-gate.md, prepare-rendered-review.ts (240-352, 472-801), verify-rendered-review.ts (880-1109), satellite-review-records.ts (28-53, 476-655, 1010-1160, 1395-1436), advance-phase.ts (496-517, 700-774), design-prep.ts (905-1050), design SKILL.md Phase lane, republish.ts, update-cycle.ts (1-30, 210-222), prepare-briefs.ts (405-470), rewind-phase.ts, run-fixtures.ts (6150-6172, 6445-6530), #869 brief done-criteria.
- Skipped: site-dist.ts and favicon-assign.ts bodies, enter-blueprint.ts, write-satellite-publish-cadence beyond one grep, rendered-satellite-variety.md body, rendered-review-prep.md and rendered-review-verify.md bodies, `buildFreshness`, the consumer checkouts.
