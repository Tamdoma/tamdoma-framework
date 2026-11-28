---
leaf: specs-hold-no-copies
---
# Implementation report

## Grant coverage

readiness.yaml `grants[0]` (standing, 2026-11-23): client-voice-spine recaptures
through `akrogon run-check`, `claude -p` sessions launched by the capture-*.ts
scripts, fixture businesses only.

Budget: ceiling 55 sessions total (46 planned + 9 spare); 62 minutes per case
launch. A count past the ceiling or a case past 62 minutes is stop-and-report.

Session recount against existing meta.json: happy 3, spec-sections 3,
unique-pages 3, no-voc 1, no-voc-approved 1, stop 1, neutral 1, refine+repair 3,
review/website 2, verify/website 1, rewrite 5, ecommerce
3+1+1+3+3+3=14, local 7, sab 2. Total 46.

## Count lines

Reconstructed honestly after the fact from the check logs in this folder: the
first launches' completion lines and the launch-5 count line were not written
in order during the cascade; this is the corrected record. Failures of the
refine+repair capture (driver seeding, annotation overlap, dirty worktree)
consumed sessions too — they count against the spare budget.

- [launch 1] grants[0], case happy, sessions planned 3/3 — completed wall 399s cost ~$2.26, exit 0
- [launch 2] grants[0], case spec-sections, sessions planned 3/6 — completed wall 325s cost ~$1.95, exit 0
- [launch 3] grants[0], case unique-pages, sessions planned 3/9 — completed wall 458s cost ~$2.31, exit 0
- [launch 4] grants[0], case no-voc, sessions planned 1/10 — completed wall 42s cost ~$0.42, exit 0
- [launch 5] grants[0], case no-voc-approved, sessions planned 1/11 — completed wall 115s cost ~$0.75, exit 0
- [launch 6] grants[0], case stop, sessions planned 1/12 — completed wall 42s cost ~$0.46, exit 0
- [launch 7] grants[0], case neutral, sessions planned 1/13 — completed wall 151s cost ~$0.90, exit 0
- [launch 8a] grants[0], refine+repair: 2 sessions, coverage failed (5 unmatched sentences); cost not printed. `check-rec-specs-refine-repair-1795631948702-3800452.log`.
- [launch 8b] grants[0], refine+repair: 2 sessions, refine recorded in 279s at ~$1.20, repair refused before launch because the restored manifest named unseeded VoC. `check-rec-specs-refine-repair2-1795632712727-3962102.log`.
- [launch 8c] grants[0], refine+repair: 3 sessions, exit 0, 155s+32s at ~$1.34; replay rejected overlapping annotation and missing schema. `check-rec-specs-refine-repair3-1795632947524-1227581.log`.
- [launch 8d] grants[0], refine+repair: 0 sessions, dirty worktree refusal. `check-rec-specs-refine-repair4-1795633357169-1428876.log`.
- [launch 8e] grants[0], refine+repair: 3 sessions, exit 0, 153s+36s at ~$1.39; targeted replay 22 pass. `check-rec-specs-refine-repair5-1795633560328-1843940.log`.
- [launch 9] grants[0], review/website: 2 sessions (record before launch incorrectly counted 1), review 111s at ~$0.72, verify 97s at ~$0.68. Driver exit 0, replay exit 1. Review met the plant and invariant checks; recorded verify found two real source-coverage gaps. `check-rec-specs-review-website-1795640679735-706927.log`, `check-replay-specs-review-1795641502313-1132515.log`. No verify/website launch followed this red replay.
- Running total before restart: 25/55 (18 planned completed, 7 earlier repeat sessions).

## Restart: website coverage sources

The old happy fixture required testimonials and nearby towns but had no assigned
review or area-facts rows. Review verify exposed this in `review/website/verify-log.md`.
Use the existing carry scripts, not broader record reads. The actual allocator,
wireframe carrier and review carrier accepted the corrected inputs on scratch
specs, without adding geo-areas or reviews to `record_paths`.
`check-specs-fixture-inputs-1795641791379-1620962.log` (exit 0).

Refresh: `f68f938659` → `c9ba63d77c`, head `a94e349e9` → `fbfce565c5`.
Configured cheap check exit 0 on `fbfce565c5`:
`check-cheap-1795641747001-1518698.log`.

