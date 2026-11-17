# Default Browser Path

The framework default for agent-driven browser work is the shared connector
`connectors/browser-automation`, with `browser_packs:` as the dedup layer when
an already-registered pack matches the workflow. The framework does not treat
raw `blepsis` invocations outside the connector, relay-era paths, or parallel
browser launchers as peer entrypoints.

## What Counts As Framework Browser Work

Framework browser work is any agent-driven interaction with a web page that
starts inside the orchestrator, a skill, subroutine, blueprint phase, validation
routine, development-check flow, or agent-executed general inquiry. That includes
inline research, live-URL deliverable verification, opening or attaching to tabs, navigating,
clicking, typing, evaluating page state, taking screenshots, rendering HTML,
capturing creatives, scraping rendered DOM output, and browser-backed visual or
accessibility validation.

Rendered pages and any workflow that depends on DOM state, scripts, cookies, or
browser interaction use `connectors/browser-automation`. For document fetches
over non-rendered resources such as APIs, sitemaps, robots.txt, and raw files,
the agent chooses among `WebFetch`, an honest plain HTTP client, and
`connectors/browser-automation`. If the fetch is blocked or the result depends
on rendered page state, route through the connector rather than spoofing a
browser User-Agent.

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
3. Tier 3: For document fetches over non-rendered resources, choose among
   `WebFetch`, an honest plain HTTP client, and
   `connectors/browser-automation`.
4. Tier 4: Treat raw `blepsis` invocations outside the shared connector,
   inline `puppeteer` or `playwright` browser-control code,
   `.claude/services/browser-automation`, and ad hoc browser
   MCP registrations as forbidden alternatives.

The connector keeps the framework on one canonical operation surface:
`list_tabs`, `open_tab`, `navigate`, `click`, `click_xy`, `type`, `eval`,
`snapshot`, `screenshot`, `html`, `network`, `stop`, `set_geolocation`,
`set_locale`, `set_timezone`, `set_viewport`, `set_user_agent`,
`emulate_device`, `emulate_media`, `set_script_enabled`, `press_key`, `scroll`,
`wheel`, `select_option`,
`wait_for_selector`, `upload_file`, `back`, `reload`, `render_html`,
`extract_text_style_evidence`, `capture_creative`, and `render_pdf`.

## Exceptions

### Standing Carve-Outs

These require no per-issue exception note:

- Human checkpoint review in the operator's own browser.
- Local preview-server launch without framework-driven browser control.
- Non-driving HTML or CSS edits that the operator renders later.
- blepsis maintenance through its own repository tooling.
- Allowed command: the canonical `blepsis <op>` command emitted by the shared
  connector.
- Playwright installation through `npx playwright install` with optional
  `--with-deps`, and project E2E entrypoints named `npm run test:e2e*`.
- Without a dedicated browsing harness, an interactive agent in its main
  session uses whatever browser tool its harness provides by default. The
  framework adds no stop, prompt, gate or marker for that path. Subagent
  calls to personal-browser MCP tools (`mcp__claude-in-chrome__*`) are denied
  by the `personal-browser-forbidden` PreToolUse hook, which names
  `connectors/browser-automation` as the replacement. The one exception is
  the `arch-competition-reader` agent of `arch-extract-competition-data`. A
  `general-purpose` fork is denied.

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
- return path: if Hyperframes upstream adds a CDP attachment mode, migrate pitch rendering through `blepsis` and retire this exception.
- review date: annual, aligned to the Hyperframes release cadence.

#### Hero first-paint gate

- surface: `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`.
- reason: the `connectors/browser-automation` op surface has no pre-page-script hook and no animation playback control, and a server-injected stub is blocked by hashed page CSP.
- return path: when blepsis offers an init-script op and animation playback control through the connector, the gate migrates and the exception retires.
- review date: next blepsis connector release or 2027-10-21, whichever is first.

#### Lighthouse floor gate

- surface: `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js`.
- reason: the gate launches Chromium through the Lighthouse CLI, which needs a chrome binary path and its own headless flags, and the `connectors/browser-automation` op surface has no lighthouse op.
- return path: when blepsis/connector exposes a lighthouse op or Chrome-path flag the gate migrates and the exception retires.
- review date: next blepsis connector release or 2027-10-23, whichever is first.

#### Chain evidence capture font gate

- surface: `.claude/workflow/scripts/capture-chain-evidence.ts`, only its capture-time font evidence reads in the browser launched and navigated by blepsis.
- reason: the connector has no operation for Chrome's `CSS.getPlatformFontsForNode` glyph-use evidence. Font loading readiness and computed fallback stacks do not identify which face drew visible text, which the capture's font-refusal contract requires.
- return path: move these reads through the connector when blepsis exposes rendered-font evidence. Browser launch and navigation remain through blepsis.
- review date: next blepsis connector release or 2027-10-28, whichever is first.

## Verifier Overview

`bun run framework:verify` enforces the default path statically:

- `default-browser-policy` scans skills, hooks, workflow files, skill scripts,
  workspace blueprints and scripts, `.claude/scripts/`, browser-pack `pack.yaml`
  and `pack.md` files, framework docs, `.claude/mcp-tools.json`, and root
  `.mcp.json` for new bypass patterns and browser-shaped MCP registrations.
  `WebFetch` declarations and prescriptions are allowed document-fetch
  choices; prohibition and historical-example context stay unscanned for
  mechanism patterns. On consumer checkouts the blocking verdict covers only
  release-owned files and every other hit is reported as a migration finding,
  not a failure. Sanctioned allowlist exceptions are named in scan output with
  their documented-exception entry.
- `browser-default-chain` statically proves both a `landing-pages` blueprint
  flow and a shared development-check flow resolve to the `blepsis` CLI through
  the shared connector path. These are representative chain proofs, not the
  boundary of instruction coverage.

Instructions cover all framework browser work. PreToolUse runtime enforcement is
limited to the enumerated live matchers and fixture-proven classifier shapes:

- `WebFetch` is allowed and has no PreToolUse matcher.
- Skill blocks browser-capability names after the browser-core skill
  allowance. Agent carries the same rule as defense-in-depth for names visible
  through normalized handoffs or the framework registry.
- Lifecycle gates keep their earlier priority and may preempt the browser halt.
  Individual rule exceptions retain the engine's warning behavior.
- `mcp__claude-in-chrome__*` calls carrying `agent_id` are denied
  (`personal-browser-forbidden`), except from the `arch-competition-reader`
  agent of `arch-extract-competition-data`. A `general-purpose` fork is
  denied. The main session passes and remains an instruction-only Tier-4 rule.

Blocked Skill and Agent invocations emit `browser-path-policy` with
`connectors/browser-automation` / `browser_packs:` as the replacement.

The verifier intentionally skips:

- `.claude/hooks/tests/fixtures/**`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/skills/dev-build-astro/libraries/testing-setup.md`
- `.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`
- `.claude/hooks/infrastructure/pack-registry.ts`

Live browser readiness remains a separate operator check via `blepsis --self-check`. When `blepsis` is absent: Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser).

## Related

- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/architecture.md`
- `.claude/docs/framework-overview.md`
