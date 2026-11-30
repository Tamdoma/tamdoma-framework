# Brief: gate-token-proof

## What

In `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` and its callers:

- The gate's service token is created with its own duration `"8760h"`; the Access apps' `session_duration` stays `"24h"`.
- An authed probe counts as passed only on a status below 400 that is not the Access redirect. In `probeExpectations` the authed probe for the `/_emdash/api` allow path requests `/_emdash/api/health`; the Access app paths (`upgrade-plan.ts` `FREEZE_ALLOW_PATHS`) stay unchanged, so the freeze still gates all of `/_emdash/api` (B,C).
- `proveGate` takes `recordPath` and writes the record, like `openGate` and `closeGate`. Its callers (`dev-build-emdash/scripts/launch-core.ts`, `run-access-gate.ts`, `run-upgrade.ts`) pass the path; run-access-gate's own record write after it is deleted; the `LaunchDeps` and upgrade deps types follow.
- Gate-close recovery requires `--registry` like every other launch mode; `discoverSiblingRegistry` and the `?? deployConfigPath` fallback are deleted; `dev-build-emdash/subroutines/launch/gate-close-recovery.md` declares `registry_path` and passes `--registry <registry_path>` in its command.

## Why

The token expired after 24 h because the browser session constant doubled as its lifetime, so recovery failed later (#901). A rejected token's 401/403 counted as a passed probe (#902). Launch kept the prove result only in memory (#903). The recovery doc's command omitted `--registry`, and the sibling lookup it fell back to never matches the real registry path (#904).

## Done-criteria

1. Opening a gate creates the token with `duration: "8760h"` and the apps with `session_duration: "24h"`. Proof: `dev-cf-workers-deploy/test/access-gate.test.ts` (its 24 h token expectation is outdated by this decision and changes with that reason).
2. An authed probe answering 401, 403, 404 or the Access 302 fails, and a 200 passes; the authed probe for the `/_emdash/api` allow path requests `/_emdash/api/health`. Proof: cases in `access-gate.test.ts`, red on main for the 401/403 case; its authed `/_emdash/api` probe expectation is outdated by this decision and changes with that reason (C).
3. After `proveGate` returns, the gate record file on disk holds `proofs.prove` with no close; launch, run-access-gate and run-upgrade pass their record path. Proof: a case on the real `proveGate` in `dev-cf-workers-deploy/test/access-gate.test.ts` reading the file (B).
4. Recovery without `--registry` halts naming the flag; with it, the placeholder deploy reads that registry. Proof: `dev-build-emdash/test/route-cli.test.ts` (its `--recover-gate-close` cases without `--registry` rely on the deleted sibling lookup; they are outdated by this decision and change with that reason) (C).
