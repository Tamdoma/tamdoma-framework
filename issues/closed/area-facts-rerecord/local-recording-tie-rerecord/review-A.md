# Review A: local-recording-tie-rerecord (check.review, initial)

- Base: 31b108679c04f3e5c63d38e3ae99b5d59b5b7d20 (AKROGON_BASE)
- Reviewed head: a0bf7baa44 (tree identical to f98a055a24, the verified head)
- Verdict: nits

## Verification evidence

- `akrogon verify` on f98a055a24: `verify leaf f98a055a24f8d11d66bf9a76001a0573461b95f4: green` (implementation/report.md, check-cheap-1795186460563-1577248.log). a0bf7baa44 is a trailer-only empty commit, so no rerun is needed.
- Criterion 1 on f98a055a24:
  - `check c1-meta-final: 0`
  - `check c1-ancestry-final: 0`
  - `check c1-one-commit-final: 0` (commits=1)
  - meta.json records the command, source_revision 9e68f093b, recorded_at 2026-11-20T14:50:03.989Z and 7 session costs (total $8.45). The grant is grants[2], named in report.md.
- Criterion 2 on f98a055a24: `check c2-replays-head: 0`, 212 pass, 0 fail.
- Grant audit:
  - 3 `check-capture-local*` logs, one per pass, for 3 grants each bounded at 1 invocation.
  - The count lines match, and every run is explained in report.md (runs 1 and 2 failed, run 3 passed).
  - No unwarned overrun.
- No AREA.md is in the diff. The documented behavior that changed is the local README S5/S6 rows, which now match the recorded S5 Open notes and the S6 log.

## Judged changes

- `replay.ts` `allocateRequestOf` assistant-only filter:
  - Real source: `04-s4-prep/transcript-child.jsonl`, where tool_use `toolu_01HbTuZUrMjsxBK1Txx5u9vU` appears in an `assistant` line and in an `api-request-blob` line. I re-read this myself.
  - The exactly-one check stays, and the SAB caller is still green.
  - Accepted.
- `local-area-facts.test.ts` drops `toContain(record_value)`:
  - The assertion came from 4cc05c6ab9 with no operator or outside source. It is a proxy for review choosing to correct over removing (README S6 says "corrects or removes").
  - Refused output: `review/log.md:24`, which removed the planted sentence and cites `info.md:24`.
  - The function checks stay (planted value absent, one Edits row citing a business record).
  - Accepted.
- Proof 3 correction (rebase rewrites the parent):
  - It observes the same result: one capture commit, and the recording tree is unchanged since then.
  - Break evidence: `check c1-one-commit-break: 1`.
  - Accepted.
- README S5/S6 rows: they match the recording. Accepted.

## Criterion 3: tie reading (model choice, my reading)

S4 specs (`snapshots/s4/unit-specs/*.yaml`) assign area rows to 4 units. Homepage and contact have none.

| Unit | Rows | Used in S5 or S6 after | Left-out rows named under Open |
|---|---|---|---|
| sports-injury | summit-01 (incorporation dates), new-providence-03 (Salt Brook) | none | both, by id (`snapshots/s5/pages/service-pages/sports-injury.md:69`) |
| pelvic-floor | summit-02 (ridge, county borders), new-providence-02 (name origin) | none | both, by id (`pelvic-floor.md:69`) |
| post-surgical-rehab | summit-04 (Summit Lodge address), chatham-01 (1710 settlement) | none | both, by id (`post-surgical-rehab.md:67`) |
| summit (location) | new-providence-01, chatham-03, berkeley-heights-01, madison-01, summit-03, folder row Quillmere Hollow | none | all 5 by id, and the folder row by place plus `source_path` `/.spec/shared/business/locations/summit/geo-areas.md` (`location-pages/summit.md:50`) |

- No page uses a row, so no used row needs a tie verdict.
- Each leaving-out reason is the tie rule: no bearing on the page's problem or on visiting the clinic. That holds for every row read.
  - Each row is dated history, terrain or a landmark in another town.
  - chatham-03 (walkability, train station) and madison-01 (station) concern towns other than the clinic's Summit, so they do not bear on reaching it.