Restart from happy. Even if every later launch passes on its first try, happy
(3), refine/repair (3) and review (2) are eight extra sessions before the
28 still-planned sessions, projecting at least 61/55. This is a lower bound
before any unaffected-case and rerun-input review. Do not launch a case that
cannot fit the remaining session limit.

- [launch 10] grants[0] logged-in Claude, fixture-only, happy restart. Sessions planned 3, projected running total 28/55, case limit 62 minutes. Launch 2026-11-25T21:23:33Z.
- [launch 10 complete] 3 sessions, 378s, $2.70, exit 0. Verify PASS and replay 16/16. Head 2d336c07b9. Logs: check-rec-specs-happy-restart-1795642196769-1647964.log, check-replay-specs-happy-restart-1795642209310-2007132.log.
- Reuse spec-sections (separate wireframes and reviews overlay, no area-using section), unique-pages (whole alternate fixture), no-voc and stop (stop before allocation). Recapture no-voc-approved and neutral because their successful prep carries the changed shared wireframes and record rows.

- [launch 11] grants[0] logged-in Claude, fixture-only, no-voc-approved restart. Sessions planned 1, projected running total 29/55, 62-minute case limit. Launch 2026-11-25T21:30:31Z.
- [launch 11 complete] 1 session, 134s, $0.85, exit 0, replay 5/5. Logs: check-rec-specs-no-voc-approved-restart-1795642777046-2033290.log, check-replay-specs-no-voc-approved-restart-1795643137594-3511718.log.

- [launch 12] grants[0] logged-in Claude, fixture-only, neutral restart. Sessions planned 1, projected running total 30/55, 62-minute case limit. Launch 2026-11-25T21:45:46Z.
- [launch 12 complete] 1 session, 127s, $0.83, exit 0, replay 6/6. Logs: check-rec-specs-neutral-restart-1795643275282-225213.log, check-replay-specs-neutral-restart-1795643279631-397078.log.

- [launch 13] grants[0] logged-in Claude, fixture-only, refine+repair restart. Real coverage matcher and target checks passed (check-specs-refine-inputs-1795643352739-447925.log). Sessions planned 3, projected running total 33/55, 62-minute case limit. Launch 2026-11-25T21:49:22Z.
- [launch 13 complete] 3 sessions, 128s + 33s, $1.30, exit 0, replay 22/22. Logs: check-rec-specs-refine-repair-restart-1795643526180-468151.log, check-replay-specs-refine-repair-restart-1795643530093-897242.log.

- [launch 14] grants[0] logged-in Claude, fixture-only, review/website restart. Review-plant anchor replay passes (check-specs-review-plants-restart-1795644002545-967628.log). Sessions planned 2, projected running total 35/55, 62-minute case limit. Launch 2026-11-25T22:00:14Z.
- [launch 14 complete] 2 sessions, 88s + 78s, $1.27, exit 0, review replay 12/12. Logs: check-rec-specs-review-website-restart-1795644182434-1670427.log, check-replay-specs-review-restart-1795644187217-1763387.log.

- [launch 15] grants[0] logged-in Claude, fixture-only, verify/website. Sessions planned 1, projected running total 36/55, 62-minute case limit. Launch 2026-11-25T22:03:20Z.
- [launch 15 complete] 1 session, 77s, $0.67, exit 0, replay 7/7. Logs: check-rec-specs-verify-website-1795644279795-1766773.log, check-replay-specs-verify-website-1795644738476-1802747.log.

- [launch 16] grants[0] logged-in Claude, fixture-only, rewrite. Sessions planned 5, projected running total 41/55, 62-minute case limit. Launch 2026-11-25T22:13:45Z.
- [launch 16 complete] 5 sessions, 567s, $3.26, exit 0, rewrite replay 17/17 and stage-3 replay 1/1. Logs: check-rec-specs-rewrite-1795645393878-2961225.log, check-replay-specs-rewrite-fixed-1795645459648-3196264.log and check-replay-specs-rewrite-spine-1795645468743-3199719.log. Initial replay pinned a shell separator and required review to leave pages different from pristine writer bytes. The recorded review completely reverted the defect. Both proofs now use recorded bytes without changing a recording by hand.

