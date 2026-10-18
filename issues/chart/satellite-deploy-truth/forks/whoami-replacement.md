# Whoami replacement

## Question
Does the account check move to an API read or to a wrangler pin bump?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 3a
- [shared-contracts handoff review](../../shared-contracts/CHART.md) 1a (2026-10-16): the Pages test wiring draft ([slots/pages-replay-draft](../slots/pages-replay-draft/brief.md)) is built here after the account check is fixed, blocked-by recording-replay. With real answers every non-dry Pages preflight halts on `whoami --json`. The draft also carries S1: `deployments status` on an absent Worker answers 10007 at 4.54.0, which `readActiveDeployment` (`dev-cf-pages-deploy/scripts/deploy-core.ts:584-594`) does not match.

## Findings
- preflight/index.ts:87 calls whoami --json, dry run skips it :137,:159,:167; pin 4.54.0 (A,B,C)
- Probe needed: whoami on the pinned version (A,B,C)
- Probe done by the shared-contracts capture run (2026-10-16): `whoami --json` at 4.54.0 exits 1 with "Unknown argument: json" ([capture plan](../../shared-contracts/forks/capture-plan.md), recording under `shared-contracts/recordings/dev-cf-pages-deploy/`) (A)
- Autopilot map and rebuttal 2026-10-18 at 162fa4a30: [forks-merged](../slots/forks-merged.md), [forks-map-A](../slots/forks-map-A.md), [forks-map-B](../slots/forks-map-B.md), [rebuttal B](../slots/forks-rebuttal-B.md). Preflight already GETs `/accounts/<resolved>/workers/scripts` with the deploy token (`preflight/index.ts:97-110`) (A,B). A 4.143.1 bump still fails, since its whoami JSON has `accounts[]` (B). Token verify is not account proof (`shared-contracts/slots/capture-run-report.md:28-37`) (B). Shutdown resolves the account from env without comparing it to the receipt (`env-resolver.ts:8`, `shutdown-core.ts:162`) (B F1).

## Taken
2026-10-18, A's pick in autopilot (not an operator answer).

Delete `assertWhoami`. The account-scoped Workers scripts list read (`GET /accounts/<resolved_account_id>/workers/scripts`, same token Wrangler gets) becomes the one access check, split from the quota math so deploy preflight and shutdown preflight both run it. Its envelope is parsed at the boundary: a valid empty list passes, a denied read or a malformed success halts. Shutdown refuses a receipt account id that differs from the resolved id before the access read. The Pages pin stays 4.54.0. (A,B)

Reason: the access sensor already exists one step later. Removing the broken call removes the whole class, with no new argv, no recording and nothing to re-capture at a `cf` move.

Rejected: parse plain whoami text (unstable format, new recording), bump the Pages pin (still fails on `accounts[]`, re-capture of every recording), a separate token-verify call (proves nothing about the account), trusting env alone (leaves shutdown without access evidence).

Proof: the 2026-10-16 capture run's read-only Workers scripts list, full identity through the production Pages resolver, 200 ([capture-run-report](../../shared-contracts/slots/capture-run-report.md) permission table). Limits: it proves the read and the identity, not the new parser.
