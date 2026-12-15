# label-sentence-end — test census reason

Areas touched: `.claude/skills/_shared` and `.claude/hooks`.

The leaf pins the sentence-end label rule (criteria 1-4) in kept tests: steps in the `split-label-body` fixture and its CLI command test in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` (a later matcher edit re-refusing a period before the colon or dropping the page-end comparison turns the Marine G. matched cases MISSING, and a shortened-label match passes Marine Grant, while the period-free Meridian cases stay green) and steps beside the stage 12 label-body cases in `.claude/hooks/tests/composition-spine.test.ts` (re-refusing title periods drops Dr. Smith while the period-free case stays green, and allowing any period or a single-letter exception passes the wrong $49 while every matched case stays green). No new test file is added.