- [launch 17] grants[0] logged-in Claude, fixture-only, ecommerce good. Sessions planned 3, projected running total 44/55, 62-minute case limit. Launch 2026-11-25T22:24:50Z.
- [launch 17 stopped] 0 sessions, $0, exit 1 before Claude. The handoff validator rejected the missing page_plan_path. Running total remains 41/55. Log: check-rec-specs-ecommerce-good-1795645492127-3211488.log.

- Refresh before ecommerce retry: base c9ba63d77ceab1edaef1d574643f307ce76a16bc → 2cfc1ab802f44e6729f8256ccabc5be1fd54708a, head 5676695bc3ad92a14c7fedcbce6ae5c0b8797092 → ac6373180ce51379f8664ce7ca83cd2f7107c66b. The upstream hook changes include batch scratch admission and cleanup.
- Free reproduction after launch 17: old handoff with page_plan_path removed fails validate-handoff; new handoff is VALID. map-unit-types maps the four routes, the wireframe reader joins each, and parseMetaMapping yields four H1 rows. Fixture-gate replay 3/3 (check-specs-ecommerce-inputs-1795646045172-3687384.log). Configured cheap passed in 27.3s on ac6373180ce5 (check-cheap-1795646749756-4078205.log).

- [launch 18] grants[0] logged-in Claude, fixture-only, ecommerce good retry. Sessions planned 3, projected running total 44/55, 62-minute case limit. Launch 2026-11-25T22:46:11Z.
- [launch 18 complete] 3 sessions, 338s, $1.74, exit 0, replay 7/7 and layout/pointers 4/4. No page H1 and review check exit 0. All applicable purchase facts present in good verdict. Logs: check-rec-specs-ecommerce-good2-1795647112072-768950.log, check-replay-specs-ecommerce-good-1795647118353-1336132.log, check-replay-specs-ecommerce-good-layout-1795647125232-1354450.log.

- [launch 19] grants[0] logged-in Claude, fixture-only, ecommerce missing-record. Sessions planned 1, projected running total 45/55, 62-minute case limit. Launch 2026-11-25T22:52:17Z.
- [launch 19 complete] 1 session, 118s, $0.77, exit 0, replay 4/4. Pantry Pack retained as failed with PRODUCT_RECORD_MISSING; no writer launched. Logs: check-rec-specs-ecommerce-missing-record-1795647258465-1382401.log, check-replay-specs-ecommerce-missing-record-1795647265252-1515255.log.

- [launch 20] grants[0] logged-in Claude, fixture-only, ecommerce missing-fact. Sessions planned 1, projected running total 46/55, 62-minute case limit. Launch 2026-11-25T22:54:35Z.
- [launch 20 complete] 1 session, 131s, $0.93, exit 0, replay 4/4. Prep logged PURCHASE_FACT_MISSING pantry-pack sale_quantity. Logs: check-rec-specs-ecommerce-missing-fact-1795647408323-1528099.log, check-replay-specs-ecommerce-missing-fact-1795647415657-1596168.log.

- [launch 21] grants[0] logged-in Claude, fixture-only, ecommerce omit-fact. Sessions planned 3, projected running total 49/55, 62-minute case limit. Launch 2026-11-25T22:57:06Z.
- [launch 21 complete] 3 sessions, 342s, $2.04, exit 0, replay 9/9. Review check exit 0; reviewer restored the missing 24-pouch sale unit and cited the record. Logs: check-rec-specs-ecommerce-omit-fact-1795647769878-1598119.log, check-replay-specs-ecommerce-omit-fact-1795647777085-1699750.log.

- [launch 22] grants[0] logged-in Claude, fixture-only, ecommerce contradict-fact. Sessions planned 3, projected running total 52/55, 62-minute case limit. Launch 2026-11-25T23:03:10Z.
- [launch 22 complete] 3 sessions, 359s, $2.00, exit 0, replay 7/7. Review check exit 0; reviewer corrected 12 to 24 pouches and cited the record. Logs: check-rec-specs-ecommerce-contradict-fact-1795648151427-1702532.log, check-replay-specs-ecommerce-contradict-fact-1795648469881-1984414.log.

- [launch 23] grants[0] logged-in Claude, fixture-only, ecommerce equivalent-fact. Sessions planned 3, projected running total 55/55, 62-minute case limit. Launch 2026-11-25T23:14:39Z.
- [launch 23 complete] 3 sessions, 317s, $1.84, exit 0, replay and fixture gate 10/10. Review check exit 0 and the equivalent sale quantity stayed in the copy. Logs: check-rec-specs-ecommerce-equivalent-fact-1795648798229-2623235.log, check-replay-specs-ecommerce-equivalent-fact-1795648804932-3319439.log.

