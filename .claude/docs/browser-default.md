# Default Browser Path

The framework default for agent-driven browser work is the shared connector
`connectors/browser-automation`, with `browser_packs:` as the dedup layer when
an already-registered pack matches the workflow. The framework does not treat
raw `browser-core` invocations, relay-era paths, or parallel browser launchers
as peer entrypoints.

## What Counts As Framework Browser Work

Framework browser work is any agent-driven interaction with a web page that
starts inside the orchestrator, a skill, subroutine, blueprint phase, validation
routine, development-check flow, or agent-executed general inquiry. That includes
inline research, live-URL deliverable verification, opening or attaching to tabs, navigating,
clicking, typing, evaluating page state, taking screenshots, rendering HTML,
capturing creatives, scraping rendered DOM output, and browser-backed visual or
accessibility validation.

Rendered pages and any workflow that depends on DOM state, scripts, cookies, or
browser interaction use `connectors/browser-automation`. Plain HTTP clients may
retrieve non-rendered resources such as APIs, sitemaps, robots.txt, and raw files
when they use an honest client identity. If plain HTTP is blocked or the result
depends on rendered page state, route through the connector rather than spoofing
a browser User-Agent.

This policy does not apply to:

- A human operator opening a URL in their own browser during checkpoint review.
- A skill starting a local preview server and telling the operator to visit it
  without the framework driving the browser.
- Editing static HTML or CSS that the operator renders later outside framework
  automation.

## Precedence Rule

1. Tier 1: Use `connectors/browser-automation` for routine browser work.
2. Tier 2: Use `browser_packs:` when a registered pack already encodes the same
   browser recipe and the phase would otherwise duplicate it inline.
3. Tier 3: Treat raw `node` invocations of the `browser-core` adapter,
   inline `puppeteer` or `playwright` browser-control code outside
   `browser-core/`, `.claude/services/browser-automation`, and ad hoc browser
   MCP registrations as forbidden alternatives.

The connector keeps the framework on one canonical operation surface:
`list_tabs`, `open_tab`, `navigate`, `click`, `click_xy`, `type`, `eval`,
`snapshot`, `screenshot`, `html`, `network`, `stop`, `set_geolocation`,
`set_locale`, `set_timezone`, `set_viewport`, `set_user_agent`,
`emulate_device`, `emulate_media`, `set_script_enabled`, `press_key`, `scroll`,
`wheel`, `select_option`,
`wait_for_selector`, `upload_file`, `back`, `reload`, `render_html`,
`capture_creative`, and `render_pdf`.

## Exceptions

### Standing Carve-Outs

These require no per-issue exception note:

- Human checkpoint review in a personal browser.
- Local preview-server launch without framework-driven browser control.
- Non-driving HTML or CSS edits that the operator renders later.
- Browser-core maintenance through `bun run browser-core:*`.
- Allowed command: the canonical `node .../browser-core/scripts/browser-core.mjs <op>` adapter
  command emitted by the shared connector.
- Playwright installation through `npx playwright install` with optional
  `--with-deps`, and project E2E entrypoints named `npm run test:e2e*`.
- User-level `chrome-cdp` and `claude-in-chrome` skills for explicit operator requests only,
  interacting with the operator's personal tab.
  Routine authenticated browsing uses the dedicated profile.
  Agent-initiated research, verification, or fetching is framework browser work.

### Documented Exceptions

Any real framework browser work that cannot route through the connector or a
matching pack must record all four fields in the owning issue or blueprint:

- surface
- reason
- return path
- review date

Documented exceptions stay visible in verification output so bypasses cannot
quietly become a second standard.

#### Hyperframes Internal Browser Driver

- surface: Hyperframes engine shellouts from `dev-create-pitch`, specifically `npx hyperframes render` and `npx hyperframes preview`.
- reason: Hyperframes is a third-party rendering engine whose browser driver is internal to its CLI implementation.
- return path: if Hyperframes upstream adds a CDP attachment mode, migrate pitch rendering through `browser-core` and retire this exception.
- review date: annual, aligned to the Hyperframes release cadence.

## Verifier Overview

`bun run framework:verify` enforces the default path statically:

- `default-browser-policy` scans skills, hooks, workflow files, skill scripts,
  workspace blueprints and scripts, `.claude/scripts/`, browser-pack `pack.yaml`
  and `pack.md` files, framework docs, `.claude/mcp-tools.json`, and root
  `.mcp.json` for new bypass patterns. Its instruction-only lane also rejects
  literal `WebFetch` declarations and prescriptions while ignoring prohibition
  and historical-example context.
- `browser-default-chain` statically proves both a `landing-pages` blueprint
  flow and a shared development-check flow resolve to the same
  `$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs` adapter through
  the shared connector path. These are representative chain proofs, not the
  boundary of instruction coverage.

Instructions cover all framework browser work. PreToolUse runtime enforcement is
limited to the enumerated live matchers and fixture-proven classifier shapes:

- Bash blocks Playwright/Puppeteer launches and inline engine loads,
  Chrome-family launches carrying `--remote-debugging-port`, and browser-shaped
  `claude mcp add` or `codex mcp add` commands. It also blocks `curl`, `wget`,
  `Invoke-WebRequest`, and `iwr` segments that carry a browser-signature
  User-Agent value; plain and honestly identified HTTP requests remain allowed.
- `WebFetch` is allowed and has no PreToolUse matcher.
- Skill blocks browser-capability names after preserving the standing user-tool
  carve-outs. Agent carries the same rule as defense-in-depth for names visible
  through normalized handoffs or the framework registry.
- The proven `mcp__claude-in-chrome__.*` server identity exits successfully with
  one structured warning that redirects framework research, verification, and
  fetching to the connector.
- Lifecycle gates keep their earlier priority and may preempt the browser halt.
  Individual rule exceptions retain the engine's warning behavior.

This is a bounded mechanism classifier. Bash classification is per shell segment;
a `node` segment is allowed only when its resolved script path is the checkout adapter
(`$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs`);
foreign or unresolvable adapter paths are blocked. It does not inspect Write/Edit
payloads, prove arbitrary shell programs browser-free, enforce manual operator browsing,
or claim coverage for tool identities without a registered live matcher and a
spawned-process fixture.

The current runtime exposes `chrome-cdp` as a user skill, not a proven MCP server
identity, so there is no `chrome-cdp` MCP matcher. Its instruction boundary is
enforced by the explicit operator-directed personal-tab rule above; runtime MCP
warning coverage begins only if a concrete emitted server identity is observed.
Blocked Bash and Skill invocations emit `browser-path-policy` with
`connectors/browser-automation` / `browser_packs:` as the replacement.

The verifier intentionally skips:

- `.claude/browser-core/**`
- `.claude/hooks/tests/fixtures/**`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/skills/dev-build-astro/libraries/testing-setup.md`
- `.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`
- `.claude/hooks/infrastructure/pack-registry.ts`

Live browser readiness remains a separate operator check via the connector's `--self-check` op.

## Related

- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/architecture.md`
- `.claude/docs/framework-overview.md`
