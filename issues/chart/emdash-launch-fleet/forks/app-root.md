# One app root (#892 #906, run-setup `--repo`)

## Question

Fleet scripts run Wrangler and read the admin token from the repo root on subfolder sites. Where does the root come from?

Research: better-than-training · `admin-emdash-fleet/scripts/libraries/fleet-runner.ts` `createFleetRunner(account, dryRun, projectRoot)`; six scripts pass `process.cwd()` (health-site, write-heartbeat, write-health-heartbeat, run-setup, run-watch-install, run-alert-test), three pass `ctx.appRoot` (`libraries/fleet.ts` builds it); `dev-build-emdash/scripts/launch-core.ts` writes `EMDASH_TOKEN` and `EMDASH_ADMIN_PASSKEY` to `<projectRoot>/.env`; `_shared/libraries/secret-env/index.ts` `resolveSecret` registers values for redaction · #197 fixed call sites and left a free root string.

- 1a (recommended) `createFleetRunner` takes `Pick<SiteContext, "account" | "appRoot">` (the drill passes `{account, appRoot: worktree}`); run-setup's `--repo` and setup.md's `repo_root` are deleted (cwd like the others); health-site reads `EMDASH_TOKEN` from `<appRoot>/.env` with launch's reader moved into `secret-env`, registering the value for redaction, halting `MISSING_ENV` with variable and path when absent. Proof at the script boundary: a subfolder fixture site through `resolveSite`, recording Wrangler stub in `<repo>/website`, live calls faked.
- 1b Launch writes the token to the repo-root `.env`: two subfolder sites in one repo share one line (C), and launch's own passkey read moves too.
- 1c B's `siteRunner(ctx)` wrapper beside the raw factory: two entries, the raw one still takes any string.

Pitfalls avoided: the next script repeating the root bug (type plus boundary test, signpost 6a); token missing from redaction (B rebuttal D2); `website/website` from a relative `--repo`.

Reply `1a`.

Challenge check: C proposed a `process.env` fallback; dropped (no fallbacks; for a root site the app root is the repo root).

## Findings

map-merged.md S1; map-rebuttal-B.md D2, D3; final-check-B.md 4.

## Taken

A's pick under full autopilot, not operator words: 1a. Reason: signposts 1a and 6a (fix at the owning layer, name why #197 missed it: the root stayed a free string and the pin test never ran a script). Standing dissent: none (C's fallback withdrawn in rebuttal).