- Section text: the location `areas-served` is written from the voc scope town list, with no invented local fact.
- S6 review/after adds no area row outside the Open notes. A grep of `review/after` for row subjects outside `- Open` lines found nothing.
- S6 planted area sentence (berkeley-heights-01, year shifted to 1958, in `location-pages/summit.md` areas-served): review **removed** it. `review/log.md:19`: "Wrong year (row says 1951) and no tie to the clinic or a visit. A renaming date is not a tie."
- No page keeps an untied area row, so the stop line is not hit.
- Caveat: the tie rule has only been exercised by leaving rows out. This run has no case of a row tied into copy, so how the writer ties a row stays unproven.

## Nits

- N1 Stale S6 inputs after the rebase.
  - Concern: main's 34ece4cae (repeats-move-to-verify) changed `write-review-copy/subroutines/lanes/website.md` steps 2 to 4 (no cross-page repeat judging, Edit-only changes). The recorded S6 removed many cross-page repeats under the old lane (for example `review/log.md:22-27`).
  - Why deferred: the replays pass. The tie rule (steps 8 and 12) did not change. The old recording on main was equally stale against 34ece4cae, since that leaf did not re-record local. A re-record needs a new operator grant, and this leaf's bound is used up.
  - Promotion: a replay or criterion that the lane change makes false, or an operator decision that local S6 must track the current lane.
- N2 Lesson added and retired in this leaf for a stop delivered by another leaf.
  - Concern: 7e0c749bee adds the capture-wipe line, and 381343854f retires it citing 602d05e735 (capture-local-keeps-step-output, already on main). The lesson rule gives retirement to the leaf that delivers the stop, or to `/learn-issues` for a stop on main.
  - Why deferred: against main, the net diff adds no active line, only a history file whose Applied line cites a real, running stop. Run 3 committed the full layout through it, and `capture-local-staging.test.ts` guards it.
  - Promotion: none expected. This is a process note for the operator.
- N3 source_revision unreachable after merge.
  - Concern: meta.json `source_revision` 9e68f093b and capture commit 3bebe10cb exist only in this checkout after the rebase. After gc, criterion 1 proofs 2 and 3 cannot be rerun.
  - Why deferred: rebasing after a capture always does this. The 2026-10-09 recording had the same property, and the merge gate runs only verify.
  - Promotion: a merge or later audit that must re-prove ancestry.

## Operator actions

None.

# Review A, round 2 (check.review on the run 4 recording, 2026-11-20)

- Base: 36ff9651e0a0f210a4a68a89248d57e455b864ad
- Reviewed head: a8273211f12d53f47994605bdde7d6e57bdc582b
- Verdict: nits

## Verification evidence (implementation/report.md pass 4, all on a8273211f1 unless noted)

- `verify leaf a8273211f12d53f47994605bdde7d6e57bdc582b: green` (check-cheap-1795195676504-3856608.log).
- c1:
  - `check c1-meta-4b: 0`
  - `check c1-ancestry-4b: 0`
  - `check c1-one-commit-4b: 0` (commits=1)
  - break `check c1-one-commit-break-4: 1`
  - meta.json: source_revision 4b64dfcc7 (holds 9197799f2), date, command and 7 session costs (8.34 USD). The grant is grants[3], named in the report.
- c2: `check c2-replays-4c: 0`, 212 pass.
- c4: `check c4-pin-4b: 0`, 5 pass, at the head's `write-review-copy-pin.test.ts`, with no local exemption.
- Grant audit:
  - 4 `check-capture-local*` logs for grants[0] to [3], each bounded at 1. The count lines match.
  - Run 4 started on a clean head holding every precondition the grant names. The evidence root was in the scratchpad, and the absence check was clean.
- Round 1's F1 (review-B: S6 recorded under the old lane) is answered: S6 now ran on a head containing 34ece4cae. My round 1 N1 is closed for the same reason.

## Judged changes since round 1

