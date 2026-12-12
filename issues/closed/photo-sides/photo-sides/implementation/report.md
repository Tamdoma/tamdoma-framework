# Implementation report: photo-sides

Mode: inline (config `implement: inline`), slot A implemented directly, no workers.

Base: `aeea01d5023987b1b1029787079bda73d999b634` (origin/main at every refresh; no refresh moved the branch, so there are no prior/new base or head pairs to record beyond base unchanged, head `76c5e986eb` at first refresh and `2e5b4234a46ecdc4b8ec6cf44414ff2e1e879880` at the last).
Committed head: `8fabc92794d4fc326f12b61665b5244b72b6af24` (trailer-only empty commit citing both test paths in the final trailer block, tree identical to `2e5b4234a4`; `b201a4901b` feat bump + `2e5b4234a4` test-growth reason file on the planning commit `76c5e986eb`).

## Changed files

- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `PHOTO_RELEVANCE_RULE_VERSION` 1.3.0 -> 1.4.0; rule text fails a visible hand or foot on the wrong side of the body, and before a pass looks at the whole image to count each person's limbs and find each hand's and foot's side from the limb it joins, then crops and counts digits (criteria 1, 4).
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — verbatim rule copy and version 1.4.0; crop bullet gains the whole-image order then digit counting; step 3 generation plan: a subject showing bare hands or feet asks for both, with toes or fingers toward the camera and big toes inside (criteria 1, 3).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — verbatim rule copy and version 1.4.0 in field text and example JSON; crop paragraph gains the same order; `shows` field description names limb count and each visible hand's and foot's side and digit count, and the first example verdict's `shows` line does so ("2 arms visible; a gloved right hand with 5 fingers holding a handheld laser, no feet visible") (criteria 1, 2).
- `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` — `verdict()` default `rule_version` 1.4.0 with the constant; photo-carry recording case rebinds only `rule_version` and `input_key` to the current rule at replay per plan G5 (recording stays at 1.3.0, model fields unchanged). Test-Change trailer on `b201a4901b`.
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/08-review/prior-review.json` — `photos[0].rule_version` 1.4.0 with the constant, no other byte changes (`seedPriorReview` rebinds `input_key`). Test-Change trailer on `b201a4901b`.
- `.claude/test-growth/photo-sides.md` — census reason for the +9 test lines from the G5 rebind, no new case or file.

No product code beyond the version constant: criterion 4 needs none, the carry key already hashes the rule identity.

## Criterion proofs (on the tree of head `2e5b4234a4…`, unchanged in `8fabc92794…`)

F1. Criterion 1, recorded run: `bun .claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts --check-subroutines` via `akrogon run-check --name photo-rule-14` — exit 0, `OK rendered-satellite-review`, `OK photo-gate`. Log: `implementation/check-photo-rule-14-1796933212872-2499559.log`.

F2. Criterion 4, kept test step: `bun test ./.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` via `akrogon run-check --name photo-carry` — 31 pass, 0 fail, including "a prior verdict keyed under rule 1.3.0 is judged again, not carried" (red at planning, green after the bump) and the rebound photo-carry recording case. Log: `implementation/check-photo-carry-1796933213264-2499660.log`. An earlier unrebound run of the same file failed only on the recording's stale `input_key` (expected the 1.4.0 seeded key, got the 1.3.0 recorded key), which is the G5 trigger; log: `implementation/check-photo-carry-1796933122890-2488868.log`.

F3. Criterion 2, reading evidence (plan form: no run, no script): `rendered-satellite-review.md` Photos paragraph says `shows` names "the limb count and each visible hand's and foot's side and digit count", and the first example verdict's `shows` line above does so. Rerun trigger per plan: that file edited again in this leaf — it was edited before this reading.

F4. Criterion 3, reading evidence (plan form): `photo-gate.md` step 3 generation-plan text carries the framing sentence quoted under Changed files. Rerun trigger per plan: that file edited again in this leaf — it was edited before this reading.

## Other commands

- `bun test ./.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts` via run-check (head `b201a4901b…` tree, identical code inputs) — 13 pass. Log: `implementation/check-photo-verdicts-1796933145660-2491851.log`.
- `bun test --timeout=120000 ./.claude/hooks/tests/satellite-review-spine.test.ts` via run-check — 3 pass; spine stage 3 replay needed no rebind (distinct-15 only). Log: `implementation/check-spine-1796933139174-2490852.log`.
- `akrogon verify` on `b201a4901b…` — red on `cheap`: `check:test-census` (+9 lines since base, no reason file). Log: `implementation/check-cheap-1796933176707-2493929.log`.
- `akrogon verify` on head `2e5b4234a4…` — green, `verify cheap: 0`. Log: `implementation/check-cheap-1796933208151-2498277.log`.

No command was sized minutes, hours or unknown; every run above finished in seconds, so no wall times are recorded. No slow run, no paid launch, no blocked check, no advisory checks configured.

## Known limitations

- How often the new rule words catch a wrong side is unproven by design (design): photo judging is the reviewer's choice, no paid call was made and no expected judgment is pinned.
- Recordings stay at 1.3.0 per design; only the photo-carry recording case needed the G5 mechanical rebind. The nav-wrap recording case and spine stage 3 replay passed without rebinding.
