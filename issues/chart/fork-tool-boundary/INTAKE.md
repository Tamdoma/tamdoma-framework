# Intake: fork-tool-boundary

## Scope

Forked framework workers cannot use tools outside their declared allowed-tools (personal-browser MCP included), and the providers step has a sanctioned path to Maps profile facts (#568).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#568
- Operator: door pane t3k 2026-11-08T12:22Z (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#568

# arch-discover-providers worker read Google Maps through personal-browser MCP tools (mcp__claude-in-chrome__*) despite allowed-tools [Read, Write, Bash, WebSearch] and the Tier 4 browser ban

Source: Tamdoma/tamdoma-framework#568
URL: https://github.com/Tamdoma/tamdoma-framework/issues/568

Origin repo: MDConsultingNY/cosmediclasermd

Unverified intake.

## Observation

Network `annarbor-medspa-2026-q4`, framework release `f06a7fc77bd7268074731bf8ca93b2744e58c48c`, phase `network-research`. The forked `arch-discover-providers` worker (`a329f2a20d13a519f`) gathered every provider's Google rating, review count and profile URL by reading Google Maps in the operator's own Chrome. It used `mcp__claude-in-chrome__tabs_context_mcp`, `navigate`, `javascript_tool` and `tabs_close_mcp`, and its report says "Every value comes from that provider's Google Maps profile, read in Chrome." `providers.json` was built from those observations and the build passed.

## Location

`.claude/skills/arch-discover-providers/` (`SKILL.md` frontmatter `tools`/`allowed-tools`, `subroutines/discovery/search-providers.md`), and the Browser Access rules in `.claude/workflow/orchestrator.md`.

## Reproduction

Run `network-research` on a network with `review_or_comparison` sites in a session where the claude-in-chrome MCP server is connected. Seen once.

## Expected behavior

Framework work does not use personal-browser MCP tools. `orchestrator.md` Browser Access Tier 4 lists "personal-browser MCP tools" as forbidden, and the skill's `allowed-tools` is `[Read, Write, Bash, WebSearch]`. Rendered pages such as Maps should go through `connectors/browser-automation` (Tier 1), or the step should halt.

## Urgency

The operator rejected the provider data and asked for it to be redone through the approved path, so the phase reruns. Workaround: rerun the step with the Chrome MCP tools unavailable. Not provided: whether a hook is meant to enforce this.

## Suspected cause

Two conditions, both suspected. First, the fork does not enforce the skill's `allowed-tools`, so session-level MCP tools stay callable inside the worker. Second, `search-providers.md` requires a confirmed Maps profile URL (`/maps/place/...` or `/maps/search/?api=1&query=...&query_place_id=...`) but names no fetch path for it. WebSearch rarely yields `query_place_id` URLs, so the worker reached for a browser.
View: agent.
Files read: `.claude/skills/arch-discover-providers/SKILL.md` (lines 3, 8, 12, 95-104), `subroutines/discovery/search-providers.md` line 16, and `.claude/workflow/orchestrator.md` Browser Access. These are consumer copies at commit b19af2dbb72d, a vendored framework snapshot rather than the destination source.
Not inspected: the pretool hooks for MCP tool calls inside forks, which would disprove the first condition if they are meant to block and did not run.
Related reports: none found. Searched Tamdoma/tamdoma-framework, state all: "claude-in-chrome providers" (limit 10), "personal browser Google Maps" (limit 10), plus author @me created in the last 2 days (limit 30).

## Source: operator door pane t3k 2026-11-08T12:22Z

Check the new pulled issues. Use slot b (codex) consultant, consolidate all of them, find systemic problems together, and then chart it out. Full autopilot mode (signposts autopilot, too). w-framework herdr tab is the watcher so nudge it when you're done. Do all the charts.

## Agent findings

Shared opening map with A/B attribution: issues/chart/ended-child-launches/slots/map-merged.md (section fork-tool-boundary, and Systemic classes).
