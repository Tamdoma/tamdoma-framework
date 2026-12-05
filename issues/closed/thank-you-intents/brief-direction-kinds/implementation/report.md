# Implementation report: brief-direction-kinds

## Base and head

- Planning base: `126cf64723`; planning head: `2f322db088` (red-first criterion tests).
- Implement refresh: rebased onto origin/main — prior base `126cf64723`, new base `a565da8da1` (7 commits including `14c747fb8f` rewriting prepare-briefs cover-all expectations), rebase clean, head after rebase `f9bc3809fb`.
- Committed head: `4cb5d8086b` (product implementation).
- Serial-solo run: the plan holds one wave of one unit; A implemented with no workers.

## Changed files and reasons

Product (the one exported set and its consumers, D1-D4):
- `.claude/skills/write-satellite-content/scripts/editorial-direction.ts` — exported `NO_DIRECTION_KINDS: ReadonlySet<string>` = `{dilutor_choice, contact, thank_you}` beside the schema.
- `.claude/skills/write-satellite-content/scripts/page-brief.ts` — the direction splice skip tests the set instead of only `dilutor_choice`; contact/thank_you briefs carry no `direction` key.
- `.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts` — the missing-entry loop skips set kinds; the cross-site collision loop skips set keys.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `projectDirectionPages` filters set kinds in the sitemap seed and the resolution loop.

Instructions (D6):
- `subroutines/phases/prep.md` — the `section_intents` sentence gains "except contact, thank_you and dilutor_choice, which take no intents".
- `subroutines/targeted/page-kind-thank_you.md` and `page-kind-contact.md` — dropped the `direction.section_intents` splice line and the precedence sentence; forbidden-claim paragraphs untouched.
- `kit/quickref.md` — Writing brief: "Briefs of the contact, thank_you and dilutor_choice kinds carry no `direction`; their page-kind rule fixes what they say."
- `verification-gates.json` — `editorial-direction-complete` description names the three kinds.
- `write-review-copy/subroutines/lanes/satellite.md` — the lane names the three kinds as carrying no direction.
- `subroutines/targeted/repair-paragraphs.md` — repair-prose sentence names the three kinds.