## Budget stop

55/55 sessions consumed. The next case in D14 order, local, needs 7 sessions and SAB needs 2 more. No local or SAB paid launch was attempted. Both old captures retain the pre-change writer inputs and cannot satisfy brief criterion 5. Resuming the paid cascade requires a new ceiling of at least 64 total sessions (9 more if both cases pass on their first attempt). This is an implementation budget stop, not a red merge.

## Committed-head evidence

Head: 1c57c07022041e2123dbc6138a8e3c53ca6f5c1b
Merge base: 2cfc1ab802f44e6729f8256ccabc5be1fd54708a

- Brief criteria 1–3: spec-record-pointers, real batch-lane, and business-read-guard tests passed. Ecommerce good prep and all three written product specs point to the records. Repair requires source_paths and uses the manifest sources. Legacy family-membership keeps asserting the H1 in its historical recording; new carry and website recordings assert its absence.
- Brief criterion 4: check-writing-pages and page-data-build-entry tests passed. The happy and ecommerce good recordings omit the writer H1 and the build-entry fixture takes its H1 from the plan.
- Brief criterion 5: website, verify, review, rewrite and all six ecommerce captures have targeted green replays and are committed. The local and SAB recordings are still pre-cutover. Local stage-2 parity fails because the old recording has no new assigned-review seed. No recording was hand-patched.
- Offline proof on this head: check-specs-cutover-offline-1795649410896-3838935.log (71s): 662 pass, 1 fail across 16 files, with the stale local parity failure above. The IA spine ran in its own Bun process and passed 206/206. The previous combined process leaked a temporary project root into schema validation, so it is not the valid IA proof command.
- akrogon verify on this head: green; fresh checkout setup exit 0 (check-setup-1795649429564-271817.log), configured cheap check exit 0 (check-cheap-1795649449926-271817.log). This receipt does not cover the missing local/SAB recaptures. No merge checks ran.

Operator action: raise the implementation plan's total fixture-session ceiling from 55 to at least 64, then reopen implement at D14 local with the existing fixture-only grant and 62-minute case limit. Capture local (7), replay and commit, then capture SAB (2), replay and commit before final verification. Keep the current branch; no repeat of a green unaffected capture is needed.

## Resumed implementation

- Refresh: base 2cfc1ab802f44e6729f8256ccabc5be1fd54708a → be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0, head 1c57c07022041e2123dbc6138a8e3c53ca6f5c1b → 1a368ef1bd194f299d3050ddf7676db2ce521a97.
- The reopened implement prompt resumes the D14 ladder under the standing fixture-only grant. Cumulative ceiling 64 (55 used + 7 local + 2 SAB), 62 minutes per case (twice the 1,827,082 ms longest green local run in issues/timings.jsonl). Existing meta.json confirms the 7/2 session split. Only local is launched first.
- The main refresh changed service-area-grid guidance for plumbing/HVAC/electrical/roofing. None of the recorded fixtures exercise that branch; reuse their green recordings. Local S1 must build facts from scratch, so the seed skips the website prep-only facts/local.md fixture file and leaves the rest of the capture inputs unchanged.
- Prepaid proof on 739025165c: fresh-checkout verify green (check-cheap-1795650507080-691987.log), capture staging and spec-record-pointers 18/18 (check-specs-resume-cheap-proof-1795650508388-706016.log).

- [launch 24] readiness grants[0], logged-in Claude, fixture-only local. Sessions planned 7, projected total 62/64, 62-minute case limit. Launch 2026-11-25T23:48:38Z.
- [launch 24 incomplete] 1 session used, 731s wall, exit 1. Both S1 artifacts passed their real checks. After the run crossed UTC midnight, the driver recomputed the log filename with the new date and could not snapshot it. No completed local recording published. Driver reported consumer/trust cleanup. Log check-rec-specs-local-1795651250169-706408.log.
- Free proof on the driver: advance the simulated date during runSession; the old driver snapshots the wrong day (check-specs-local-midnight-repro-1795651294832-742732.log), the fixed driver uses the original handoff path (check-specs-local-midnight-fixed-1795651305010-743111.log). Revised cumulative budget 65 includes the one spent S1 session; still 62 minutes per case. No additional scope or account access.

