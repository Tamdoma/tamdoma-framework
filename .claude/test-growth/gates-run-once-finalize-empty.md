# gates-run-once-finalize-empty — test census reason

Areas touched: `.claude/hooks`.

The leaf adds one explicit case to the kept `gate-route-binding-live-list.test.ts` (`real gate list runs no gates on direct page-assembly-finalize`, asserting an empty launch list and an empty enabled set) and removes `page-assembly-finalize` from the direct-route loop and from the route list in `deferred-gates-enable.test.ts`. The net rise is the new case. A later change re-binding any of the 20 gates to `page-assembly-finalize` would pass green under the old derived expectation and the caller would again pay a second Astro build and 20 gate runs, pushing walks over their limit. The nearest kept tests do not catch it: the split/resumed case derives from the same gate file, and `deferred-gates-enable` covers only four gates' route lists. No new test file is added.
