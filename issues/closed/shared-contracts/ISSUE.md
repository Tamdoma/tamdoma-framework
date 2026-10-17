# Issue: shared-contracts

- [recording-replay](recording-replay/brief.md): the 49 real Wrangler cases sit beside their pins, one shared helper replays them with exact exit codes and fails unrecorded or stale calls, and one operator-run command re-captures them
- [workers-replay](workers-replay/brief.md): dev-cf-workers-deploy tests answer Wrangler from the 4.143.1 standard and EmDash recordings instead of `{}`
- [fleet-replay](fleet-replay/brief.md): admin-emdash-fleet checks the EmDash pin in every project root and its tests answer Wrangler from the EmDash recordings