- [launch 25] readiness grants[0], logged-in Claude, fixture-only local retry. Sessions planned 7, projected total 63/65, 62-minute case limit. Launch 2026-11-26T00:02:07Z.
- [launch 25 complete] 7 sessions, 1326s, $7.82, exit 0. S5 six complete, no writer H1s, S6 review check exit 0. Consumer and trust cleanup passed. First replay was red because the loader assumed a Bash heredoc; the real S4 Write at the declared path carries all six exact allocator lines. Corrected the replay parser without editing the recording. Replay 203/203. Logs: check-rec-specs-local-retry-1795652653652-744037.log, check-replay-specs-local-1795652677632-856360.log, check-replay-specs-local-fixed-1795652733327-861997.log.

- [launch 26] readiness grants[0], logged-in Claude, fixture-only SAB. Sessions planned 2, projected total 65/65, 62-minute case limit. Launch 2026-11-26T00:25:56Z.
- [launch 26 incomplete] 2 sessions, 591s wall, exit 1. SAB S1 passed both research checks; S2 validated its handoff and ran, but prep did not publish the manifest. The driver reported its case dir absent and zero trust entries, and kept failure evidence under the run scratch root. That root is no longer on disk, so session costs and the S2 transcript are unavailable. No SAB recording was published. Log: check-rec-specs-sab-1795653348197-872095.log.
- Free preflight reproduced a blocking fixture defect: the real carry script exits SIBLING_PARENT_MISSING for the SAB county specs because the legacy fixture stamped them as geo_area routes without parent.route (check-specs-sab-carry-repro-1795653531213-1153614.log). The transcript is unavailable to confirm S2's exact halt. Commit f0bfa2b588 adds the real SAB landing to the fixture inputs and rebuilds its wireframes; no framework gate or capture step was added or weakened. The rebuild and section traceability passed (check-specs-sab-wireframe-rebuild-1795653578687-1242556.log). Carry and unit mapping now pass for all four routes, and both counties carry their landing link and office_type: sab with no SEO keys (check-specs-sab-carry-fixed-1795653623220-1294876.log). Replay excludes only the new landing from the county-specific assertions.

## Committed-head evidence after the SAB attempt

Head: 51b01bfd1b61162437b9a97ffa4300bd55ea6e02
Merge base: be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0

- Offline: hooks:typecheck and 664 tests across 16 files passed in 115s. IA spine ran separately (206/206), as did client-voice spine (198/198). The remaining consumer files passed 260/260. Command and output: check-specs-sab-blocked-offline-1795653765938-1338253.log and its run capture pair. The SAB portion still replays the legacy recording. A green result does not prove SAB on the new prep inputs.
- akrogon verify: green on the committed head. Fresh-checkout setup passed (~2s, check-setup-1795653771562-1509664.log) and configured cheap check passed (~39s, check-cheap-1795653810637-1509664.log). No merge checks ran.
- Local is now recaptured, replayed and committed. Brief criterion 5 remains incomplete only for fresh SAB. The 65/65 cumulative fixture-session cap under readiness.yaml grants[0] is exhausted. No new paid launch ran after SAB exited. This is an implementation budget stop, not a red merge.

Operator action: raise the plan's ceiling to at least 67 cumulative fixture sessions and reopen implement. Keep grants[0]'s account and fixture scope and the 62-minute limit. Run the SAB capture from S1 (the previous consumer was cleaned), replay and commit it, then rerun final verification. No repeat of a green unaffected capture is needed.

## SAB resumption

- Refresh: base be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0 to be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0, head 51b01bfd1b61162437b9a97ffa4300bd55ea6e02 to 51b01bfd1b61162437b9a97ffa4300bd55ea6e02.
- The branch did not change on refresh. Reuse the green offline, verify, and real carry preflight logs above on this same head. The SAB landing fix cleared the reproduced SIBLING_PARENT_MISSING refusal before this retry. Retain failed fixture evidence in the leaf artifact folder so run scratch cleanup cannot erase the S2 return.

