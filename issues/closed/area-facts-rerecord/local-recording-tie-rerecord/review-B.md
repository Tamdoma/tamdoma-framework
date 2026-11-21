# Slot B review

2026-11-20, initial check.review. Base `31b108679c04f3e5c63d38e3ae99b5d59b5b7d20`. Reviewed head `a0bf7baa443f30984d0f3d3e02d604608aff59b8`.

Verdict `fix`.

## F1. S6 was recorded under review instructions that the destination has replaced

Run 3 captured S6 from `9e68f093b`. Compare that revision with the reviewed head at `.claude/skills/write-review-copy/subroutines/lanes/website.md:17-20`. `e0ac81fba6` assigned whole-site cross-page repeat decisions to content-writing-verify. `34ece4cae1` requires an Edit tool call per page fix. The captured handoff has no `unit_ids`. The actual S6 run used one Bash/Python call with `p.write_text(t)` to update the pages (`06-s6-review/transcript-child.jsonl:60`, tool `toolu_011wCj1PGFVwJhCcj1pqZkRZ)). It removed or rewrote content because it repeated sibling pages, including contact's insurance and price passage and the pelvic floor and post-surgical Summit lines (`review/log.md:18,25,30`).

The destination would replay changes that its current website review lane assigns elsewhere, made through a tool that lane forbids for page edits. The replay's structure check still passes. This blocks criterion 2's proof under the standing-design recorded-output rule and the plan's explicit inclusion of website review instructions among the recorded inputs. The tie-rule result for the older run is recorded below.

## Operator actions

F1 requires a fresh covering grant. Owner is the operator. Approve a replacement capture on a committed head containing the current website review lane, from S1 with `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local --evidence-root <directory outside run-check TMPDIR>`, one invocation with at most seven sessions under the existing host Claude CLI identity and cleanup terms. Criterion 1 calls for one whole committed capture. I inspected the covering authorizations, capture logs and transcript. All three grants have been used and no grant covers another invocation. No paid command was attempted in review.

## Verification

- Criterion 1 passed for run 3. `meta.json` provides the executed command, source, date and seven costs ($8.4473249 total). The report names N3, `readiness.yaml grants[2]`. `check b-recording-provenance: 0 implementation/check-b-recording-provenance-1795186678716-1600788.log` confirms source ancestry from `9197799f2`, one recording commit `b21c0bf5c6` in the refreshed range, original capture commit `3bebe10cbd` parent equal to the recorded source, and identical original, rebased and head recording trees (`45e1c0edc119a26d1457e1ec5592f15da9b368d1`). The proof uses pre-rebase Git objects available locally.
- The corrected one-commit proof uses the original capture commit as the source-parent anchor and compares the original and rebased recording trees. It preserves the planned assertion after the rebase. The report's base-tree substitution went red (`check-c1-one-commit-break-1795186435703-1577135.log`), and B repeated the positive check on the reviewed head above. `check-c1-meta-final-1795186414606-1574529.log` and `check-c1-ancestry-final-1795186414841-1574617.log` are green. The metadata case failed on the old date (`check-c2-replays-pre-3-1795184411889-957505.log`), and the corrected command expectation still rejects `--from S5` (`check-c1-break-from-2-1795180792638-2689721.log`).
- Criterion 2's four planned replay files ran after all test and fixture changes, with 212 passing and zero failing (`check-c2-replays-head-1795186426762-1574735.log`). Configured cheap verify passed (`check-cheap-1795186460563-1577248.log`). Both ran at `f98a055a24`, whose tree matches the reviewed head. The destination verify runs at merge. The leaf changes none of its runner settings.
- Grant count matches the three `check-capture-local*.log` files and the leaf's three start/end pairs in `issues/timings.jsonl`. N1 reached four stages and stopped at S4, with cost unknown after loss of the failure evidence directory. N2 and N3 reached seven stages each. N2 cost $8.17 and its incomplete recording was dropped. N3 is the single committed capture. The three logs record case-directory and trust-entry cleanup. The N1 log retained the failure root initially, and the report records its removal with the temporary directory. Each invocation used a separate one-invocation grant.
- D7's documentation change is confined to the local fixture README S5/S6 rows. Those rows describe the recorded area choice and the two plants accurately. The current-lane drift is F1.
- The lesson retirement's Applied entry matches the prerequisite on main. Fresh and resumed step output goes to stage, and `publishRecording` installs the complete replacement (`capture-local.ts:603-605,609-624,630-635,679-727`). The success, failure and resume cases in `capture-local-staging.test.ts` cover the former wipe path. The kept driver-inputs run has 12 passing tests (`check-driver-inputs-3-1795184335136-895924.log`).

## Criterion 3. Row-by-row reading of the recorded run

Read the S4 `inputs.area_facts`, S5 page bodies and Handoff Notes, S6 before/after pages, plants, review log and S6 transcript. Each of the following was omitted from the S5 body and named under Open in both S5 and S6 after.

| Page | Row | Reason observed in the page and checked against its topic |
|---|---|---|
| Pelvic floor | `summit-02` | Summit's ridge and county borders give no information about receiving pelvic floor care. |
| Pelvic floor | `new-providence-02` | The origin of New Providence's name adds no information about the care or visit. |
| Post-surgical rehab | `summit-04` | Summit Lodge's current building and address have no connection to surgery recovery or the clinic visit. |
| Post-surgical rehab | `chatham-01` | The date of first European settlement has no connection to rehabilitation. |
| Sports injury | `summit-01` | Incorporation dates give athletes no information about recovery or getting care. |
| Sports injury | `new-providence-03` | Salt Brook's route gives no supported connection to treatment, the clinic or its patients. |
| Summit | `new-providence-01` | Murray Hill's municipal split gives no direction to the clinic or information about using it. |
| Summit | `chatham-03` | Chatham's area and proximity to its own station give no route from Chatham to the clinic. |
| Summit | `berkeley-heights-01` | The renaming tells a reader nothing about a clinic visit. |
| Summit | `madison-01` | The historic station record gives no route or service connection to the clinic. |
| Summit | `summit-03` | The Beacon Hill name origin is unrelated to visiting the clinic. |
| Summit | Quillmere Hollow, `/.spec/shared/business/locations/summit/geo-areas.md` | The note names the place and source path. The folder text identifies an invented fixture place and offers no usable service information. |

The six service omissions are at S5 `pelvic-floor.md:69`, `post-surgical-rehab.md:67`, and `sports-injury.md:69`; their S6 counterparts are at lines 64, 62 and 66. The Summit omissions are at line 50 in both. Homepage and contact have no assigned area rows. The clinic location in the service copy and the town list on Summit come from the business/location and market records, respectively. The Summit train station is a clinic-location detail. Neither substitutes for a research-row claim. The S6 review log's Open note leaves nearby-town links from owner records for a writer decision.

The sole use of an assigned row in the reviewed sequence was the S6 plant. It inserted `berkeley-heights-01` into Summit's `areas-served` section with 1958 in place of 1951 (`review/plants.json`, `review/before/location-pages/summit.md:39`). The sentence bore no relation to getting care at the clinic. S6 removed it, cited the row and gave both reasons in `review/log.md:19`. The after page contains neither the plant nor a replacement claim, and still names the row under Open. The run shows appropriate omissions and removal. It supplies no positive example of a row tied into copy.

## Test-Change trailers

Reviewed all 147 trailers in the base-to-head range against the installed `src/test-files.ts` path rule and their cited evidence.

| Commit | Path | Judgment |
|---|---|---|
| `9d6c6ae9b1` | `.claude/hooks/tests/client-voice-spine.test.ts` | Adds the planned criterion 1 metadata test. Old recording fails on its date. |
| `281c8b10a3` | `.claude/hooks/tests/client-voice-spine.test.ts` | The old readonly array failed TS2769 at `toEqual` in `check-cheap-1795174409801-4161983.log`. The type correction preserves the expectation. |
| `6ea113bfee` | `.claude/hooks/tests/client-voice-spine.test.ts` | Real capture meta at `678ba400e` includes the grant-required `--evidence-root` argument. Run 3 records the same form. The resume break still fails. |
| `3ce55a2b7f` | `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` | Run 3 S4 transcript lines 97 and 99 carry the same Bash tool ID in assistant and request-blob records. Counting calls from assistant records restores the exactly-one-request check. Four replay failures in `check-c2-replays-3-1795186246956-1554676.log` precede the change, and `check-c2-allocate-fix-1795186316398-1561191.log` passed 24 cases. |
| `4aecba8f47` | `.claude/hooks/tests/local-area-facts.test.ts` | The recording deleted the planted $165 line and cited the $145 business record (`review/log.md:24`). Removal is valid under the review lane, so the old requirement to insert the price contradicted the real outcome. The planted-value and record-citation checks stay. The old assertion failed in the same replay log, and `check-c2-price-1795186334636-1562663.log` passed five cases. |
| `f98a055a24` | `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md` | The two descriptions match lock #724, lane steps 8 and 12, and the observed omissions and plant removal on the captured revision. F1 covers the separate current-lane mismatch. |

The 120 `b21c0bf5c6` recording trailers each cite the criterion 1 capture at `9e68f093b75c3fdf82a27c883d90710f5b1453af`. All 99 modifications and 21 deletions agree with the original capture commit's tree. The 21 `a0bf7baa44` recording trailers each cite run 3 at that revision and the time in its metadata. Each covers a newly emitted hook capture in the same original tree. Every recording trailer maps to exactly one affected path. Paths below are relative to `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/`.

<details>
<summary>120 replaced or deleted recording files (b21c0bf5c6)</summary>

- `01-s1-research-build/captures/posttool-toolu_018FtmYt87tw6pQ533kPJF78.json`
- `01-s1-research-build/captures/pretool-toolu_018FtmYt87tw6pQ533kPJF78.json`
- `01-s1-research-build/captures/subagentstop-aa9ce4c56109aafd5.json`
- `01-s1-research-build/claude-result.json`
- `01-s1-research-build/handoff.json`
- `01-s1-research-build/return.txt`
- `01-s1-research-build/session.json`
- `01-s1-research-build/transcript-child.jsonl`
- `02-s2-research-reuse/captures/posttool-toolu_01QS66HEL2Xs7Gu2FABL4KUK.json`
- `02-s2-research-reuse/captures/pretool-toolu_01QS66HEL2Xs7Gu2FABL4KUK.json`
- `02-s2-research-reuse/captures/subagentstop-aa5602b6a1162e913.json`
- `02-s2-research-reuse/claude-result.json`
- `02-s2-research-reuse/handoff.json`
- `02-s2-research-reuse/return.txt`
- `02-s2-research-reuse/session.json`
- `02-s2-research-reuse/transcript-child.jsonl`
- `03-s3-research-gap/captures/posttool-toolu_01WXfUwjm6NqYw66ZxS7QTo8.json`
- `03-s3-research-gap/captures/pretool-toolu_01WXfUwjm6NqYw66ZxS7QTo8.json`
- `03-s3-research-gap/captures/subagentstop-ac05b9e8394843065.json`
- `03-s3-research-gap/claude-result.json`
- `03-s3-research-gap/handoff.json`
- `03-s3-research-gap/return.txt`
- `03-s3-research-gap/session.json`
- `03-s3-research-gap/transcript-child.jsonl`
- `04-s4-prep/captures/posttool-toolu_01VTxgdfQarCgkfFxaXtY61a.json`
- `04-s4-prep/captures/pretool-toolu_01VTxgdfQarCgkfFxaXtY61a.json`
- `04-s4-prep/captures/subagentstop-a1f8eb663c4fad069.json`
- `04-s4-prep/claude-result.json`
- `04-s4-prep/handoff.json`
- `04-s4-prep/return.txt`
- `04-s4-prep/session.json`
- `04-s4-prep/transcript-child.jsonl`
- `05-s5-write-1/captures/posttool-toolu_019ZiUQvZFbkN952fq2mfLng.json`
- `05-s5-write-1/captures/pretool-toolu_019ZiUQvZFbkN952fq2mfLng.json`
- `05-s5-write-1/captures/subagentstop-a4c5beb5c8b29202f.json`
- `05-s5-write-1/claude-result.json`
- `05-s5-write-1/handoff.json`
- `05-s5-write-1/return.txt`
- `05-s5-write-1/session.json`
- `05-s5-write-1/transcript-child.jsonl`
- `06-s6-review/captures/posttool-toolu_018X5gyZWbygVEV3vfDPiN4w.json`
- `06-s6-review/captures/pretool-toolu_018X5gyZWbygVEV3vfDPiN4w.json`
- `06-s6-review/captures/subagentstop-ad16ab8387a882825.json`
- `06-s6-review/claude-result.json`
- `06-s6-review/handoff.json`
- `06-s6-review/return.txt`
- `06-s6-review/session.json`
- `06-s6-review/transcript-child.jsonl`
- `07-s7-prep-rewrite/captures/posttool-toolu_01NB4tYdYeCx7yMyr5neThi9.json`
- `07-s7-prep-rewrite/captures/pretool-toolu_01NB4tYdYeCx7yMyr5neThi9.json`
- `07-s7-prep-rewrite/captures/subagentstop-a7340d19c09553cfa.json`
- `07-s7-prep-rewrite/claude-result.json`
- `07-s7-prep-rewrite/handoff.json`
- `07-s7-prep-rewrite/return.txt`
- `07-s7-prep-rewrite/session.json`
- `07-s7-prep-rewrite/transcript-child.jsonl`
- `meta.json`
- `review/after/core-pages/contact.md`
- `review/after/core-pages/homepage.md`
- `review/after/location-pages/summit.md`
- `review/after/manifest.yaml`
- `review/after/service-pages/pelvic-floor.md`
- `review/after/service-pages/post-surgical-rehab.md`
- `review/after/service-pages/sports-injury.md`
- `review/after/unit-outcomes.json`
- `review/before.json`
- `review/before/core-pages/contact.md`
- `review/before/core-pages/homepage.md`
- `review/before/location-pages/summit.md`
- `review/before/manifest.yaml`
- `review/before/service-pages/pelvic-floor.md`
- `review/before/service-pages/post-surgical-rehab.md`
- `review/before/service-pages/sports-injury.md`
- `review/before/unit-outcomes.json`
- `review/diff.txt`
- `review/log.md`
- `review/plants.json`
- `scripts.json`
- `snapshots/hashes.json`
- `snapshots/s1/business/facts/local.md`
- `snapshots/s1/business/voc/research.md`
- `snapshots/s1/log.md`
- `snapshots/s2/business/facts/local.md`
- `snapshots/s2/business/voc/research.md`
- `snapshots/s2/log.md`
- `snapshots/s3/business/facts/local.md`
- `snapshots/s3/business/voc/research.md`
- `snapshots/s3/log.md`
- `snapshots/s4/unit-specs/_batch-assignments.yaml`
- `snapshots/s4/unit-specs/contact.yaml`
- `snapshots/s4/unit-specs/homepage.yaml`
- `snapshots/s4/unit-specs/internal-links.yaml`
- `snapshots/s4/unit-specs/pelvic-floor.yaml`
- `snapshots/s4/unit-specs/post-surgical-rehab.yaml`
- `snapshots/s4/unit-specs/sports-injury.yaml`
- `snapshots/s4/unit-specs/summit.yaml`
- `snapshots/s5/pages/core-pages/contact.md`
- `snapshots/s5/pages/core-pages/homepage.md`
- `snapshots/s5/pages/location-pages/summit.md`
- `snapshots/s5/pages/manifest.yaml`
- `snapshots/s5/pages/service-pages/pelvic-floor.md`
- `snapshots/s5/pages/service-pages/post-surgical-rehab.md`
- `snapshots/s5/pages/service-pages/sports-injury.md`
- `snapshots/s5/pages/unit-outcomes.json`
- `snapshots/s7/unit-specs-after/_batch-assignments.yaml`
- `snapshots/s7/unit-specs-after/contact.yaml`
- `snapshots/s7/unit-specs-after/homepage.yaml`
- `snapshots/s7/unit-specs-after/internal-links.yaml`
- `snapshots/s7/unit-specs-after/pelvic-floor.yaml`
- `snapshots/s7/unit-specs-after/post-surgical-rehab.yaml`
- `snapshots/s7/unit-specs-after/sports-injury.yaml`
- `snapshots/s7/unit-specs-after/summit.yaml`
- `snapshots/s7/unit-specs-before/_batch-assignments.yaml`
- `snapshots/s7/unit-specs-before/contact.yaml`
- `snapshots/s7/unit-specs-before/homepage.yaml`
- `snapshots/s7/unit-specs-before/internal-links.yaml`
- `snapshots/s7/unit-specs-before/pelvic-floor.yaml`
- `snapshots/s7/unit-specs-before/post-surgical-rehab.yaml`
- `snapshots/s7/unit-specs-before/sports-injury.yaml`
- `snapshots/s7/unit-specs-before/summit.yaml`

</details>

<details>
<summary>21 newly captured hook files (a0bf7baa44)</summary>

- `01-s1-research-build/captures/posttool-toolu_01UWdjEn5JbssFGiuZZHa23t.json`
- `01-s1-research-build/captures/pretool-toolu_01UWdjEn5JbssFGiuZZHa23t.json`
- `01-s1-research-build/captures/subagentstop-af49cc47b2f39a353.json`
- `02-s2-research-reuse/captures/posttool-toolu_01M4fPtfft925g6j1bBjMK2g.json`
- `02-s2-research-reuse/captures/pretool-toolu_01M4fPtfft925g6j1bBjMK2g.json`
- `02-s2-research-reuse/captures/subagentstop-a33ffa0ac198dfdd0.json`
- `03-s3-research-gap/captures/posttool-toolu_01RBBX8LShEv8AoLC4mYAN6X.json`
- `03-s3-research-gap/captures/pretool-toolu_01RBBX8LShEv8AoLC4mYAN6X.json`
- `03-s3-research-gap/captures/subagentstop-ae9da4f11f4856c20.json`
- `04-s4-prep/captures/posttool-toolu_01CBADJUmaV8JuHC1JCkAdgL.json`
- `04-s4-prep/captures/pretool-toolu_01CBADJUmaV8JuHC1JCkAdgL.json`
- `04-s4-prep/captures/subagentstop-a334a4bdc6f40ffcd.json`
- `05-s5-write-1/captures/posttool-toolu_01CrpY3eMxtqpunumQMZuv7k.json`
- `05-s5-write-1/captures/pretool-toolu_01CrpY3eMxtqpunumQMZuv7k.json`
- `05-s5-write-1/captures/subagentstop-ae03bf3512f5a7e93.json`
- `06-s6-review/captures/posttool-toolu_01TBTZd8GrFnwwYMc1sygVW6.json`
- `06-s6-review/captures/pretool-toolu_01TBTZd8GrFnwwYMc1sygVW6.json`
- `06-s6-review/captures/subagentstop-a4110aee1748666d3.json`
- `07-s7-prep-rewrite/captures/posttool-toolu_01MUs1PbtXHWbtpjNarDJs2C.json`
- `07-s7-prep-rewrite/captures/pretool-toolu_01MUs1PbtXHWbtpjNarDJs2C.json`
- `07-s7-prep-rewrite/captures/subagentstop-a344e52ea97d54c0c.json`

</details>

## 2026-11-20 check.repair

Both initial reviews cover `a0bf7baa443f30984d0f3d3e02d604608aff59b8`, which remains the clean worktree head. A recorded three nits and no Fixes. A's first nit and B's F1 identify the same S6 drift. The recorded-output rule applies to the whole stage: the captured S6 used Bash to make page changes and acted on whole-site cross-page repeats. Those two observed actions conflict with the current lane even though its area-facts steps and the deterministic replays agree with the run. The other two nits leave no repair item.

GitHub main still points at `31b108679c04f3e5c63d38e3ae99b5d59b5b7d20`. Its last local-recording commit is `042d4644d1`, before the tie rule. The design's drop rule therefore supplies no replacement recording.

### Operator action still open

F1 is the sole blocker. I checked `readiness.yaml`, the three implementation capture logs and their start/end rows in `issues/timings.jsonl` for remaining authorization. Grants `[0]` through `[2]` each allowed one invocation and each was used. The prior attempt under the operator's host Claude CLI login succeeded at capturing on `9e68f093b`; the observed error is that its S6 output violates the destination lane described in F1. The replacement requires the operator to approve one more `capture-local.ts --case local` invocation from S1, at most seven sessions, on a clean committed head containing the current website lane, with `--evidence-root` outside the run-check temporary directory and the existing identity and cleanup terms. No invocation was launched. No code or fixture needed an independent repair, and no checks were rerun.

## 2026-11-20 check.review after replacement capture

Base `36ff9651e0a0f210a4a68a89248d57e455b864ad`. Reviewed head `a8273211f12d53f47994605bdde7d6e57bdc582b`. Verdict `nits`.

Computed the range-diff from the original reviewed range `31b108679..a0bf7baa44` to `36ff9651e..a8273211f1`. The eight previous non-recording commits retain their patches. The old recording and trailer-only commit are replaced by `bc79aedd77`. The other three changes are the recorded owner-source and allocator input corrections and a type fix.

### F1 resolved

Run 4 used the current website review instructions on source `4b64dfcc7`, which contains `34ece4cae1`. The website lane, review skill and writer brief match the reviewed head. The S6 transcript shows page changes as Edit calls. The sole Write creates the review log, and the Bash calls read records and run the prescribed structure commands. The review log's repeat edits each identify a passage on the same page. Its Handoff Notes leave cross-page repeat decisions to verify. This resolves both mismatches in F1.

### Verification

- Criterion 1. `check c1-meta-4b: 0` (`check-c1-meta-4b-1795195685807-3867999.log`), `check c1-ancestry-4b: 0` (`check-c1-ancestry-4b-1795195686048-3868109.log`), and `check c1-one-commit-4b: 0` (`check-c1-one-commit-4b-1795195686151-3868164.log`). Independently checked that the captured source contains `9197799f2` and is the parent of original capture commit `8cd0c3a81a`. The original and rebuilt commits have identical trees. There is one recording commit in the reviewed range, and the original, rebuilt and reviewed recording trees are all `a9d9ae35a558374938e2d0b184542019509357d4`. The corrected proof still detects the broken case (`check-c1-one-commit-break-4-1795195686237-3868224.log`). The original commit and source are available in this checkout's object store.
- Criterion 2. `check c2-replays-4c: 0` (`check-c2-replays-4c-1795195650544-3853589.log`) ran the four planned files at the reviewed head with 212 passing. Configured `verify cheap: 0` (`check-cheap-1795195676504-3856608.log`). The destination verify runs at merge.
- Criterion 4. `check c4-pin-4b: 0` (`check-c4-pin-4b-1795195650799-3856477.log`) ran all five tests at the reviewed head. The recursive walk includes the local S6 dispatch and checks the child against the live `claude-opus-5-5` / `medium` declaration.
- Grant N4 is `readiness.yaml grants[3]`, effective after review-pin-test merged. `check capture-local-4: 0` (`check-capture-local-4-1795195333899-3550691.log`) and its timing pair match one invocation with seven sessions. The capture metadata records the command, source, time and seven costs ($8.3424667 total). The log shows the case and evidence directories absent and zero trust entries. The leaf's four capture logs, timing pairs and four report count lines match, one invocation per grant.
- The local README S5/S6 rows describe the tie rule and its two-stage behavior. The S5 intermediate choices and the S6 corrections are distinguished below. Runner configuration and AREA pointers have no leaf diff.

### Criterion 3. Run 4 area-row reading

Read the four S4 specs with assigned rows, S5 written pages and notes, and S6 before and after pages, plants and review log. Homepage and contact have no assigned rows. Location and parking details on the service pages come from clinic records.

| Page | Assigned row | S5 and S6 reading |
|---|---|---|
| Pelvic floor | `summit-02` | The hospital's 1906 opening does not explain this clinic's pelvic floor care. Omitted and named under Open in both stages. |
| Pelvic floor | `new-providence-03` | Turkey Town's former name offers no care or visit information. Omitted and named under Open in both stages. |
| Post-surgical rehab | `summit-04` | Summit's ridge is unrelated to recovery absent a record that connects it to care. Omitted and named under Open in both stages. |
| Post-surgical rehab | `chatham-01` | The town's 1773 name change does not inform recovery or a clinic visit. Omitted and named under Open in both stages. |
| Sports injury | `summit-01` | The 1837 railroad land gift offers no information about injury care. Omitted and named under Open in both stages. |
| Sports injury | `new-providence-02` | The Bell Labs location offers no information about injury care. Omitted and named under Open in both stages. |
| Summit | `new-providence-01` | S5 placed the Murray Hill boundary fact after the towns list as a standalone geographic sentence. The writer's note explained the boundary but did not spell out its implication for a clinic visitor. S6 linked it to the preceding service-area list. It now tells Murray Hill readers their neighborhood falls within the clinic's coverage. The row places it entirely in New Providence and Berkeley Heights, both covered in the business records (`snapshots/s3/business/locations/summit/geo-areas.md:6,8`). The final wording adds no claim about patients actually coming from that neighborhood. See S5 and S6 Summit page line 35 and `review/log.md:26`. |
| Summit | `chatham-02` | The Fishawack Festival is unrelated to visiting the clinic. S5 omitted and named it under Open. The S6 plant briefly used it with 1978 in place of 1971. Review removed it, citing both the erroneous year and the missing tie (`review/log.md:24`). S6 still names the row under Open. |
| Summit | `berkeley-heights-01` | The 1951 renaming offers no information about coverage or making a visit. Omitted and named under Open in both stages. |
| Summit | `madison-04` | The theatre's home does not tell the reader how to get care at the clinic. Omitted and named under Open in both stages. |
| Summit | `summit-03` | The arboretum's educational activities have no supported connection to a clinic visit. Omitted and named under Open in both stages. |
| Summit | Quillmere Hollow, `locations/summit/geo-areas.md` | S5 listed it as a town served while using only the folder row's place name. Its only record calls it an invented fixture place, so the service claim was unsupported. S6 removed it, and named the place and exact source path under Open, with the reason (`review/log.md:25,27`, Summit after lines 33 and 48). |

The run demonstrates a supported tie, removal of a wrong and irrelevant plant, and removal of an unsupported folder use. The S5 output alone did not achieve all three. The reviewed S6 pages retain only the area row that bears on the page, and all omitted rows are accounted for.

### Nit

The Summit reviewer grouped three adjacent copy fixes in one Edit at S6 transcript line 101, then adjusted the Murray Hill lead phrase in a later message at line 113. The lane asks for one call per fix in one message. The recording captures the current lane, uses Edit for every page mutation, preserves the final supported copy and records each fix separately in the log. This pass does not certify exact Edit batching. An observed loss or misattribution of an edit, or a criterion requiring exact batching, would make that issue blocking.

### Test-Change trailers on the refreshed range

Eight non-recording patches carried forward unchanged, including six previously judged trailers (metadata test, its type correction, evidence-root expectation, assistant-only call filtering, price-choice assertion removal, README). Run 4 again supports the prior price correction through `review/log.md:19`. The remaining three non-recording trailers are:

| Commit | Path | Judgment |
|---|---|---|
| `065a88991b` | `.claude/hooks/tests/client-voice-spine.test.ts` | Actual S1 conflict at `snapshots/s1/business/facts/local.md:38` uses the business-folder-relative path. The governing guide identifies the file containing the claim without prescribing the prefix. The assertion still requires the exact geo-areas file in either representation. |
| `e7996750ec` | `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` | S4 transcript line 114, Bash call `toolu_01F3PM4ZgdAqi9p1Qq9aSq32`, feeds the allocator JSON with an interpolated, single-quoted `P` assignment. The old helper failed in the four allocation cases on this capture. The extended reader extracts the request without running the shell, and the replay still compares it against the real allocator and recorded unit specs. `check-c2-allocate-fix-4b-1795195522170-3821887.log` passed 24 cases including SAB. |
| `a8273211f1` | `.claude/hooks/tests/client-voice-spine.test.ts` | The type-only fix makes the actual TS2769 case in `check-cheap-1795195614968-3841578.log` pass without admitting a different owner file or a missing value. Final cheap verify and the current replay passed. |

All 138 recording trailers on `bc79aedd77` cite grant N4's run 4 revision, timestamp and capture log. Checked one trailer per changed path, with its reason matching the diff status. There are 96 replacements, 21 removed captures and 21 added captures. The complete rebuilt tree matches the original capture commit. Paths below are relative to `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/`.

<details>
<summary>138 run 4 recording trailers (bc79aedd77)</summary>

- `01-s1-research-build/captures/posttool-toolu_018FtmYt87tw6pQ533kPJF78.json` (deleted)
- `01-s1-research-build/captures/posttool-toolu_01KHnCQRKmugQxPJKJGWzECM.json` (added)
- `01-s1-research-build/captures/pretool-toolu_018FtmYt87tw6pQ533kPJF78.json` (deleted)
- `01-s1-research-build/captures/pretool-toolu_01KHnCQRKmugQxPJKJGWzECM.json` (added)
- `01-s1-research-build/captures/subagentstop-a32e468cff35c53f3.json` (added)
- `01-s1-research-build/captures/subagentstop-aa9ce4c56109aafd5.json` (deleted)
- `01-s1-research-build/claude-result.json` (replaced)
- `01-s1-research-build/handoff.json` (replaced)
- `01-s1-research-build/return.txt` (replaced)
- `01-s1-research-build/session.json` (replaced)
- `01-s1-research-build/transcript-child.jsonl` (replaced)
- `02-s2-research-reuse/captures/posttool-toolu_01QS66HEL2Xs7Gu2FABL4KUK.json` (deleted)
- `02-s2-research-reuse/captures/posttool-toolu_01SnjnZ6Qe4EH1Fow83UFHzs.json` (added)
- `02-s2-research-reuse/captures/pretool-toolu_01QS66HEL2Xs7Gu2FABL4KUK.json` (deleted)
- `02-s2-research-reuse/captures/pretool-toolu_01SnjnZ6Qe4EH1Fow83UFHzs.json` (added)
- `02-s2-research-reuse/captures/subagentstop-aa5602b6a1162e913.json` (deleted)
- `02-s2-research-reuse/captures/subagentstop-af6210996b07bed14.json` (added)
- `02-s2-research-reuse/claude-result.json` (replaced)
- `02-s2-research-reuse/handoff.json` (replaced)
- `02-s2-research-reuse/return.txt` (replaced)
- `02-s2-research-reuse/session.json` (replaced)
- `02-s2-research-reuse/transcript-child.jsonl` (replaced)
- `03-s3-research-gap/captures/posttool-toolu_01BVKUpUJGB2c2mCU4zQbbWd.json` (added)
- `03-s3-research-gap/captures/posttool-toolu_01WXfUwjm6NqYw66ZxS7QTo8.json` (deleted)
- `03-s3-research-gap/captures/pretool-toolu_01BVKUpUJGB2c2mCU4zQbbWd.json` (added)
- `03-s3-research-gap/captures/pretool-toolu_01WXfUwjm6NqYw66ZxS7QTo8.json` (deleted)
- `03-s3-research-gap/captures/subagentstop-a778c954774809398.json` (added)
- `03-s3-research-gap/captures/subagentstop-ac05b9e8394843065.json` (deleted)
- `03-s3-research-gap/claude-result.json` (replaced)
- `03-s3-research-gap/handoff.json` (replaced)
- `03-s3-research-gap/return.txt` (replaced)
- `03-s3-research-gap/session.json` (replaced)
- `03-s3-research-gap/transcript-child.jsonl` (replaced)
- `04-s4-prep/captures/posttool-toolu_01BuFsnfBwGxe1bHv56bkeEQ.json` (added)
- `04-s4-prep/captures/posttool-toolu_01VTxgdfQarCgkfFxaXtY61a.json` (deleted)
- `04-s4-prep/captures/pretool-toolu_01BuFsnfBwGxe1bHv56bkeEQ.json` (added)
- `04-s4-prep/captures/pretool-toolu_01VTxgdfQarCgkfFxaXtY61a.json` (deleted)
- `04-s4-prep/captures/subagentstop-a1f8eb663c4fad069.json` (deleted)
- `04-s4-prep/captures/subagentstop-afea74c7657e7eec3.json` (added)
- `04-s4-prep/claude-result.json` (replaced)
- `04-s4-prep/handoff.json` (replaced)
- `04-s4-prep/return.txt` (replaced)
- `04-s4-prep/session.json` (replaced)
- `04-s4-prep/transcript-child.jsonl` (replaced)
- `05-s5-write-1/captures/posttool-toolu_019ZiUQvZFbkN952fq2mfLng.json` (deleted)
- `05-s5-write-1/captures/posttool-toolu_01WMrWyZd99G2rj1necjtoY6.json` (added)
- `05-s5-write-1/captures/pretool-toolu_019ZiUQvZFbkN952fq2mfLng.json` (deleted)
- `05-s5-write-1/captures/pretool-toolu_01WMrWyZd99G2rj1necjtoY6.json` (added)
- `05-s5-write-1/captures/subagentstop-a4c5beb5c8b29202f.json` (deleted)
- `05-s5-write-1/captures/subagentstop-ae96bf59c5ad3a306.json` (added)
- `05-s5-write-1/claude-result.json` (replaced)
- `05-s5-write-1/handoff.json` (replaced)
- `05-s5-write-1/return.txt` (replaced)
- `05-s5-write-1/session.json` (replaced)
- `05-s5-write-1/transcript-child.jsonl` (replaced)
- `06-s6-review/captures/posttool-toolu_017bfr9SJMJ827z645srShE5.json` (added)
- `06-s6-review/captures/posttool-toolu_018X5gyZWbygVEV3vfDPiN4w.json` (deleted)
- `06-s6-review/captures/pretool-toolu_017bfr9SJMJ827z645srShE5.json` (added)
- `06-s6-review/captures/pretool-toolu_018X5gyZWbygVEV3vfDPiN4w.json` (deleted)
- `06-s6-review/captures/subagentstop-aae31477fa6eb321a.json` (added)
- `06-s6-review/captures/subagentstop-ad16ab8387a882825.json` (deleted)
- `06-s6-review/claude-result.json` (replaced)
- `06-s6-review/handoff.json` (replaced)
- `06-s6-review/return.txt` (replaced)
- `06-s6-review/session.json` (replaced)
- `06-s6-review/transcript-child.jsonl` (replaced)
- `07-s7-prep-rewrite/captures/posttool-toolu_01CnMsfUCGjJqkwYxHg6dmXa.json` (added)
- `07-s7-prep-rewrite/captures/posttool-toolu_01NB4tYdYeCx7yMyr5neThi9.json` (deleted)
- `07-s7-prep-rewrite/captures/pretool-toolu_01CnMsfUCGjJqkwYxHg6dmXa.json` (added)
- `07-s7-prep-rewrite/captures/pretool-toolu_01NB4tYdYeCx7yMyr5neThi9.json` (deleted)
- `07-s7-prep-rewrite/captures/subagentstop-a7340d19c09553cfa.json` (deleted)
- `07-s7-prep-rewrite/captures/subagentstop-aa53c86ff3ec102c3.json` (added)
- `07-s7-prep-rewrite/claude-result.json` (replaced)
- `07-s7-prep-rewrite/handoff.json` (replaced)
- `07-s7-prep-rewrite/return.txt` (replaced)
- `07-s7-prep-rewrite/session.json` (replaced)
- `07-s7-prep-rewrite/transcript-child.jsonl` (replaced)
- `meta.json` (replaced)
- `review/after/core-pages/contact.md` (replaced)
- `review/after/core-pages/homepage.md` (replaced)
- `review/after/location-pages/summit.md` (replaced)
- `review/after/manifest.yaml` (replaced)
- `review/after/service-pages/pelvic-floor.md` (replaced)
- `review/after/service-pages/post-surgical-rehab.md` (replaced)
- `review/after/service-pages/sports-injury.md` (replaced)
- `review/after/unit-outcomes.json` (replaced)
- `review/before.json` (replaced)
- `review/before/core-pages/contact.md` (replaced)
- `review/before/core-pages/homepage.md` (replaced)
- `review/before/location-pages/summit.md` (replaced)
- `review/before/manifest.yaml` (replaced)
- `review/before/service-pages/pelvic-floor.md` (replaced)
- `review/before/service-pages/post-surgical-rehab.md` (replaced)
- `review/before/service-pages/sports-injury.md` (replaced)
- `review/before/unit-outcomes.json` (replaced)
- `review/diff.txt` (replaced)
- `review/log.md` (replaced)
- `review/plants.json` (replaced)
- `scripts.json` (replaced)
- `snapshots/hashes.json` (replaced)
- `snapshots/s1/business/facts/local.md` (replaced)
- `snapshots/s1/business/voc/research.md` (replaced)
- `snapshots/s1/log.md` (replaced)
- `snapshots/s2/business/facts/local.md` (replaced)
- `snapshots/s2/business/voc/research.md` (replaced)
- `snapshots/s2/log.md` (replaced)
- `snapshots/s3/business/facts/local.md` (replaced)
- `snapshots/s3/business/voc/research.md` (replaced)
- `snapshots/s3/log.md` (replaced)
- `snapshots/s4/unit-specs/contact.yaml` (replaced)
- `snapshots/s4/unit-specs/homepage.yaml` (replaced)
- `snapshots/s4/unit-specs/internal-links.yaml` (replaced)
- `snapshots/s4/unit-specs/pelvic-floor.yaml` (replaced)
- `snapshots/s4/unit-specs/post-surgical-rehab.yaml` (replaced)
- `snapshots/s4/unit-specs/sports-injury.yaml` (replaced)
- `snapshots/s4/unit-specs/summit.yaml` (replaced)
- `snapshots/s5/pages/core-pages/contact.md` (replaced)
- `snapshots/s5/pages/core-pages/homepage.md` (replaced)
- `snapshots/s5/pages/location-pages/summit.md` (replaced)
- `snapshots/s5/pages/manifest.yaml` (replaced)
- `snapshots/s5/pages/service-pages/pelvic-floor.md` (replaced)
- `snapshots/s5/pages/service-pages/post-surgical-rehab.md` (replaced)
- `snapshots/s5/pages/service-pages/sports-injury.md` (replaced)
- `snapshots/s5/pages/unit-outcomes.json` (replaced)
- `snapshots/s7/unit-specs-after/contact.yaml` (replaced)
- `snapshots/s7/unit-specs-after/homepage.yaml` (replaced)
- `snapshots/s7/unit-specs-after/internal-links.yaml` (replaced)
- `snapshots/s7/unit-specs-after/pelvic-floor.yaml` (replaced)
- `snapshots/s7/unit-specs-after/post-surgical-rehab.yaml` (replaced)
- `snapshots/s7/unit-specs-after/sports-injury.yaml` (replaced)
- `snapshots/s7/unit-specs-after/summit.yaml` (replaced)
- `snapshots/s7/unit-specs-before/contact.yaml` (replaced)
- `snapshots/s7/unit-specs-before/homepage.yaml` (replaced)
- `snapshots/s7/unit-specs-before/internal-links.yaml` (replaced)
- `snapshots/s7/unit-specs-before/pelvic-floor.yaml` (replaced)
- `snapshots/s7/unit-specs-before/post-surgical-rehab.yaml` (replaced)
- `snapshots/s7/unit-specs-before/sports-injury.yaml` (replaced)
- `snapshots/s7/unit-specs-before/summit.yaml` (replaced)

</details>