Test-side (in the product commit per plan D7):
- `test/direction-fixture.ts` — `writeDirectionForSite` filters the set from the kinds it covers (the fixture plays prep's direction step); `Test-Change` trailer on the commit.
- `test/fixtures/page-brief-baseline/site-1/contact.json`, `site-3/contact.json` — regenerated through the unchanged `writeBaselineNetwork` + `prepareBriefsMain` procedure in a fresh tmp repo; the diff is exactly the removed `direction` block in each file (11 lines each), no other file changed. `Test-Change` trailers on the commit.

## Proof results

All on committed head `4cb5d8086b` unless noted, green:

| Proof | Command | Artifact | Result |
|---|---|---|---|
| C1 gate | `bun test ./.claude/skills/write-satellite-content/test/direction-gate.test.ts -t 'direction without contact or thank_you intents passes the gate'` | implementation/check-c1-gate-1796301237823-2334158.log | exit 0 |
| C1 prep | `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'contact and thank_you briefs carry no direction key'` | implementation/check-c1-prep-1796301245076-2334585.log | exit 0 |
| C2 | `bun test ... direction-gate.test.ts -t 'legacy stored contact and thank_you intents identical'` | implementation/check-c2-gate-1796301245801-2334714.log | exit 0 |
| C3 | `bun test ... direction-gate.test.ts -t 'a fact every non-skipped page carries'` | implementation/check-c3-gate-1796301249482-2335242.log | exit 0 |
| C4 agreement | `bun test ... direction-instructions.test.ts -t 'direction-skip kind set'` | implementation/check-c4-instructions-1796302075167-2829113.log | exit 0 |
| C4 file | `bun test ... direction-instructions.test.ts` | implementation/check-c4-file-1796302072108-2828604.log | exit 0, 36 pass |
| Full suite | `bun run test:satellite-content` | implementation/check-full-suite-final-1796302241305-2855175.log | exit 0, 1010 pass 0 fail |
| Typecheck | `bun run skills:typecheck` | direct run | exit 0 |
| Verify | `akrogon verify` | implementation/check-setup-1796303061552-2916800.log, check-cheap-1796303084053-2916800.log | "verify leaf 4cb5d8086b...: green" |

Mid-pass failures, all resolved in the pass:
- First C4 run after the script edits (pre-docs): red on the three doc tests — implementation/check-c4-instructions-1796301249695-2335467.log. Fixed by the D6 doc edits.
- quickref and satellite.md sentences originally capitalized "Contact" at sentence start, failing the lowercase kind-name pin; reworded to "Briefs of the contact, thank_you and dilutor_choice kinds...".
- Full-suite sweep before baseline regeneration: 1 red, the byte baseline on `site-1/contact.json` — implementation/check-sweep-full-suite-1796302114553-2829873.log; the planned false expectation, fixed by regeneration. No other test red: the sweep found no sibling expectation on the direction block.
- Two `akrogon run-check` invocations timed out with zero output while the parallel leaf `withdrawn-dilutor-drop`'s workers held the install lock region; the same command completed in 50ms on retry and on every later run. No cleanup needed — the timed-out invocations never started their capture.

Wall time for minute-sized commands: `akrogon verify` about 14 minutes (fresh checkout, install, suite); `test:satellite-content` 33 s each run.

## Deliberate-break standing evidence

Carried from planning (base reds and violation demos, recorded in plan.md `## Criterion proofs`): the base itself commits each violation — gate refusal `section_intents/contact` (check-c1-gate-base log), collision of identical legacy contact/thank_you lists (check-c2-gate-base), `DIRECTION_UNLANDABLE_FACT` (check-c3-gate-base), absent exported set reding all four agreement pins (check-c4-instructions-base). Violation demos K1-K6 ran the deliberate product breaks and recorded each red (logs in implementation/).

## Known limitations

- The resolution-loop leg of D4 (a `new_article` idea authoring a contact/thank_you page) has no dedicated case: no fixture authors such an idea, and the projection consumer reads only the merged map, which the seed-filter proof covers. Recorded in plan.md C3.
- No paid, live or browser stage in this leaf; no recording or paid budget applies.

## Phase move

`akrogon verify` green on `4cb5d8086b`; the pass ends with `akrogon phase brief-direction-kinds check.review --slot A`.

## check.fix repair — 2026-12-03

Review input: `review-B.md` initial entry holds F1 (prose/line-layout proxies in the criterion-4 instruction tests) and F2 (prep.md's unscoped landability sentence). B repaired F2 itself in `468a433f0e` (pre-rebase; post-rebase `5697858676`) and handed F1 to A. A's own review held no Fixes; N1 receives no repair.

Refresh: main moved during the pass — prior base `a565da8da1`, new base `5636562035`; branch rebased clean (4 commits replayed, no conflicts, no expectation changed). Prior reviewed base `a565da8da1`, prior reviewed head `4cb5d8086b`; handed-off base `5636562035`, handed-off head `2e5cdb890fc8287b2b5e35ee49cb847cf36c5ef2`. Pre-rebase repair commit `17d07608c3` became `2e5cdb890f` after replay (same tree content for the leaf files).

F1 repair (before head `468a433f0e`, after commit `2e5cdb890f` on the rebased branch): removed the two sourceless proxies from the leaf's new agreement tests in `test/direction-instructions.test.ts` —
- the prep-step test's `no intents` phrase anchor, the physical line-window scan and the non-set-kind exactness loop (prose wording plus line layout deciding pass/fail);
- the page-kind test's `/sent, delivered, stored, read or answered/` prose-sequence assertion.

Cited output for the removal: review-B.md's F1 entry, which names the choice the steps replaced (whether the instructions exclude exactly the exported kinds and preserve the forbidden-claim rule) and the standing-design model-choice line; plus this report's own mid-pass record that the sentence-initial valid wording "Contact, thank_you and dilutor_choice briefs..." had to be contorted into lowercase and rephrased solely to satisfy the literal pins — a valid rewording failing the suite. Kept fixed-reference and function pins unchanged: the exported set's exact membership, each kind name's presence in the prep step, the direction-key absence in the two kind files, and the name-presence checks on quickref, the gate description, the lane and repair-paragraphs. No keyword or similarity replacement added. The writer's C4 agreement judgment replacing the proxies is recorded in `plan.md` `## Implementation notes` dated 2026-12-03 on head `468a433f0e` with its reason and the seven inspected surfaces.

Proof after repair, all on committed heads, green:
- `implementation/check-repair-f1-c4-1796304019286-3440568.log` — full `direction-instructions.test.ts`, 36 pass, on pre-rebase `17d07608c3`.
- `implementation/check-repair-f1-agreement-1796304019443-3440694.log` — the agreement describe, 4 pass, same head.
- `implementation/check-repair-f1-c4-head-1796304050796-3442131.log` — full file rerun on rebased `2e5cdb890f`, 36 pass.
- `akrogon verify` on `2e5cdb890f`: "verify leaf 2e5cdb890f...: green", kept logs `implementation/check-setup`/`check-cheap-1796304072093-3442288.log`. The cheap run includes the whole satellite suite.

C1-C3 proofs stand from the initial pass: the rebase replayed the leaf's product commits unchanged (range shows the same diff), the two new main commits touch identity planner pool text and its fixture, outside every file the C1-C3 tests exercise, and the verify cheap receipt covers the full suite on the final head. No paid or live run in this pass. Docs affected: none beyond the test file and plan notes — the removed assertions tested no doc that names them.

Pass ends with `akrogon phase brief-direction-kinds check.review --slot A`.
