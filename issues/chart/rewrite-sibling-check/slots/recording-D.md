# recording, slot D, blind notes (2026-11-14)

Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude`. `FX` = `hooks/tests/fixtures/client-voice-spine`. Tier `read` means I read the cited lines or files today. I ran no test, no script and no paid call. Dollar figures come from the committed `meta.json` files.

## Q1. Rewrite recording: re-record, hand-edit, or compare minus the key

### Pick

Re-record the rewrite case once, whole, with the new review session and one planted repeat.

Reason:
- Three model-facing inputs of the recorded walk change. The `rewrite-1` writer session ran with `sibling_heroes` in its handoff and the write-batch rule that reads it (`skills/write-batch/SKILL.md:73`). The walk gains a session that did not exist (review). The extraction session then reads pages the review may have edited. The standing design calls for a fresh call on each of these.
- The leaf's own criterion is whole-run: a review edit on a selected page reaches page JSON. A's K1 proof names this as unproven by script (`issues/chart/rewrite-sibling-check/forks/sibling-owner.md`, Proofs, K1 limits).
- The fixture already has the comparison set. The recorded pages are 3 `service`, 1 `location`, 2 `core` (frontmatter of `FX/website/rewrite/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/`). The selected routes are `/services/sports-injury/` and `/locations/summit/` (`FX/scripts/capture-website.ts:155`), so `pelvic-floor` and `post-surgical-rehab` are untouched pages of the same type.
- A plant is needed. Without one the reviewer may edit nothing, and then the recording proves neither the moved job nor "edit reaches JSON". The review recordings already use plants (`FX/review-plants.ts:114-120`, kind `repeated_passage`).

Driver change in `runRewrite` (`FX/scripts/capture-website.ts:792-810`), in this order:
1. Writer `rewrite`, slots, writer `sync --units` (today's lines 792-797).
2. `batch-lane create after rewrite` stays here, before the review (today's line 799). See Q3.
3. Snapshot the pages dir (hashes), then plant: copy one discretionary paragraph from untouched `pelvic-floor` into selected `sports-injury`, and record the plant in a `plants.json` (the local recording keeps one, `FX/local/recording/review/plants.json`).
4. One write-review-copy session, route `website`, `inputs.unit_ids` = the two rewrite ids, `previous_phase_handoff_path` = `website-writing-r2-b1.json`.
5. Snapshot again, then today's extraction rewrite, sync, save and render (lines 803-810).

Test changes that go with it (signposts 3a):
- `hooks/tests/website-rewrite.test.ts:262-290` (c4, three tests): rewrite items deep-equal the create items with no key stripped; the planted paragraph is gone from `sports-injury`; the 4 untouched pages hash the same before and after the review.
- `hooks/tests/client-voice-spine.test.ts:1306-1319` (link 2): the `## Rewritten units` log section is removed with the rule, so link 2 becomes "the token is still in the page after the review session".
- `hooks/tests/client-voice-spine.test.ts:1216`, `:1303`: the `RewriteItem` type and link 1's equality drop `sibling_heroes` with no code change beyond the type, once the recorded handoff has no key.

