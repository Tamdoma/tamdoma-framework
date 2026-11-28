# Design: photo-rule-judges-anatomy

## Binding decisions, verbatim

Copied from the chart `issues/chart/satellite-fit-checks/`. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Signposts (issues/chart/satellite-fit-checks/forks/signposts.md, Taken)

Operator reply, door t1xr, 2026-11-24, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip"

Question 1 of the printed round was the session mode (1a full autopilot), recorded in each chart's Mode record. Question 2 (2a) keeps the carried answers 1a, 3a, 4a, 5a (hook timeouts included) and 8a. Reading of the seventh answer, A's under full autopilot: the reply's seventh field "6a" sits in question 7's place, whose options are 7a and 7b, so A reads it as 7a (the page is the content lane's unit), the pattern of every other answer; other reading: a repeat of 6a leaving question 7 unanswered, which full autopilot would fill with A's pick 7a. Either reading gives 7a.

Session account: the session prioritizes fixing at the producer, fit over variety, verdicts bound to the text they read, page-level content state and reopening earlier rejections on new evidence; it gives up some visual variety between sites and pays research time on four reopened decisions.

Correction 2026-11-24 (A, after C, lost-stop-hook/slots/map-rebuttal-C.md 3): the Question list was numbered 2-7 while the printed round the operator answered numbered the same questions 3-8 with mode as 1 and the carried answers as 2. The list is renumbered to the printed round, so each reply field matches its question number; no answer changes.

### photo-plausibility (issues/chart/satellite-fit-checks/forks/photo-plausibility.md, Taken)

A's pick under full autopilot, 2026-11-24, not operator words.

1a: add one clause to `PHOTO_RELEVANCE_RULE_TEXT`: visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment) are physically possible; a malformed, missing, extra or merged body part, or an object that could not exist, fails; a real, physically possible condition within the site's subject (for example a bunion, wound, deformity or amputation) is not a defect [corrected X8, C 3.2]. Bump `PHOTO_RELEVANCE_RULE_VERSION` to 1.1.0 and every copy the drift check and the example JSON hold. No new field, record, phase, carry change or script check on `shows`. The committed rendered-review recordings that pin 1.0.0 (`photo-carry`, `nav-wrap`) are re-recorded in a paid run through `akrogon run-check` under standing 3b [corrected X7, C 3.1].

Reason: the photos come from outside any framework producer, so the only fix is the judge rule both existing judges read (4a); the carry key already re-judges on a rule change (6a holds); scope stays on #869.

Binding avoidance: the real-condition sentence prevents false fails on medical pages; the bump edits every pinned copy; re-judging live networks on their next review is existing carry behavior, no migration code.

Rejected: 1b also fix "spa" and the home clause (no report names them; recorded only); 1c generation-lane prompt line (P2/P3 show prompts cannot guarantee; the reported photos never used that lane).

Standing dissent: B on 1b, C on 1c.

### Final-shape check 2026-11-24 (slots/final-check-B.md, slots/final-check-C.md), A's pick

- X8 (B) and C 3.2 accepted: the exception ties to the site's subject, not the page, and requires the condition itself to be physically possible, so a malformed wound still fails.
- X7 (B), C 3.1 accepted. Tier better-than-training, framework main 5351fc6f3f, 2026-11-24. `grep rule_version 1.0.0` under `hooks/tests/fixtures/unit-outcome/rendered-review/`: `photo-carry/recording` (3 files), `photo-carry/case/.../prior-review.json`, `nav-wrap/recording`. Tests pinning 1.0.0: `photo-verdicts`, `package-audit`, `all-kind-review`, `photo-relevance-rule` `.test.ts`. The prior review in `photo-carry/case` stays at 1.0.0 if the case proves a rule-change re-judge.
- Tier better-than-training, framework main 5351fc6f3f, 2026-11-24. Charting observation: `bun test photo-relevance-rule photo-carry photo-verdicts` 46 pass, 0 fail.

Exclusions: the chart's other forks (of contact-profiles, hover-contrast, photo-plausibility and motif-fit, every one but this leaf's) bind their own leaves only; this leaf takes none of their mechanisms.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the rule text and version have one literal contract and the drift check proves the copies agree. The judgment itself is a model choice: the judges decide, on the photo and the rule, and record the verdict and reason in the photo verdict entries; it gets no expected-value test and buys no paid call by itself. The re-records are forced by the rule text being a model-facing input of committed recordings (lifecycle-rules' fresh-call trigger), not by a wish to prove the choice.

## Held disagreements

- not a decision, the decision stands. Against forks/photo-plausibility.md Taken 1a. B: fix "spa" and the two-way home clause in the same bump, since the bump cost is paid anyway. C: add an anatomy line to the generation lane's prompt constraints. State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/satellite-review-records.ts` (`PHOTO_RELEVANCE_RULE_TEXT`, `PHOTO_RELEVANCE_RULE_VERSION`), the stated copies in `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` and `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (with its example JSON), `.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts` (adds the example-version comparison), the literal `rule_version: '1.0.0'` in `all-kind-review.test.ts`, `photo-carry.test.ts` and `run-fixtures.ts` under `.claude/skills/test-audit-satellite-network/test/` (`photo-verdicts.test.ts` reads the constant), the photo-carry case prior verdict `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/08-review/prior-review.json` (its `rule_version` moves to 1.1.0; `rendered-review-case.ts` `seedPriorReview` already rebinds `input_key` to the current `photoInputKey`), and the re-recorded `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/` and `nav-wrap/recording/`.

Interfaces: unchanged record shapes; only the rule text and version move.

Exclusions: no new field, record, phase or script check on `shows`; the carry key formula (`photoKeyInputs`) is unchanged; `photo-generate.ts` prompts are unchanged; the "spa" and home-clause wording stays (Off route). The `stub` and `distinct-15` cases are re-recorded only if they pin the rule (the chart found no 1.0.0 in them).

State changes and consumers: every live network re-judges its photos on its next scheduled review, through the existing carry key; no migration code. `prepare-rendered-review.ts` folds the rule identity into `requirements_fingerprint`, so a resumed review request restarts. Open for the plan: whether any committed placement-judge (`photo-gate.md`) recording exists; the chart found none pinning the rule.
