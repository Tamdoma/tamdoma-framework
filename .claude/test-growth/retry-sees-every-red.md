# retry-sees-every-red — test census reason

Areas touched: `.claude/hooks`.

The leaf corrects three stale staged-runner expectations, +4 lines net across the two touched test files: the red-cheap case now expects core to run after a red cheap stage instead of a `not_run` line, the destructive-child case expects core to run after red cheap, and the killed-alone fixture gains the `package.json` the runner now reads for its next stage. No new kept case is added; the recorded run recorded in the leaf plan carries the new behavior, and every changed case already ran under `hooks:selftest`.