- [launch 27] readiness grants[0], logged-in Claude, fixture-only SAB retry from S1. Sessions planned 2, projected total 67/67, 62-minute case limit (at least twice the longest green capture in the timing ledger). Head 51b01bfd1b61162437b9a97ffa4300bd55ea6e02. Evidence root: /home/ivan/Work/infra/tamdoma/framework/issues/open/one-home-copies/specs-hold-no-copies/implementation/sab-evidence.J5v3zQq7. Launch 2026-11-26T00:47:33Z.
- [launch 27 incomplete] 2 sessions, 694s wall, $3.42, exit 1, total 67/67. The saved S2 return and transcript show carry-wireframe-briefs succeeded on four specs. Step 5d halted ROUTE_UNKNOWN: the inherited website review is assigned to / and the SAB IA has no homepage. No manifest or new SAB recording. Failure evidence: sab-evidence.J5v3zQq7/failure-sab-2026-11-26T00-59-06-138Z/02-s2-prep/return.txt and transcript-child.jsonl, run log check-rec-specs-sab-retry-1795654747267-1858393.log. Consumer absent, zero trust entries.
- Free reproduction: use the real carry-page-reviews.ts on four SAB routes and the inherited website record (exit 1 ROUTE_UNKNOWN, check-specs-sab-reviews-red-1795654776522-2324625.log). At 6a4eaca711f8207db2f5a0dbd0e391be3e835e27 SAB never copies the homepage assignment or the locations tree. Free seed/carry preflight produces four reviews: [] rows, PLB still copies the original review, and the product gate stays strict (check-specs-sab-reviews-fixed-1795654829699-2343591.log).
- Prepaid proof on 6a4eaca711f8207db2f5a0dbd0e391be3e835e27: targeted replay/staging 203/203 (check-specs-sab-seed-offline-1795654856190-2347277.log), akrogon verify setup and cheap green (check-setup-1795654857976-2351698.log, check-cheap-1795654880259-2351698.log). The old SAB recording remains unverified for the new contract.

- [launch 28] readiness grants[0], logged-in Claude, fixture-only SAB after the proven seed repair. Sessions planned 2, projected total 69/69, 62-minute case limit. Head 6a4eaca711f8207db2f5a0dbd0e391be3e835e27. Evidence root: /home/ivan/Work/infra/tamdoma/framework/issues/open/one-home-copies/specs-hold-no-copies/implementation/sab-evidence.NSRJYYs6. Launch 2026-11-26T01:01:38Z.
- [launch 28 complete] 2 sessions, 711s, $4.14, exit 0, total 69/69. S1 research and local-facts checks passed. S2 returned DONE and published the manifest and batch assignments. The four saved specs hold record_paths and no copied SEO, business, office or purchase fields. Targeted replay 216/216, including exact SAB allocation replay, one county per county unit, both for the service and no entry assigned twice. Committed as 0adcd0f1a1be1830f873a97bb59cf3c40dd3acce without editing recorded output. Metadata has the source revision 6a4eaca711f8207db2f5a0dbd0e391be3e835e27 and command; see recording meta.json. Consumer and evidence root absent, zero trust entries. Logs: check-rec-specs-sab-seed-fixed-1795655610206-2380052.log and check-replay-specs-sab-1795655633038-2542724.log.
- Final refresh: base be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0 to be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0, head 0adcd0f1a1be1830f873a97bb59cf3c40dd3acce to 0adcd0f1a1be1830f873a97bb59cf3c40dd3acce.

## Final implementation proof

Head: 0adcd0f1a1be1830f873a97bb59cf3c40dd3acce
Merge base: be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0

