# Slot B final-shape check, round 1

## Landing-gate
none.

## Join-gate
none. Standing EmDash dissent remains recorded, without new evidence.

## Allowance-watch
1. **R4: A form count for every visible workspace is not obtainable through the chosen API.** Q1 requires `/forms?workspaceId=...` for every workspace, including free ones. Formspark documents those reads as paid-workspace-only and returns `403 upgrade_required` for free workspaces ([API overview](https://documentation.formspark.io/api/), [API errors](https://documentation.formspark.io/api/errors.html), read 2026-11-13). `integrations/formspark/client.ts` `createClient`/`listAll` raises on that response. Choose the explicit free-workspace result before handoff, such as reporting its known plan/balance with form count unavailable for a stated plan restriction, rather than requiring a count the endpoint cannot supply. This is a normal plan state, not an ignored API failure.
2. **R5: Preserve which workspace the existing hard stops apply to.** Q1 expands observations to every visible workspace while Q2 says existing zero-quota and form-cap halts stay, without saying whether those halts also expand. `integrations/formspark/provision-run.ts` `workspaceProblems` validates only the selected `workspaceId`; `runProvision` checks that workspace's count plus the forms missing from this provision request. Explicitly retain those target/request-scoped stops. Otherwise an unrelated empty workspace or another workspace at capacity could become a new provisioning blocker, conflicting with Q2's warn-only change and signpost 4a.
