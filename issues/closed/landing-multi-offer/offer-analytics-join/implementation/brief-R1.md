# Brief R1: diff shared-trigger resolution (B-F3)

## 1. Goal

Repair review finding B-F3 per plan repair note R3: the offer-import diff must accept a correct second-offer import whose tag references a retained shared trigger.

## 2. Numbered acceptance criteria

1. Reproduction now passes: build the additive after-state from `fixtures/offer-import/serialize-shared-ref-reuse/` (after = before arrays + import arrays per kind, exactly as the finding) and `verify-offer-import.js --before/--after/--import/--slug offer-b` exits 0. (Today it exits 1 with `OFFER_IMPORT_PLANNED_MISMATCH: tag "GA4 - page_view - offer-b" differs from its planned import-file definition` — show this red first with `git stash` or a pre-edit run.)
2. Import-side tag trigger references (`firingTriggerId`, `blockingTriggerId`) resolve against emitted import triggers first, before-export triggers second; emitted references take precedence on collision. The wrong-trigger C4 case (`diff-wrong-trigger-fail`) still fails.
3. New additive fixture `fixtures/offer-import/diff-shared-ref-reuse-pass/` (before + import + additive after + branch with `offer_slug`) passes in `--self-test`.
4. Full `verify-offer-import.js --self-test` green; no other behavior change.

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D5, R3) and `review-B.md` (F3, verbatim reproduction)
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js` (`verifyOfferImport`, `triggerIdToName`, `resolveTagTriggers`, `normalizedForCompare`)
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-shared-ref-reuse/` (import tag with `firingTriggerId: ["1"]`, no triggers)
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-clean-add-pass/` (gate-fixture shape to copy)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `scripts/verify-offer-import.js`: import-side ID→name map gains before-export fallback (import first).
- `scripts/fixtures/offer-import/diff-shared-ref-reuse-pass/`: new fixture dir.
- Chunks that must land first: none. Paths owned this wave: the two above (R2 owns docs/blueprint/tests).

## 5. Do-not, reasons and exceptions

- Do not change serializer, rules, or gate-mode file handling; exception: none.
- Do not weaken the wrong-trigger/wrong-measurement failures; exception: none.
- Do not touch docs, blueprint, or contracts tests (R2); exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: diff-compare fix + one fixture only, no weakening, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Reproduce red with the finding's exact construction (criterion 1, pre-edit run pasted).
2. Import-side fallback resolution (criterion 2).
3. New fixture + self-test wiring (criterion 3); full self-test green (criterion 4).
4. Run section 7 command.

Advisory size: about 2 files, under 10 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
node .claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js --self-test
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red-then-green + self-test + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