- C1: spec-record-pointers and the current prep records show service and office specs list record paths, not copied facts or SEO. The privacy unit has no copied legal fields, and a direct comparison verifies its manifest carries its three declared business records after voice and VoC. See check-specs-record-revisions-and-legal-1795655860230-2601441.log.
- C2: in a scratch copy of the happy recording, the real unfinishedUnits evaluator kept all six units current after the declared business record changed. Editing the sports-injury spec, as a control, made only that unit pending. Same log as C1.
- C3: business-read-guard, client-voice spine, and batch-lane replay pass for declared and undeclared reads, the repair source join, and reconcile --add.
- C4: the current website and local writer pages have no Markdown H1. check-writing-pages and page-data-build-entry pass with the build's H1 taken from the SEO plan.
- C5: the D14 recordings are committed and replay green, including fresh SAB. No recorded output was hand-edited. The SAB seed change is case-specific; prior local, website, ecommerce, review, verify and rewrite captures are retained. The website-derived SAB seed now excludes both the locations tree and the review assigned to the absent homepage. The prep checks were not relaxed.
- Final offline command (check-specs-cutover-final-offline-1795655748656-2549182.log and its run capture): hooks:typecheck plus the plan's 16 replay and consumer files. Passed in 81s: 206 IA, 198 client-voice and 260 other tests, total 664/664. IA and client-voice ran in separate Bun processes.
- akrogon verify: green, fresh checkout setup (~1s, check-setup-1795655754680-2580503.log) and configured cheap (~21s, check-cheap-1795655775542-2580503.log). Merge checks remain for land.
- Limits: the national template remains legacy (D15). These runs verify fixture behavior, not writing quality for arbitrary live clients. Total paid fixture sessions: 69/69. No further paid run is needed for implementation handoff.
- Handoff citation gate required 859 exact-path trailers for changed tests and fixture files. Citation-only commit b32e09634f63740d1a9e2b8ce67379e8331e1753 adds them with case-specific evidence, leaves the verified tree unchanged, and akrogon verify reused receipt 85d3dc7b-97df-4738-a03c-3ce9f006fd17 for that tree.
- The separate frozen-test gate also required citations for new fixture paths and the corrected plan-time test. Final handoff head 1532c04dbf09962e7acf2e3677dbbf5d9a72cd93 adds 227 citations without changing the tree or invalidating the reused verify receipt.

## 2026-11-26 check.fix, slot A

- Review A started at `1532c04dbf09962e7acf2e3677dbbf5d9a72cd93`; B handed off at `a2ee3b2f7f1710f2782f7c6d539837a6df9d2ace`. Both used base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`. The repaired head is `5752659db2ad4671e2b7939bf542b3fc724418e0`, tree `c1449c4093c28e9b552f4acab947f0db7f283348`. The final fetch and rebase left the base and head unchanged.
- **F1:** Selected writer rewrites rebuild and persist ordered, deduplicated voice, VoC and record paths after handoff validation and fit. Repairs inherit the updated row. The voice-prefix halt and revision inputs are unchanged. Commit `1c9bc28086` reuses reconcile's source assembly and outcome transfer. The [red regression](check-check-fix-specs-rewrite-worker-before-1795656951574-2804479.log) received no service record. The [green CLI regression](check-check-fix-specs-rewrite-pick-1795657116920-2865987.log) verifies the emitted and persisted paths, identical sibling rows, and five current sibling outcomes. The [legacy-manifest replay](check-check-fix-legacy-rewrite-read-1795657525847-3178717.log) admits voice and the now-declared service record at PreToolUse and still refuses the existing, undeclared geo-areas record with exit 2. Its first invocation waited behind another leaf's land and timed out before a run started.
- **F2:** Buying-guide and comparison prep now list only existing product records for linked PRODUCT routes, in first-link order, using Step 4's mapped unit IDs. Commit `5752659db2` adds pointers, not facts. The test-only commit `6af8cd7114` points the child process at the staged fixture's spec root rather than the test preload's inherited root. Expectations did not change. The corrected test [failed before the product fix](check-check-fix-specs-shopping-red-1795657060211-2849436.log) and [passed after it](check-check-fix-specs-shopping-pick-1795657117817-2867066.log).
- **F3:** B's reconcile and repair read-gate proof remains green. The [final offline run](check-check-fix-specs-offline-1795657608305-3251344.log) passed hooks typecheck and 674 tests across 17 files: 206 IA, 198 client-voice, and 270 other tests. `akrogon verify` was green on the repaired head: [setup](check-setup-1795657610159-3279812.log), [cheap](check-cheap-1795657631232-3279812.log). Worker worktrees were removed after their commits were picked.
- No fixture recording changed or reran live. Paid usage remains 69/69. Merge checks stay with land.

## 2026-11-26 check.fix, slot A, round 2

- F4 was handed off at reviewed head `5752659db2ad4671e2b7939bf542b3fc724418e0`, base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`. Final head `bdb65af011d47f4997327fc95e6d3f9e4b00b7a8`, tree `ea83a886f090516caa1b847dfe0d5d71e6c1cde8`. Both refreshes left the base unchanged and the final rebase left the repaired head unchanged.
- The red-first regression in `3442730f50` uses the real rewrite/create CLIs and outcome evaluator: remove sports-injury's service record, complete a new Summit page, then restore the service record. Before the fix, the final create emitted Summit instead of sports-injury. After the fix, it emits only sports-injury. [Red: 9 pass, 1 fail](check-check-fix-rewrite-cycle-red-1795658001981-3319587.log). [Green: 18 pass, 0 fail](check-check-fix-rewrite-cycle-pick-1795658128637-3326047.log), `bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/batch-lane-reconcile.test.ts`.
- `bdb65af011` reuses reconcile's next-generation rule only when a changed writer rewrite publishes a successor manifest. Restoring an earlier source list no longer reuses an earlier outcome request. The unchanged-source path does not write a manifest. Request hashing, revision inputs, read authority and transfer rules are unchanged. Worker commit `ea2a653fd0` was picked and its worktree removed.
- On the final head, the [offline run](check-check-fix-rewrite-cycle-offline-1795658210404-3327525.log) passed hooks typecheck and all 675 tests across 17 files (~81s). IA and client-voice replay ran in separate Bun processes. `akrogon verify` was green: [setup](check-setup-1795658212193-3352984.log), [cheap](check-cheap-1795658232319-3352984.log). Reused the earlier record-byte revision proof because its input selection and revision logic did not change. Recorded fixtures with aligned source lists take the unchanged path, so the fix changes no model-facing input for those fixtures. No paid recaptures, no merge checks.

