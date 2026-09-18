# Brief: in-repo-adapter

## What
Framework skills and the connector run `.claude/browser-core/scripts/browser-core.mjs` from the current checkout root. The install, uninstall and verify-install scripts, their package scripts and the "shipped copy in ~/.claude/skills" story are deleted. Daemon ownership across checkouts is defined. The stale-UUID return at `cdp-core.mjs:348` is fixed.

## Why
The global copy on this machine predates the probe, `--port` and `launch` commits, and verify-install checks file presence only, so the connector ran stale code (GitHub Tamdoma/tamdoma-framework#13). One source removes the drift class.

## Done-criteria
1. `install.mjs`, `uninstall.mjs`, `verify-install.mjs` and the `browser-core:install`, `browser-core:uninstall`, `browser-core:install-verify` package scripts are gone; `README.md`, `SKILL.md:36-37,126-147`, `browser-default.md:148`, `architecture.md:157` and the classifier fixture entries for those scripts are updated or removed.
2. `connectors/browser-automation.md:25` states the checkout requirement and the invocation `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op>`; every skill text that names the global path is updated.
3. Daemon ownership: the runtime state under `~/.tamdoma/browser-core/runtime/` records the adapter path that started each daemon; (B) an existing daemon with a foreign owner or no owner record (legacy socket, `cdp-core.mjs:2212-2217`) is refused without being adopted or killed, the owning path reported when known; tested with a legacy unowned socket and two checkout paths.
4. (B) `getWsUrl` (`cdp-core.mjs:326-348`) returns the live `/json/version` webSocketDebuggerUrl or fails; a stale-file-UUID test proves the returned endpoint comes from the live response.
5. `bun run browser-core:test` and `bun run hooks:parity` pass; a scratch consumer runs one `browser-core.mjs` operation through the connector path from the checkout.
