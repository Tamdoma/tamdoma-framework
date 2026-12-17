# review-record-save — test census reason

Areas touched: `.claude/hooks`.

The leaf adds one kept step at planning, with its keep reason recorded in the leaf plan and the plan commit's `Test-Change:` trailer: `write-review refuses a capture_id mismatch and a missing manifest, leaving the earlier review untouched` in `gate-repairs-adapter.test.ts` (brief criterion 2). A later edit could save a review under a wrong `capture_id` with every kept test green, and reuse would then stop silently, forcing every page to be judged again. No searched kept test reaches the `write-review` capture boundary: the adapter suite covers `emit`, `write-findings` and `run-dir`, and nothing referenced `write-review` before this step. The step also covers a missing manifest, which must refuse naming the manifest path. Net `.claude/hooks` rise is +36 lines (+37/-1, including the `spawnSync` import). No new test file is added.
