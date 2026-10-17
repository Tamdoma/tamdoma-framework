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
