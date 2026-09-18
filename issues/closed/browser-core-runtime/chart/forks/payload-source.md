# Which adapter does the framework run?

## Question
Q1: The connector calls a global copy at ~/.claude/skills/browser-core that a manual `bun run browser-core:install` refreshes; the installed copy on this machine predates the probe, `--port` and `launch` commits, and verify-install checks file presence only. Run the in-repo adapter `.claude/browser-core/scripts/browser-core.mjs` from `git rev-parse --show-toplevel` and delete the install, uninstall, verify scripts and global-copy story (A), or keep the global copy and make verify check the capabilities the connector requires (B)?

### Carries
- browser-policy.ts:57 allows `node <any path>/browser-core/scripts/browser-core.mjs <op>`.
- connectors/browser-automation.md:25 "does not require the repo checkout at runtime".

## Findings
- (both) Drift verified: installed browser-core.mjs Jul 22, cdp-core.mjs Sep 8; repo commits dd6670f2d 2026-09-12, e8a5925c7 2026-09-13.
- (A) Consumers vendor `.claude/` wholesale (#14 report), the adapter has no runtime dependencies (package.json devDependencies only, Node 22 built-in WebSocket), and Codex runs in the same checkout, so the checkout path is always present.
- (B) Keep the install boundary and make it check connector-required capabilities.
- (both, verified) HEAD defect independent of this fork: getWsUrl cdp-core.mjs:326-353 probes /json/version and then returns the port-file path at :348; applyPortOverride :364-391 already uses the live webSocketDebuggerUrl. Tests discovery.test.mjs:116-120 and port-override.test.mjs pin file identity. Fix belongs in the same leaf.

- (B, rebuttal R3) In-repo selection alone does not end drift: cdp-core.mjs:67-72,94-97 shares RUNTIME_DIR and target-named sockets across checkouts, and getOrStartTabDaemon :2212-2217 connects to any existing socket before spawning the selected checkout's code, so two consumer revisions can execute one older daemon. Option A must also replace the standalone-operation promise at connector :21-25 and define daemon ownership with a two-revision acceptance case; deleting installer files removes neither installed copies nor running daemons.

## Taken
Operator 2026-09-18: "4a"
- A: run the in-repo adapter from the checkout, delete install/uninstall/verify scripts and the global-copy story, replace the connector's no-checkout promise, define daemon ownership across checkouts (B R3), fix the stale-UUID return at cdp-core.mjs:348. Reason: removes the drift class. Foreclosed: global copy with capability verification.
