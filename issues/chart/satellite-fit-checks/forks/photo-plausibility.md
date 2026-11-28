# Photo rule judges anatomy and physical plausibility (#869)

## Question

Q1. What changes in the one photo rule so a photo with impossible anatomy or objects fails at placement and rendered review?

### Carries

- Signposts 4a, 6a (a verdict holds only for the exact text it read), 2a; standing design model-choice line; N1 declined (no client photos as fixtures).
- `issues/chart/photo-verdict/forks/reuse-key.md` (#616) carry key; `issues/chart/image-generation-lane/forks/producer-shape.md` P2/P3.

## Findings

- Merged notes: slots/map-merged.md (M9-M12, fork 3). Rebuttals: none on this fork.
- Tier better-than-training, main 5351fc6f3f, 2026-11-24: `satellite-review-records.ts` `PHOTO_RELEVANCE_RULE_TEXT` 1.0.0 judges topic, setting and claims; stated verbatim in `photo-gate.md` and `rendered-satellite-review.md`, drift refused by `check-photo-relevance-rule.ts`; `photoKeyInputs` hashes rule text and version, `verify-rendered-review.ts` refuses old `rule_version` (B,C); example JSON in `rendered-satellite-review.md` carries `"rule_version": "1.0.0"` outside the drift check (B P12); committed `unit-outcome/rendered-review` cases and tests pin 1.0.0 (B,C).
- Earlier wording defects left for bump cost (`independent-fixes/forks/homepage-photo-subjects.md`): "spa", the two-way home clause, "setting" vs equipment close-ups (B).
- Pitfalls: medical niches show real abnormal anatomy (B P9); catch rate unproven without client photos (B P10, C); every live network re-judges on its next review (A, B G5).

## Taken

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

## Charting proofs

Budget: n=2 paid launches, m=0.5 USD each (`--max-budget-usd 0.5`), reason: the leaf re-records `photo-carry` and `nav-wrap` through `run-unit-outcome-proof.ts --kind rendered-review`, whose parent and child pins need a launch observation before a brief names that paid run. Logs in `direct/`.

- 2026-11-24, free: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case --dry-run`, framework 5351fc6f3f: exit 0, prints argv `claude -p --output-format json --model claude-sonnet-5-5 --effort low ... "meta-batch-slot-1" ... --allowedTools Skill`. Limits: argument and handoff build only.
- 2026-11-24, paid: `akrogon run-check --name fit-review-parent-launch --holder <chart>/direct -- claude -p --output-format json --model claude-sonnet-5-5 --effort low "Reply with the single word ok. Use no tools." --max-budget-usd 0.5 --allowedTools Skill`: exit 0, is_error false, result ok, claude-sonnet-5-5 only, 0.087 USD. Limits: parent launch only.
- 2026-11-24, paid: `akrogon run-check --name fit-review-child-launch --holder <chart>/direct -- claude -p --output-format json --model claude-opus-5-5 --effort medium "Reply with the single word ok. Use no tools." --max-budget-usd 0.5` (the `meta-batch-slot-1` opus group pin recorded in `nav-wrap/recording/evidence.json`): exit 0, is_error false, result ok, claude-opus-5-5 only, 0.175 USD. Limits: a top-level launch at the child's model and effort, not a Skill-dispatched child or a full capture, its cost or wall time.

- Leaf review (slots/leaf-review-B.md V9-V12, slots/leaf-review-C.md 3) accepted, A's picks: the photo-carry case prior verdict moves to 1.1.0 (`seedPriorReview` already rebinds `input_key`), so the re-record still proves a carry; the drift check also compares the example JSON's `rule_version`; the two re-records run one after another on the shared `CONSUMER_ROOT`; owned tests corrected (`all-kind-review`, `photo-carry`, `run-fixtures`).
