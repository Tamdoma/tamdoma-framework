# refs-pick-slices — test census reason

Areas touched: `.claude/hooks`.

The leaf adds two kept steps to existing suites at planning, with keep reasons recorded in the leaf plan: in `template-shared-source.test.ts`, a custom scalar `body` bound to a heading-like slice (`### U-8`) that ships heading and text, passes coverage filled and fails blank (criteria 5 and 6); in `heading-only-ref.test.ts`, the Gate 12 CLI refuses two writer sections resolving to one consumer ID with `id-collision` (criterion 7). No new test file is added. Implement also removes the two coverage fail cases that expected the removed heading-prop rule from `template-shared-source.test.ts`; the net `.claude/hooks` rise is the planned steps.
