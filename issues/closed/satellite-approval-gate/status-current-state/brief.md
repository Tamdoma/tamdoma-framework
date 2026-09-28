# Brief: status-current-state

## What
`cast-satellite-status-report` shows a halt only when the latest `phase_log` entry for that site and phase failed. `nextAction` gives the approval step for audited, passing sites and covers the awaiting-approval and approved states.

## Why
`gather-network-state.ts:204` takes the first failed entry, so a repaired site keeps an old halt such as `LIGHTHOUSE_RUN_FAILED` (`render-sites.ts:548-558` appends a failed `AUDIT_FAILED` entry on each audit failure) (C). `nextAction` (`:289-294`) has no audited or approval case, so every passing site says "Continue build sequence" at the approval gate.

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. `gatherSite` folds `phase_log` to the latest entry per site and phase. A halt shows only when that latest entry failed. A later success in one phase never clears a failure in another phase.
2. `gatherSite` passes the network identity and network lifecycle state from the ledger into `nextAction` (approval writes network state `approved`, `resolve-gate.ts:212`). An audited passing site in a network not yet approved gets "Await operator approval: /admin-satellite-approve <network_id>". Once the network is approved, it gets the next domain or deployment action even though the site state stays audited. Current failures keep precedence. No site at the gate says "Continue build sequence". (both)
3. Fixture cases in `cast-satellite-status-report/test/run-fixtures.ts`: a failed then completed `08-audit` entry shows no halt, an audited passing site shows the approval action, and an approved network with an audited passing site does not ask for approval again (B). Negative cases: a failed `08-audit` followed by an unrelated completed phase still shows the halt, a site whose latest audit failed shows its halt code.
4. `bun run test:cast-satellite-status-report` passes and the report records the command and exit code.
5. The configured `checks` commands from `issues/config.yaml` pass.
