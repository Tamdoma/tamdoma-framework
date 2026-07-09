# Default Browser Path

The framework default for agent-driven browser work is the shared connector
`connectors/browser-automation`, with `browser_packs:` as the dedup layer when
an already-registered pack matches the workflow. The framework does not treat
raw `browser-core` invocations, relay-era paths, or parallel browser launchers
as peer entrypoints.

## What Counts As Framework Browser Work

Framework browser work is any agent-driven interaction with a web page that
starts inside a skill, subroutine, blueprint phase, validation routine, or
development-check flow. That includes opening or attaching to tabs, navigating,
clicking, typing, evaluating page state, taking screenshots, rendering HTML,
capturing creatives, scraping rendered DOM output, and browser-backed visual or
accessibility validation.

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
3. Tier 3: Treat raw `node ~/.<runtime>/skills/browser-core/...` calls,
   inline `puppeteer` or `playwright` browser-control code outside
   `browser-core/`, `.claude/services/browser-automation`, and ad hoc browser
   MCP registrations as forbidden alternatives.

The connector keeps the framework on one canonical operation surface:
`list_tabs`, `open_tab`, `navigate`, `click`, `click_xy`, `type`, `eval`,
`snapshot`, `screenshot`, `html`, `network`, `stop`, `set_geolocation`,
`set_locale`, `set_timezone`, `set_viewport`, `set_user_agent`,
`emulate_device`, `press_key`, `scroll`, `select_option`,
`wait_for_selector`, `upload_file`, `back`, `reload`, `render_html`,
`capture_creative`, and `render_pdf`.

## Exceptions

### Standing Carve-Outs

These require no per-issue exception note:

- Human checkpoint review in a personal browser.
- Local preview-server launch without framework-driven browser control.
- Non-driving HTML or CSS edits that the operator renders later.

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

`bun run framework:verify` enforces the default path in two ways:

- `default-browser-policy` scans skills, hooks, workflow files, skill scripts,
  browser-pack manifests, and `.claude/mcp-tools.json` for new bypass patterns.
- `browser-default-chain` statically proves both a `landing-pages` blueprint
  flow and a shared development-check flow resolve to the same
  `~/.<runtime>/skills/browser-core/scripts/browser-core.mjs` adapter through
  the shared connector path.

The verifier intentionally skips:

- `.claude/docs/**`
- `.claude/browser-core/**`
- `.claude/hooks/tests/fixtures/**`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/hooks/infrastructure/pack-registry.ts`

Live browser readiness remains a separate operator check under
`bun run browser-core:install-verify`.

## Related

- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/architecture.md`
- `.claude/docs/framework-overview.md`
