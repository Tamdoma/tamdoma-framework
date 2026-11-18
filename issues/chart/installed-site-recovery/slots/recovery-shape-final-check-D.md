# Final-shape check D: recovery-shape

Slot D, head `def6a2465a`, read 2026-11-18.

## 1. Q1 chain scope

Holds, with one case the leaf must state.

`detectChains` builds its hop map from exact source strings (`verify-redirect-continuity.ts:188`). A region rule whose target is matched by a foreign splat is a real chain on Cloudflare, and the check cannot see it. Example from #675's own file: region `/old /services/fillers/dermal-x/ 301` plus foreign `/services/fillers/dermal* /services/dermal-fillers/ 301`. Under the pick this path "contains a region line", so it should be judged, yet it passes. Add a done-criterion: a region target matched by a foreign splat or placeholder rule is reported as a chain. Without it the scope sentence promises more than the check does.

The whole-file budget holds. A client file already over 2,000 static rules refuses emission, which is the true Cloudflare limit, and the fix is the client's.

## 2. Q3 mechanism

The refusal half holds. `pattern-build-origin.cjs:1-4` requires only Node built-ins, so README step 3 alone produces `.build-published.json` and clears `verification-gates.ts:311-313`. Steps 1 and 2 are not needed for the record.

The skip half does not hold as written. The gate runner has two outcomes only: `{ kind: 'passed' } | { kind: 'failed' }` (`verification-gates.ts:549,590,602`, stored type `hook-state-core.ts:175`). A script that prints a skip and exits 0 is recorded `passed`. That contradicts "never a pass" and lock 5a ("a recorded skip, never a silent pass"). Exiting non-zero keeps today's dead end.

Either the leaf adds a third recorded outcome to the runner and its close-coverage readers (`advance-phase.ts:655-680` counts runs), or the pick's wording changes to "exits 0 with a counted skip line, recorded by the runner as passed", which is what `pre-page-evidence` already does. The first is larger than the pick implies. The second needs the lock reading confirmed.

The `readBindings` evidence holds (`pattern-page-map-writer.cjs:58-65`).
