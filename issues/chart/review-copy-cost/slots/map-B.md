# Map B: review-copy-cost (#729)

Slot B, 2026-11-19. Paths are relative to the framework repo on main unless marked `consumer:` (Buffalo Exterminators, read only) or `T:` (the consumer's Sonnet reviewer transcript, `/home/ivan/.claude/projects/-home-ivan-Work-personal-Net-Reach-Consulting-Buffalo-Exterminators/3b1c7061-d985-437f-a0c4-53da791f3c4e/subagents/agent-a161a4d041fb361ff.jsonl`, entry numbers). Evidence tier is "code on main" unless stated.

## Summary

#729 is a bundle of seven outcomes. Four change model-facing input and need a re-record grant. Three are deterministic and can be handed today, one of them after the #734 leaf.

The main disagreement with the consumer patch: its `repeated-passage` check is a similarity score used as a verify gate with no named source (12 words, 5-word runs, half shared). Standing design forbids that without the operator's words, and the brief says the consumer operator's choice is evidence, not a lock. The consumer's own run shows the harm: the gate forced true credential lines to be cut or contorted (Observation 5) and still missed the worst repeat (Observation 4). I map it as script evidence that the verify model decides on (signpost 3a names this exact case).

## 1. Leaves

| code | outcome | kind | files on main | blocked by |
|---|---|---|---|---|
| L1 | Recorded-session tests check each recording against its recorded pin, and the hand-copied live-pin tests are gone | deterministic | `.claude/hooks/tests/skill-effort-pins.test.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/hooks/tests/client-voice-spine.test.ts`, `.claude/hooks/tests/local-area-facts.test.ts` | #734 leaf (shares `skill-effort-pins.test.ts`) |
| L2 | write-review-copy runs on claude-sonnet-5-5/high with a pin record | model-facing (pin) | `.claude/skills/write-review-copy/SKILL.md:7-8`, new `.claude/skills/write-review-copy/pin-record.md`, `.claude/workflow/scripts/contracts-verify.ts:463,496` | L1, #734 leaf (shares `contracts-verify.ts`) |
| L3 | The website review reviews each page once, sends a page's fixes in one message, and does not read other pages for repeats | model-facing (skill text) | `.claude/skills/write-review-copy/SKILL.md:121-126`, `subroutines/lanes/website.md:17-21`, `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts:115-121`, re-recorded `fixtures/client-voice-spine/review/website/` | L2 (so the one re-record runs at the final pin) |
| L4 | `check-writing-pages.ts` prints cross-page repeat evidence without changing its findings or exit code | deterministic | new `.claude/skills/test-verify/scripts/repeated-passage-core.ts`, `.claude/skills/test-verify/scripts/check-writing-pages.ts:10,112-127`, `.claude/hooks/tests/check-writing-pages.test.ts` | none |
| L5 | Writing verify decides which evidenced repeats are defects, and the writer cuts or folds them | model-facing (verify and repair text) | `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md:55-75`, `.claude/skills/write-content/subroutines/targeted/violations.md:53-56`, re-recorded verify case | L4 |
| L6 | A review edit does not leave the writer's unit outcome non-current | deterministic | `.claude/skills/_shared/scripts/unit-outcomes.ts:647-652,722-724`, `.claude/skills/write-review-copy/scripts/check-review-edit.ts`, `.claude/workflow/orchestrator/parallel.md:114` | charting probe PR1 |
| L7 | A dispatched skill child cannot launch agents its `tools:` line does not list | deterministic | `.claude/hooks/pretool/pretool-skill.ts` (plan locates the exact check) | charting probe PR2 |

Notes:

- L3 holds two seed items (M3 batched edits, M4 no cross-page hunt). They share every recording, so splitting them buys a second paid run and nothing else.
- L1 before L2: on main a pin move turns three tests red, `client-voice-spine.test.ts:1875-1877`, `local-area-facts.test.ts:63` and `test-satellite-network-blueprint.ts:463,467-476`.
- Not leaves here (section 4): Observation 3, the § 7 link-table line, the #722 and #710 hunks, `factNames`, package.json.

## 2. Forks

### F1. Who decides a cross-page repeat is a defect

- O1: script gate, as the consumer runs it. Every sentence of 12+ words sharing half its 5-word runs fails verify.
- O2: script evidence, verify model decides, writer repairs (L4 + L5).
- O3: no check. The review stops hunting and the writer rule from the waiting #722 leaf is the only guard.

Pick O2. Reasons:

- Standing design, script-check line: a similarity score never stands in for a model's choice without the operator's words for this outcome or an outside standard, and under autopilot the door's pick does not supply one. O1 has no such source.
- O1's measured harm: credential, licensing and warranty lines were most of the 127 findings, rewording converged on the same short form and was flagged again (INTAKE Observation 5). Its floor and table skip missed the 25-row repeated link line (INTAKE Observation 4).
- O2 keeps what worked in the consumer run: the script finds candidates cheaply, the writer fixes through the existing `repairs_with: write-batch` loop (`.claude/workspaces/website/blueprints/local-business-website.md:77-82`), 127 to 8 to 0 in two rounds.
- With O2 the thresholds are evidence tuning, so they need no source. The verify model can pass a credential line and flag a short table line, which removes the allowlist question in the seed's last paragraph.

Cost: one verify re-record. Risk of O2: the verify model's decision can vary between rounds. The existing repair round bound stops a loop. Risk of O3: batch workers cannot see other batches, so repeats across batches ship unseen.

O1 becomes valid only if the operator states the gate and its numbers as his decision for the framework. That is a question for the operator, not an autopilot pick.

### F2. Reviewer pin

- O1: move to claude-sonnet-5-5/high now (L2).
- O2: keep claude-opus-5-5/medium, land the process change only.

Pick O1. Evidence (operator material and consumer run, INTAKE table): 128 edits on 90 pages, 8 spot-checked record edits all backed, about $16 against $33 at Opus prices for the same process. Caveat from the seed: Sonnet reviewed pages Opus had already cleaned, so quality on fresh pages is unproven. The model choice is read, not tested, and buys no paid call by itself (standing design).

Details the leaf must settle:

- Basis. `AssignmentBasis` on main allows dated operator kinds or `paired_check` with a record file (`contracts-verify.ts:424-428`, check at `:675-681`). `paired_check` plus `pin-record.md` passes today. The consumer's consultant called the label wrong for a live-run decision. A new basis kind is a new abstraction for one entry, so keep `paired_check` and let the record say what the basis was.
- Record path. Both `.claude/skills/<skill>/pin-record.md` (`contracts-verify.ts:460-461`) and `.claude/workflow/effort-pins/<skill>.md` (`:448,456`) exist. Pick the skill folder, as the consumer has it, so the consumer's next update shows no difference there.
- The frozen list entry `OPERATOR_2026_10_07['write-review-copy']` (`contracts-verify.ts:496`) goes with the oracle line, or `unknown-operator-basis` logic (`:670-674`) has a dead row.

Could break later: landing, pitch and satellite reviews also move to Sonnet with no recording at that pin (see F3).

### F3. Where the batched-edit line sits, and how many recordings are re-recorded

Every review recording on main is Opus/medium: `fixtures/client-voice-spine/review/{website,landing,pitch,satellite}/meta.json:7-8`, `local/recording/meta.json` (s6-review) and the review session in `website/rewrite/meta.json:187-188`.

- O1: line in `SKILL.md` Step 4. All lanes get it. By the recorded-output rule all six review recordings are stale.
- O2: line in `lanes/website.md`. Only website-lane review sessions change input (three recordings).
- O3: O2 plus re-record only `review/website`, and state the other two website-lane sessions as unproven at the new text.

Pick O2, with `review/website` as the required re-record and the plan deciding whether `website/rewrite` and `local/recording` can re-record one session (probe PR3). Reason: the cost was measured on the website lane only, and the lane file already overrides Step 4 (`website.md:20`). For the pin (L2), follow the #734 pattern under signpost 7a: recordings stay at their recorded pin, L1's tests check them there, and the leaf states that no landing, pitch or satellite review is recorded at Sonnet/high.

Could invite later: someone measures the same one-Edit-per-message cost on the satellite lane and moves the line up to Step 4.

### F4. Pin-test removals

- O1: remove the duplicates as the consumer did.
- O2: only edit the values the pin move breaks.
- O3: keep everything and re-record instead.

Pick O1, as leaf L1, judged as a batch (standing design: delete a duplicate only after naming the test that still catches the bug, and a test never keeps a hand-copied list of another file's entries).

| removed | why it is a duplicate or false expectation | what still catches the bug |
|---|---|---|
| `skill-effort-pins.test.ts:19-154` (two fixture rejections, `live pins match the effort oracle`, scan test) | re-implements the oracle comparison and hand-copies the slot and unpinned lists (`:107-143`) | `collectEffortOracleFindings` (`contracts-verify.ts:559-683`) run by `contracts:verify`, with its own red cases in `contracts-verify.test.ts:232-274` |
| `validateV2SkillPins` and helpers (`test-satellite-network-blueprint.ts:361-362,457-476,788`) | hand-copied pin lines per skill (`:461-465`) | same |
| `declaredPin` expectations in `client-voice-spine.test.ts:1770,1877,2013,2026,2468` and `local-area-facts.test.ts:63` | a recording is compared to today's pin, which is false after any pin move | the `tierCheck` at the recorded pin on the next line of each test, and `website-rewrite.test.ts:33,148` which already does this |

Kept: the slot byte-identity test (`skill-effort-pins.test.ts:155-187`) and whatever the #734 leaf sets there (slot count 11). The capture scripts keep `declaredPin` (`capture-review.ts:480,560`), since a new recording must be made at the live pin.

Could break: nothing the oracle does not already catch. O2 leaves the hand-copied lists to break on the next pin move.

### F5. Review edits and writer outcome records (Observation 1)

- O1: at review exit a script writes a superseding outcome for each unit whose page the review changed and whose inputs are still current.
- O2: off route. Main already documents the stale record as expected (`parallel.md:114`), and the gate closes on `--gate-handoff`, not the manifest (`parallel.md:432`).

Pick O1, gated on probe PR1. Reason: `advance-phase --manifest` refuses any non-current unit (`parallel.md:125`, `unit-outcomes.ts:742-755`), so any later re-entry into content-writing makes the writer redo pages that were only reviewed. The consumer paid for 22 units that way. Cost: a new write path in a store whose records are "never deleted, only superseded" (`unit-outcomes.ts:1-5`). Risk: a re-stamp hides a page the review damaged. `check-review-edit.ts check` already runs before the exit and must pass first.

If PR1 shows only an operator rewind reaches the refusal, O2 with one sentence in `parallel.md` is enough.

### F6. Reviewer fan-out and orphan wait loops (Observation 2)

Consumer evidence (practitioner tier): the reviewer called `Agent` 22 times with `subagent_type: general-purpose`, `model: sonnet`, `run_in_background: true` (T:64-117), although the skill lists `tools: Read, Write, Edit, Glob, Grep, Bash` (consumer `.claude/skills/write-review-copy/SKILL.md:9,13`, same on main `SKILL.md:9,13`). No hook refused it. It then started 17 background `until` loops (T:134-301), 13 waiting for 27 files when 20 existed. The host's blocked-sleep message told it to use an until-loop in the background (T:95).

- O1: one sentence in the skill: do the review in this session, start no agents and no background commands.
- O2: the pretool hook refuses an `Agent` launch from a dispatched skill child whose `tools:` line does not list it (L7).
- O3: nothing.

Pick O2. Reasons: the declared tool list is a literal contract with one right answer, the check covers every skill, and the children ran at `model: sonnet` with no effort pin, so pinned review work escaped the effort oracle. Cost: a hook change that touches every dispatched skill. Risk: a skill that launches agents today without declaring it starts failing. PR2 lists those first. O1 is the fallback if PR2 shows the hook cannot tell which skill a child runs.

## 3. Practitioner questions and pitfalls

| code | question or pitfall | what removes it |
|---|---|---|
| P1 | The website `repeated_passage` plant is a cross-page repeat across two page types (`review-plants.ts:115-121`, contact is `core`, summit is `location`). After L3 the review leaves it, and L4 would not list it either (8 words, different type). | L3 done-criterion: the plant becomes a within-page repeat before the re-record |
| P2 | `website.md:18` (comparison set for `unit_ids`) and `:21` (name the page where the passage stays) only serve the cross-page hunt. | L3 removes both. `:20` shrinks to within-page |
| P3 | The consumer diff's `website.md` hunk is based on an older file. Main has `:27` (reviews byte-identical) that the diff's base lacks. | L3 edits main's text, never applies the hunk (signpost 2a) |
| P4 | A 131-page review in one session, with fan-out refused (L7): does it fit? | Recorded fact: the Opus run did 131 pages alone (INTAKE Observation). If a size limit shows up later, the answer is the existing `unit_ids` input (`SKILL.md:39-41`) through the batch lane, a new seed |
| P5 | Evidence scope: same `page_type` only, legal and custom skipped, tables and lines under 12 words skipped. Cross-type repeats and the link-table line stay invisible. | L4 option: since evidence is not a gate, include table rows and drop the floor to the plan's choice. The deciding model filters. Model's recorded choice in the verify log |
| P6 | Reworded credential lines converge and get listed again. | L5: the repair item says cut the passage or fold the fact into a sentence only this page could carry, never reword. The verify model may pass a fact line |
| P7 | Other readers of the script's JSON. | L4 done-criterion: `findings` and exit codes are byte-identical with and without repeats. Known reader: `content-writing-coverage.md:55` |
| P8 | The verify decision needs a rule to judge against. Main's writer-brief § 4 is one line (`writer-brief.md:23-25`). The repeat rule is owned by the waiting #722 leaf (`issues/chart/writer-follows-spec/forks/town-pages.md`, correction 2a: nothing repeats across a batch except the hero CTA, link anchors and verbatim client-fact text). | L5 words the decision in `content-writing-coverage.md` and adds no writer-brief text. No blocked-by. Contract recorded for writer-follows-spec: once its § 4 lands, verify points to it |
| P9 | The consumer's `framework:update --overwrite` replaces its local gate with the evidence flow. | Operator step: tell the consumer agent before the update. No consumer edit (signpost 6a) |
| P10 | Paid capture launches were refused by this host's permission classifier (signposts N1). | Split already made: L1, L4, L6, L7 need no paid run. Operator step for L2, L3, L5 grants |
| P11 | L2 lands, then a fresh-page review on Sonnet proves weaker. | Operator's recorded choice: the seed says Opus is accepted back. The pin record names that condition |

## 4. Seed observations against main

| item | state on main | evidence |
|---|---|---|
| Cost: one Edit per message, cross-page hunt in batches of 8 | applies | `SKILL.md:121,124,126`, `website.md:17-21` |
| Reviewer pinned Opus/medium | applies | `SKILL.md:7-8`, `contracts-verify.ts:463,496` |
| Observation 1, review edits void writer outcomes | applies, documented as expected | `parallel.md:114,125`, `unit-outcomes.ts:647-652,722-724` |
| Observation 2, fan-out and orphan loops | applies. No tool-list enforcement found in `.claude/hooks/pretool/*.ts` (grep for `allowed-tools`, `tools:`: no match). No other chart owns it (grep of completion-log-stops: no match) | F6 evidence |
| Observation 3, `<synthetic>` entry gives model-mismatch | fixed | `effort-evidence.ts:293-297`, commit `38d6fe113`. #688 closed |
| Observation 4, repeated line after every link | applies, owned elsewhere. The brief text is model-written wireframe output (consumer `.spec/workspaces/website/deliverables/architecture/wireframes/buffalo-exterminators/_section-source-map/home.yaml:93`, carried to `unit-specs/homepage.yaml:485`). Framework text does not ask for it (grep "one line each" in skills: only `composition-validator.md:461,468`, unrelated) | see below |
| Observation 5, credential lines dominate and converge | applies only to the consumer's gate. Removed by F1-O2 and P6 | INTAKE Observation 5 |
| M1 repeated-passage gate | not on main. Adopted as evidence (L4, L5) | `check-writing-pages.ts:10` has four checks |
| writer-brief § 4 line (under 12 words may repeat) | not on main. Dropped: it states the gate's threshold as a writer rule. § 4 is owned by the #722 leaf | `writer-brief.md:23-25` |
| writer-brief § 7 link-table line | not on main. Owned elsewhere | `writer-brief.md:35-48` |
| M2 pin | L2 | above |
| M3, M4 | L3 | above |
| Pin-test removals | all targets still on main. L1 | F4 table |
| `agent-ledger` `factNames` sort | still unsorted (`agent-ledger.test.ts:101`). One caller compares two entries in order (`:210-211`), the rest compare one entry. No failure is recorded in the seed. Unrelated to review cost | hand to test-run-fixes or drop |
| `framework:verify:fast` removal | stale. Not in `package.json` on main, and `verify-aliases.test.ts:477-491` asserts it is gone | grep: no match |
| `--isolate` on three scripts | stale. The three script names are not in main's `package.json`. Every `bun test` call there is isolated (the one without the flag uses `--parallel=4`, `package.json:215`), enforced by `verify-aliases.test.ts:667-670` | grep |
| `website.md` hunks adding `pest_town_facts`, `serving_office`, `primary_location`, town-page lines | stale here. No `pest_town_facts` or `serving_office` anywhere in `.claude/skills` on main. Owned by the #722 leaf (its criterion 5 forbids both names) and place-pages | `issues/chart/writer-follows-spec/slots/leaf-drafts/writers-write-full-unique-pages/brief.md` Done-criteria 5 |
| `content-writing-coverage.md` "length is never a finding" | owned by the #722 leaf, same criterion 5 | same |

Observation 4 and the § 7 line: the wrong state is created by the wireframe brief, and the fix "even when a brief asks for a line each" tells the writer to override its spec, which cuts against #721 (writers write the spec). Hand it to writer-follows-spec as an accepted item, the way that chart took the `child-links` carve-out (its CHART.md Autopilot, "accepted 2026-11-19 from place-pages"). It re-records the writer under that chart's grant. The brief-side cause goes to wireframe-brief-control as a note.

## 5. Proofs

| leaf | proof | recorded or fresh |
|---|---|---|
| L1 | `bun run hooks:verify` exit 0. Deliberate break: change one recording's `meta.json` pin and see its `tierCheck` test go red. Then change the live pin of one skill in a scratch tree and see `contracts:verify` report `effort-mismatch` | existing recordings, no paid run |
| L2 | `bun run contracts:verify` ok. Empty `pin-record.md` gives `paired-check-record-empty` (`contracts-verify.ts:678-680`). The choice is read by the reviewing seat from the pin record | none. States unproven: landing, pitch, satellite reviews at Sonnet/high |
| L3 | One fresh `capture-review.ts` record of the website lane at the live pin (`capture-review.ts:17,560`), committed under `review/website/`. Mechanical criteria on the recording: no Read of a page outside the reviewed set for comparison is not checkable by script, so the reviewing seat reads the session. Checkable: existing plant expectations pass, and each page's Edit calls sit in one assistant message (a count on the recorded transcript, one right answer) | fresh, under an operator grant |
| L4 | `check-writing-pages.test.ts`: a copied sibling page lists evidence on the later page only, legal pages are not compared, findings and exit code unchanged. One deliberate break | synthetic fixtures (`fixture('lbw')` exists in that test file) |
| L5 | One fresh `capture-verify.ts` record of content-writing-verify (`capture-verify.ts:9,147`) on a fixture with one real repeat and one repeated credential line. The reviewing seat reads the verify log for the choice and reason on each. Function checks only on the repairs file: it exists, kinds are valid, the unit resolves | fresh, under an operator grant |
| L6 | Scratch-repo test in the existing unit-outcome tests: record a complete unit, edit its page through the new path, `unitStatus` stays `complete`. Edit it outside the path, it reads `pending`. Red first | synthetic |
| L7 | Pretool boundary test: an `Agent` launch from a child of a skill without `Agent` in `tools:` is refused, one from a skill that lists it is allowed. Red first | synthetic |

Charting probes:

- PR1 (for F5): in a scratch repo, does anything in the standard walk after review (a whole-manifest `batch-lane.ts sync`, or the verify repair loop) reach the non-current refusal, or only a rewind?
- PR2 (for F6): can `pretool-skill.ts` tell which skill a child session runs, and which committed recordings show a skill child calling a tool outside its `tools:` line?
- PR3 (for F3): can `capture-website.ts` and `capture-local.ts` re-record one review session inside `website/rewrite` and `local/recording`, or only the whole case?

External operations: none outside the model provider. Paid model launches: one website review record (L3) and one website verify record (L5), plus whatever PR3 adds. No consumer repo edit, no Cloudflare, ledger or DataForSEO call.

## Inputs

Read: INTAKE.md whole, forks/signposts.md, standing-design.md, the write-review-copy skill, website lane and quickref, `check-writing-pages.ts:1-140`, `content-writing-coverage.md`, `writer-brief.md`, `contracts-verify.ts:422-683`, `skill-effort-pins.test.ts`, the #734 leaf brief and design, writer-follows-spec CHART.md, its town-pages fork and the #722 leaf draft brief, `parallel.md` (grep hits), `unit-outcomes.ts` (grep hits), `review-plants.ts:86-121`, review recording `meta.json` files, `targeted/violations.md`. Consumer transcript and specs through one Explore lookup, cited lines not re-opened by me.

Not read: `batch-lane.ts` and `unit-outcomes.ts` in full, `recheck-completion.ts` beyond grep, `pretool-skill.ts`, the capture scripts beyond grep, the 20 child transcripts. F5 and F6 are lower confidence for that reason, and each carries a probe.
