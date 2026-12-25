# gates-run-once-finalize-empty — test census reason

Areas touched: `.claude/hooks`.

The direct `page-assembly-finalize` case in `gate-route-binding-live-list.test.ts` checks that the enabled set and launch list are both empty. Binding `href-gate` to finalize would block a fresh dispatch with `GATE_DIST_ROOT_FOREIGN_BUILD` because finalize publishes no build for `dist_root`.

The split and resumed dispatches derive their expected launches from the same gate file, and `deferred-gates-enable.test.ts` checks four other gates. Neither would catch that binding.