## 2026-11-26 check.fix, slot A, round 3

- Land run `e668e7d4-72d6-4411-a2f6-39198e8bb4b2` rejected head `bdb65af011d47f4997327fc95e6d3f9e4b00b7a8` against base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`. Its configured verify run reached `hooks:selftest`, where 17 leaf-caused tests failed. Both F8 failures reported `repair-emit-failed`. [Rejected verify output](check-verify-1795658720482-3376907.log). B's F5–F7 corrections were already committed at handoff head `e9677b2c93cc79ef29eeaa97fc3b0189fd1f3dd0`, on the same base.
- Narrowed the rejected check to `bun test --timeout=30000 --isolate ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` through `akrogon run-check`. On the unchanged handoff base/head, both existing replay cases reproduced the failure (0 pass, 1 skip, 2 fail). [Red reproducer](check-check-fix-historical-gate-red-1795659604108-3905541.log). A's F8 worker commit `4b0de9901a` was picked as `96f0d0664a`; the worktree was removed. It adds `source_paths: []` only when writing the exact historical source-free manifest to scratch, keyed to its revision, path, and content hash. The receipt, transcript, raw repairs bytes and live validation stay unchanged.
- The final branch refresh moved the base to `93b904c2563bca70c9dcffd8cf8a7ae078cbb265` and rebased the F8 head to `12d1295c04d9dfd9972ffc35f1ffad5eb87e249a` without conflicts. Upstream added a source-free DONE sidecar test. It failed at `batch-missing-read` for `sidecar1` in the [first eight-file rerun](check-check-fix-historical-gate-affected-1795659794966-99645.log). The final test-only commit `b991cd4870f2139eea0d68577f6c561fe0d4593a` (tree `92e0b43c1619923676a7e0b63e93e8109e8fd096`) supplies the empty list and leaves its assertions intact. A second refresh was unchanged.
- [Final narrow rerun](check-check-fix-historical-gate-final-1795659902739-112598.log), same command on the final head and new base: 2 pass, 0 fail. The epilogue hash pin still skips only because the historical Git object is absent. Gitless replay passes and still rejects epilogue drift. [Scratch controls](check-check-fix-historical-gate-controls-1795659691698-71605.log) show that another capture revision missing the declaration and a manifest declaring an absent record both still fail. Final eight affected suites: [229 pass, 1 existing skip, 0 fail](check-check-fix-historical-gate-affected-1795659876752-112628.log). `akrogon verify` is green on the final head: [setup](check-setup-1795659878604-132638.log), [cheap](check-cheap-1795659900367-132638.log).
- [Offline criteria proof](check-check-fix-historical-gate-offline-1795659773249-71892.log) on the rebased F8 head: hooks typecheck and 675 tests across 17 files (~82s). The final commit touches only a different suite, included in the final eight-file run. Both archived gate receipt files and client-voice recordings match the rejected head byte for byte. No new paid recaptures or merge checks ran in this pass.
