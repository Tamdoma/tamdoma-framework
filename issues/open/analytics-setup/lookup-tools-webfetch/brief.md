# Brief: lookup-tools-webfetch

## What
WebFetch is unbanned framework-wide, and every agent that does documentation lookups has the tools it needs:
- orchestrator.md and browser-default.md state the document-fetch choice (WebFetch, honest plain HTTP, or connectors and browser automation, agent picks). DOM interaction, screenshots and rendered-state checks stay on the connector.
- default-browser-policy.ts drops the WebFetch-only instruction check and keeps text scanning, negation and historical handling, and MCP registry checks.
- WebSearch and WebFetch are declared in arch-create-analytics-config, dev-build-astro, dev-cf-workers-deploy, dev-assemble-batch, meta-batch-slot-1..10 and the slot generator.
- Resolved subject identity facts travel in the batch handoff and are rendered for the worker.
- Worker turns follow one shape: one parallel read stage, only the lookup rounds the question needs, one write stage, no verification reread.

## Why
#150: lookups that cannot fetch a page or search the web fall back to wrong or first-result documentation. Batch workers that hit a version question have no tool to answer it.

## Done-criteria
1. Framework guidance no longer forbids WebFetch, and the browser policy scan reports a WebFetch prescription as clean. Personal-browser MCP, UA spoofing and direct engine use are still reported.
2. The listed skills, all ten batch slots and newly generated slots declare WebSearch and WebFetch.
3. From an arch-create-analytics-config session and from a meta-batch-slot worker launched through the batch lane with its skill `allowed-tools`, one real WebSearch and one real WebFetch of a documentation page are allowed and return content. Both run through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5). The report records the commands and results. The door proof covered only a main session and a background subagent, so neither context is proven yet. (B)
4. A batch handoff for creation and for repair carries the resolved subject facts (installed or planned, exact version or API revision, package or publisher links, unavailable metadata), and the rendered worker context shows them. A missing fact returns the question to its owner.
5. A dev-assemble-batch worker log records 2 plus its lookup rounds. Research ends at sufficient accepted evidence or a reported failure, with no fixed lookup-turn cap.