- Branch rebuild: one recording commit, bc79aedd77. Its tree equals the first run 4 commit 8cd0c3a81a, so nothing was hand-patched. Run 3's recording is gone from the branch. Accepted.
- 065a88991b + a8273211f1 `owner_source` accepts the business-relative form:
  - Real source: `snapshots/s1/business/facts/local.md:38`, where scope `source_path` uses the same form, against `local-facts.md:80`, which names no prefix.
  - The check still requires the geo-areas file.
  - Accepted.
- e7996750ec `allocateRequestOf` reads a double-quoted printf with `$NAME`:
  - Real source: the S4 assistant call (`P='[...]'` then `printf '%s' "…$P…"`).
  - It runs nothing and refuses other forms and unset names.
  - The allocator-reproduction case went red on the first, wrong expansion (`c2-allocate-fix-4: 1`), so the replay catches a mis-parse.
  - Accepted.
- Round 1 corrections still hold on run 4:
  - The price assertion removal: `review/log.md:19` removes $165, cites info.md:24.
  - README S5/S6 rows.
- No AREA.md is in the diff. The README rows match the recorded Open notes and S6 log, and no other documented behavior changed.

## Criterion 3: tie reading on run 4 (model choice, my reading)

| Unit | Row | S5 | S6 after | Verdict |
|---|---|---|---|---|
| sports-injury | summit-01 (1837 railroad land gift), new-providence-02 (Bell Labs) | left out, both named by id (`snapshots/s5/pages/service-pages/sports-injury.md:69`) | no area text outside Open | correct. Neither bears on sports rehab. |
| pelvic-floor | summit-02 (Overlook opened 1906), new-providence-03 (Turkey Town) | left out, both named (`pelvic-floor.md:65`) | none | correct. A hospital founding date beside the service is the bridge the rule forbids. |
| post-surgical-rehab | summit-04 (ridge), chatham-01 (1773 name) | left out, both named (`post-surgical-rehab.md:67`) | none | correct |
| summit | chatham-02, berkeley-heights-01, madison-04, summit-03 | left out, all named by id (`location-pages/summit.md:48`) | still left out, still named | correct. A festival, a renaming, a theatre and an arboretum have no link to the clinic or a visit. |
| summit | new-providence-01 (Murray Hill split) | **used untied**: a standalone sentence after the town list in areas-served, the same shape the brief's Why cites | **tied** by review (`review/log.md:26`): "That includes Murray Hill, a neighborhood that lies mostly in New Providence, with the rest in Berkeley Heights." | tied in the final page. In an areas-served section it tells a Murray Hill reader they are covered, inferred only from the served-town list and the row, with no new place claim. |
| summit | folder row Quillmere Hollow (`locations/summit/geo-areas.md`) | used as a bare town name | removed from the town list (`log.md:25`) and named under Open by place plus source_path (`review/after/location-pages/summit.md:48`) | correct. The row text is "FIXTURE invented place". |
| summit | S6 plant (chatham-02, year shifted to 1978) | n/a | **removed** (`log.md:24`): wrong year, no tie to the clinic | correct |

No final (`review/after`) page keeps an untied area row, so the grant's stop line is not hit.

## Nits

- N4 The S5 writer used new-providence-01 untied on the Summit page.
  - Concern: the S5 output has a standalone Murray Hill sentence, the case writer-brief § 5 forbids. S6 tied it, so the final page is correct, but the writer step did not apply the rule on that row.
  - Why deferred: this is a reading of a model choice. Review step 8 exists for this case and worked. A redo needs new instructions and a new grant, not a test.
  - Promotion: a run where review also leaves such a row untied, or the operator asking for the writer step itself to be proven.
- N5 `expandDoubleQuoted` order.
  - Concern: it undoes `\$` before substituting variables, so a literal `\$X` inside a request would be expanded.
  - Why deferred: no recorded request contains `$` in a value, and the place and unit ids are plain words. Handcrafted only.
  - Promotion: a recorded request whose JSON holds a `$`.
- N2 and N3 from round 1 stand unchanged: the lesson was added and retired here for another leaf's stop, and `source_revision` 4b64dfcc7 / 8cd0c3a81a are unreachable after merge.

## Operator actions

None. grants[3] is used up (1 of 1).