Paid capture:
- Command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite` (`FX/website/README.md:21`).
- Sessions: 7 `claude -p` parent sessions at the script's pin claude-sonnet-5-5 high (`FX/scripts/capture-website.ts:123`). Children: prep and rewrite-prep at write-content's pin, the four batch slots at claude-sonnet-5-5 high (`FX/website/rewrite/meta.json`, `expected_child`), and the review child at write-review-copy's pin claude-opus-5-5 medium (`skills/write-review-copy/SKILL.md:7-8`). This follows the N1 resolution in the fork's Carries: launch pin and each skill's own child pin.
- Expected cost: the 6 recorded sessions cost USD 2.93 (`FX/website/rewrite/meta.json`). Recorded website review sessions cost USD 0.58 to 0.88 (`FX/review/website/meta.json`, `FX/local/recording/meta.json`). About USD 3.8 in total.
- Run limit: 1 invocation. One more only if a session fails for a reason that is not the leaf's code, named before it runs. The script never retries a session by itself.
- Free observations that must pass first, on the leaf head with a clean committed tree:
  - `bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/output-dir-identity.test.ts` green (script-only tests, no recording).
  - `bun .claude/hooks/scripts/validate-handoff.ts write-review-copy <the driver-built review handoff>` prints `VALID` (same call as A's K5).
  - `bun .claude/skills/write-review-copy/scripts/check-review-edit.ts record website <copy of the recorded pages dir> <tmp>.json --units <2 ids>` then `check` with the same arguments exits 0.
  - `grep -rn sibling_heroes .claude/skills .claude/workflow` returns nothing.

### Rejected

- Hand-edit the recorded handoff. The standing design forbids patching a recording, and an edit cannot add the review session.
- Compare minus the key and drop the sibling assertions. The writer session still ran under the removed rule and payload, so the recording would describe a walk that no longer exists. It also leaves the new step with no recorded proof.
- Re-record only sessions 4 to 7, seeded from the recorded create state. It saves about USD 1.7 and needs new seeding code in the driver for the outcome store and site state. That is machinery for one use.
- Re-record with no plant. The result depends on whether the reviewer happens to edit.

### Evidence

- `read`, 2026-11-14: `FX/website/README.md:1-30`; `FX/website/rewrite/meta.json` (6 sessions, pins, costs, recorded 2026-10-09 at bac744867f); `FX/scripts/capture-website.ts:123`, `:155`, `:721-810`; `hooks/tests/website-rewrite.test.ts:149-290`; `hooks/tests/client-voice-spine.test.ts:1216`, `:1295-1319`; `FX/review-plants.ts:12-17`, `:114-120`.
- `not observed`: the review session's cost when it also reads untouched pages; that the driver-built review handoff passes dispatch at an earlier phase (A read this, did not run it).

### Pitfalls

- P1.1 The plant is taken from a page written live in the same run, so its text is not fixed in advance. If the copied paragraph is a record fact, the new lane sentence exempts it and the reviewer rightly leaves it. Removed by a driver rule that picks a paragraph containing no business-record value, or by planting a fixed invented discretionary sentence into the selected page and one untouched page before the first extraction (which changes the "4 untouched pages" baseline, so the first option is better).
- P1.2 The plant changes page bytes after the writer sync. This is harmless, since no writer sync follows, but the snapshot for "untouched pages unchanged" must be taken before the plant, and the plant target must be a selected page.
- P1.3 N1 budget. The cap is USD 15, with about USD 2.1 spent by 2026-11-14 and other leaves holding grants (signposts Needs, N1 lines). This case plus Q2's pick is about USD 5.1. Removed by naming the sum in the leaf grant before the run.
- P1.4 The recapture must run on a clean, committed tree (`FX/website/README.md:14`), so driver and test edits are committed before the paid run and the recording lands in a second commit.

### Question I would add

- Removing `skills/write-batch/SKILL.md:73` changes the instructions of every recorded write-batch session, not only the rewrite one. The sentence applies only to a unit that carries `sibling_heroes`, and no other recorded handoff carries the key (the other hits for the string are transcripts that quote the skill text). I would keep those recordings and say so in the leaf report. The fork should state this, since it is the same "which recordings stay valid" question as Q2.

## Q2. Which website review recordings are re-recorded

### Pick

Re-record `review/website` only. Keep `local/recording/06-s6-review` and the four ecommerce `03-review` sessions, on a stated free check.

Reason:
- The lane edit has two parts. The selection and untouched-comparison text applies only when `unit_ids` is present, and none of the six recorded review handoffs carries it (grep count 0 in each `handoff.json`, 2026-11-14). That part cannot have changed those runs.
- The repeat-precedence sentence applies to every website review. Its effect is not zero: recorded reviews removed record-backed text as repeats. `FX/review/website/log.md:27` removed "Self-pay is $145 per visit" from `services.md` as a sibling repeat, and `:19` removed the planted parking line, which the log sources to a location record.
- `review/website` is the one recording whose replayed criterion is the repeat rule itself: the website plants include `repeated_passage` with `expect: at_most_once` (`FX/review-plants.ts:114-120`), asserted at `hooks/tests/client-voice-spine.test.ts:1878-1924`. A changed repeat rule with an unchanged recording would leave that assertion describing old instructions.
- The ecommerce and local replays assert purchase-fact and area-fact handling. Those come from the lane's Process 5 to 7, whose text does not change, and the new sentence states the same outcome those recordings already show.

What states why the rest stay valid: the leaf's proof report, with this free check and its result per recording. Each kept `meta.json` already names its `source_revision`, so the lane text it ran under is on record.

Free check (must pass per kept recording, else that recording joins the re-record list):
- List the repeat-removal rows of its review log (`FX/local/recording/review/log.md`, and `FX/ecommerce/<case>/artifacts/workspaces/website/logs/writing/write-review-copy/*.md`).
- Pass when no removed passage is a `state: known` purchase-fact sentence, legal text, an approved span or a planted area fact, and no assertion in `hooks/tests/capture-ecommerce.test.ts` or `hooks/tests/local-area-facts.test.ts` reads a repeat-removal row.
- I saw 6 to 13 lines matching repeat wording in each of these logs (grep, 2026-11-14) and did not classify them. That is the leaf's first step.

Paid capture:
- Command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website` (`FX/scripts/capture-review.ts:16-28`).
- Sessions: 2 `claude -p` parent sessions at claude-sonnet-5-5 high, with children write-review-copy and test-verify, both at claude-opus-5-5 medium (`FX/review/website/meta.json`).
- Expected cost: USD 1.25 (0.58 plus 0.67 recorded).
- Run limit: 1 invocation. The script never retries and stops at the first failure (`FX/scripts/capture-review.ts:17-20`, `:33`).
- Free observation first: the Q1 list, plus `bun test ./.claude/hooks/tests/review-copy-edit.test.ts` green.

### Rejected

- Re-record all six. About USD 1.25 for review/website, about USD 1.6 to 1.7 for each of 4 ecommerce runs (each run is prep, write and review, `FX/ecommerce/*/meta.json`), and at least USD 3 for local from S4 (`FX/local/README.md:51`, `FX/local/recording/meta.json`). With Q1 that is about USD 15, the whole N1 cap, for recordings whose criteria the sentence does not touch.
- Re-record none. The website review replay asserts a repeat plant, and the repeat rule changed.
- Reuse all with no check. The standing design says an input with unknown effect is investigated, and the logs show the effect is real.

### Evidence

- `read`, 2026-11-14: `FX/review/website/meta.json`; `FX/review/website/log.md:16-39`; `FX/review-plants.ts:87-120`; `FX/scripts/capture-review.ts:1-36`; `FX/ecommerce/README.md:12-23`; `FX/local/README.md:35-51`; session costs in the four ecommerce `meta.json` files and `FX/local/recording/meta.json`.
- `not observed`: the classification of repeat rows in the local and ecommerce logs; whether `--lanes website` on `record` leaves the other three lane folders byte-identical.

### Pitfalls

- P2.1 "Record facts that page must state" does not say which facts a page must state. The $145 price row above is the case: under the new sentence the reviewer may keep it on both pages or still remove one. The re-recorded website review can therefore differ from today's log in ways the plant checks do not cover. Removed by the leaf reading the new log's repeat rows against the sentence before committing the recording. This also goes back to sibling-owner as a wording question.
- P2.2 The planted parking line is record-sourced and repeated inside one page. If the reviewer reads the new sentence as exempting it, `at_most_once` fails. That would be a real finding about the sentence, not a recording fault. The sentence should say it concerns repeats across pages. Removed by fixing the wording before the paid run.
- P2.3 `capture-review.ts --case record` also records the lane's verify session (`FX/scripts/capture-review.ts:16-18`). It is part of the command, so the grant must name 2 sessions.

### Question I would add

- Does the leaf treat a kept recording whose free check fails as in scope (re-record inside the grant) or as a stop? I would put a ceiling in the grant: at most 2 more ecommerce variant runs, else stop and ask.

## Q3. What `website-rewrite.test.ts:237` asserts after the change

### Pick

Keep the test and split its two halves by what each can still show.

- The recorded half stays as is: the `batch-lane create after rewrite` step in `scripts.json` printed nothing (`hooks/tests/website-rewrite.test.ts:238-241`). The driver keeps running that step right after the writer sync and before the review (`FX/scripts/capture-website.ts:797-801`). It still proves what it proved before: a rewrite leaves no unit for a plain `create` to pick up.
- The real-`create` half (`:242-243`) runs on the recorded final pages (`:197-198`, `:203`). After the change those pages include the review's edits. It asserts: exit 0, and the emitted unit ids equal the selected units whose page changed between the pre-review and post-review snapshots. No untouched unit is ever emitted.

Reason: the second half then pins the accepted cost from sibling-owner Taken Q2 (the writer record is stale for edited pages) instead of hiding it. It is exact on a fixed recording, and it holds whether the reviewer edited one page, both or none.

Cost: the driver writes the two snapshots it already needs for Q1. One changed assertion and a changed test name.

### Rejected

- Keep "a real create emits nothing". It fails as soon as the recorded review edited a page, which the Q1 plant guarantees.
- Delete the real-`create` half. It drops the only replay check that untouched pages are not re-emitted after a rewrite walk.
- Assert only "no untouched unit is emitted". It passes if `create` emits nothing at all for an edited page, which would mean the stale-record behavior changed without anyone noticing.
- Move the driver's `create` step to after the review. Then the recorded half loses its meaning, since a non-empty result would be expected.

### Evidence

- `read`, 2026-11-14: `hooks/tests/website-rewrite.test.ts:186-205`, `:237-244`; `FX/scripts/capture-website.ts:797-801`; `skills/_shared/scripts/unit-outcomes.ts:633-637`, `:714-731`; A's K1 proof (edit then sync gives `pending`).
- `not observed`: that a real `create` on a state with one review-edited page emits exactly that unit. A's K1 observed the sync side, not `create`.

### Pitfalls

- P3.1 `create` emits handoffs per batch, not per unit. The assertion must compare unit ids from `work.items`, as `:221-225` does for rewrite, not handoff counts.
- P3.2 The plant also changes the selected page. The "changed by the review" set must be computed from the snapshot taken after the plant and the one taken after the review. A page changed only by the plant is still stale against its writer record, so the simpler and correct set is "pages whose bytes differ from the post-writer-sync snapshot". Use that one.
- P3.3 The temp project must carry the recorded outcome store with the pages. It does today, since the current assertion passes on the copied content dir (`:198`).

### Key part needing a real observation

- Real `create` after a byte edit to one complete unit emits that unit only. Smallest call: in the temp fixture of `hooks/tests/batch-lane-rewrite.test.ts`, append one byte to a complete page and run `batch-lane.ts create` with the fixture's arguments. Free.

### Question I would add

- None.
