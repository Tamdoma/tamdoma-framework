---
name: browser-core
description: Shared browser-automation core for Claude Code and Codex. One unified adapter entrypoint, CDP-first browser control, and an internal managed-CDP rendering path. Framework consumers should call the canonical operation surface (navigate, click, type, eval, snapshot, screenshot, render_html, capture_creative, render_pdf, ...) via scripts/browser-core.mjs.
---

# Browser Core

Shared browser-automation capability used by Claude Code and Codex via parallel installed copies at `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/`. One framework-facing capability, one install/update story, and one engine family: CDP for both the live-Chrome control path and the isolated synthetic render path. Both are accessed through a single unified adapter.

## Status

**Phase B landed.** CDP-first control path (`scripts/cdp-core.mjs`): DevToolsActivePort discovery, WebSocket attach, per-tab daemon, and control primitives (list/open/navigate/eval/click/type/snapshot/screenshot/html/net/clickxy/set_geolocation/set_locale/set_timezone). Typed errors with `code` / `retryable` / `toJSON()` serialize cleanly across tool-call boundaries. Attaches emit a structured NDJSON event on stderr; silence with `BROWSER_CORE_QUIET=1`.

**Phase C landed.** Internal CDP render path (`scripts/render.mjs`): synthetic HTML/CSS rendering at exact viewport dimensions (`renderHtml`), creative-sized screenshot capture to disk (`captureCreative`), PDF printing through `Page.printToPDF` (`renderPdf`), and an isolated managed headless Chrome lifecycle owned by the render module. `CHROME_PATH` can override discovery. `render.start` / `render.ok` NDJSON lines emit on stderr alongside the CDP observable log.

**Phase D landed.** Unified adapter entrypoint (`scripts/browser-core.mjs`): one CLI surface used by both Claude Code and Codex, with canonical operation names that match the framework contract (30 operations — see the table below). Render and control stay internal to the adapter — callers never pick an engine. The framework connector subroutine is rewritten against this surface.

**Phase E landed.** The old relay stack (`.claude/services/browser-automation/` — ~3,800 LOC of Hono server + `tamdoma-relay` Chrome extension + token auth + test suite) is deleted. The root `browser:verify` npm script, the MCP `infrastructure.browser-automation` registry entry, and the `.claude/docs/browser-automation.md` relay docs file are gone. Downstream validation subroutines (`above-the-fold`, `mobile-first`, `form-integration`, `page-speed`, `build-check`, both `visual-validation` files, and `page-section-intelligence`) migrate to canonical `browser-core` operations. `BROWSER_AUTOMATION_*` env vars, `x-browser-automation-token` headers, and the `localhost:9222` relay endpoint no longer exist anywhere outside historical `issues/` notes.

## Prerequisites

- A Chrome-family browser with remote debugging enabled (CDP path). Easiest: `browser-core.mjs launch` spawns one with a loopback-only ephemeral CDP port and a dedicated profile, then pins the runtime port file.
- Node.js 22+ (uses built-in WebSocket)
- A local Chrome-family browser available for the render path. Set `CHROME_PATH` if the binary is not discoverable via the default platform lookup.

## Layout

```
browser-core/
├── SKILL.md                        ← this file (shipped verbatim)
└── scripts/
    ├── browser-core.mjs            ← unified adapter: canonical ops, engine dispatch (Phase D)
    ├── cdp-core.mjs                ← CDP control engine (Phase B)
    ├── render.mjs                  ← internal managed-CDP render engine (Phase C)
    ├── install.mjs                 ← installer (updates both global skill locations with best-effort rollback)
    ├── uninstall.mjs               ← uninstaller
    └── verify-install.mjs          ← post-install verification
```

## Canonical Operations (framework contract)

Call these through the unified adapter. Engine selection is internal.

| Operation          | Signature                                | Path    | Summary |
|--------------------|------------------------------------------|---------|---------|
| `launch`           |                                          | CDP     | Launch a Chrome-family browser with `--remote-debugging-port=0` on `127.0.0.1`, a fixed profile, and write the runtime port file |
| `list_tabs`        |                                          | CDP     | List open tabs with unique targetId prefixes |
| `open_tab`         | `[url]`                                  | CDP     | Open a new tab (default `about:blank`) |
| `navigate`         | `<target> <url>`                         | CDP     | Navigate a tab and wait for load |
| `click`            | `<target> <selector>`                    | CDP     | Click first element matching a CSS selector |
| `click_xy`         | `<target> <x> <y>`                       | CDP     | Click at CSS pixel coordinates |
| `type`             | `<target> <text>`                        | CDP     | Insert text at the focused element |
| `eval`             | `<target> <expr>`                        | CDP     | Evaluate JavaScript in page context |
| `snapshot`         | `<target>`                               | CDP     | ARIA accessibility tree snapshot |
| `screenshot`       | `<target> [file]`                        | CDP     | Viewport screenshot (prints DPR + coord mapping) |
| `html`             | `<target> [selector]`                    | CDP     | Full-page or element outerHTML |
| `network`          | `<target>`                               | CDP     | Recent network performance entries |
| `stop`             | `[target]`                               | CDP     | Stop one or all per-tab daemons |
| `set_geolocation`  | `<target> <latitude> <longitude> [accuracy]` | CDP | Override target geolocation; clears on `stop` and daemon teardown |
| `set_locale`       | `<target> <locale> [accept-language]`    | CDP     | Override the JS-visible locale (`Emulation.setLocaleOverride`: `navigator.language`, `Intl` defaults) and the `Accept-Language` request header (`Network.setExtraHTTPHeaders`); `accept-language` defaults to `<locale>,<language>;q=0.9`; clears on `stop` and daemon teardown |
| `set_timezone`     | `<target> <timezone-id>`                 | CDP     | Override the IANA timezone (`Emulation.setTimezoneOverride`: `Date`, `Intl` timezone); clears on `stop` and daemon teardown |
| `set_viewport`     | `<target> <width> <height> [dpr] [mobile]` | CDP | Override viewport/device metrics until `stop` or daemon teardown |
| `set_user_agent`   | `<target> <user-agent-string>`           | CDP     | Override `navigator.userAgent` and client hints until `stop` or teardown |
| `emulate_device`   | `<target> <device-spec>`                 | CDP     | Apply a JSON device spec across metrics, user agent, and touch surfaces |
| `press_key`        | `<target> <key> [modifiers]`             | CDP     | Press a key on the currently focused element |
| `scroll`           | `<target> <selector\|x,y>`               | CDP     | Scroll an element into view or scroll the page by delta |
| `select_option`    | `<target> <selector> <value\|label>`     | CDP     | Choose an option in a select element by value or visible label |
| `wait_for_selector`| `<target> <selector> [state] [timeout_ms]` | CDP   | Wait for a selector to become present or absent |
| `upload_file`      | `<target> <selector> <path>`             | CDP     | Set a file input from a workspace-relative path |
| `back`             | `<target> [steps]`                       | CDP     | Navigate backward in history and wait for load |
| `reload`           | `<target> [--ignore-cache]`              | CDP     | Reload the current page and wait for load |
| `render_html`      | `<html-file\|url\|-> [--output ...] [--width N] [--height N] [--dpr N] [--format png\|jpeg] [--quality N] [--full-page] [--channel chrome]` | CDP | Render HTML/URL at exact viewport dimensions |
| `extract_text_style_evidence` | `<html-file\|url\|-> [--output ...] [--color-scheme light\|dark] [--width N] [--height N] [--dpr N]` | CDP | Extract computed text styles and background-chain evidence without applying contrast policy |
| `capture_creative` | `<html-file\|url\|-> --output <path> --width N --height N [...]` | CDP | Exact-size creative screenshot to disk |
| `render_pdf`       | `<html-file\|url\|-> --output <path> [--paper-width N] [--paper-height N] [--margin-* N] [--prefer-css-page-size]` | CDP | Print HTML/URL to PDF |

`<target>` is a targetId or an unambiguous prefix, usually discovered via `list_tabs`. Prefixes are case-insensitive.

## CLI usage

```bash
# Unified adapter (recommended for framework consumers):
node ~/.claude/skills/browser-core/scripts/browser-core.mjs --help
node ~/.claude/skills/browser-core/scripts/browser-core.mjs --self-check
node ~/.claude/skills/browser-core/scripts/browser-core.mjs list_tabs
node ~/.claude/skills/browser-core/scripts/browser-core.mjs navigate <target-prefix> https://example.com
node ~/.claude/skills/browser-core/scripts/browser-core.mjs eval <target-prefix> 'document.title'
node ~/.claude/skills/browser-core/scripts/browser-core.mjs snapshot <target-prefix>

# Render (managed CDP):
node ~/.claude/skills/browser-core/scripts/browser-core.mjs render_html ./page.html --output shot.png --width 1200 --height 628
node ~/.claude/skills/browser-core/scripts/browser-core.mjs capture_creative ./creative.html --output creative.png --width 1080 --height 1080 --format jpeg --quality 85
node ~/.claude/skills/browser-core/scripts/browser-core.mjs render_pdf ./page.html --output page.pdf --prefer-css-page-size

# Raw HTML via stdin:
echo '<html><body style="background:#0af">hi</body></html>' | \
  node ~/.claude/skills/browser-core/scripts/browser-core.mjs render_html - --output out.png --width 800 --height 450
```

Direct access to `cdp-core.mjs` and `render.mjs` remains available for operators and advanced debugging, but the adapter is the stable surface both runtimes should call.

## Error surface

All failures surface as `BrowserCoreError` subclasses with a stable `code`, a `retryable` boolean, and a structured `context`. `toJSON()` is inherited on all of them for clean tool-call serialization. Subclasses: `ChromeNotFoundError`, `ConnectionRefusedError`, `WebSocketDroppedError`, `CDPProtocolError`, `ActionFailedError`, `RenderFailedError`, `BrowserNotInstalledError`.

## Operator state

Shared runtime state lives outside the repo at `~/.tamdoma/browser-core/` (sub-paths: `runtime/`, `logs/`; `launch` defaults its profile to `runtime/browser-profile`). Per-tab daemon sockets and the `pages.json` cache live in `runtime/`. Operators vendoring the runtime scripts can redirect that runtime root with `BROWSER_CORE_RUNTIME_DIR`. On Windows, per-tab daemon IPC uses named pipes in `\\.\pipe\browser-core-<targetId>` and is not runtime-dir-rooted. The override is captured at first import of `cdp-core.mjs` and is not re-read mid-process.

Environment knobs:

- `BROWSER_CORE_QUIET` — set to `1` to suppress observable attach/detach/render NDJSON lines on stderr
- `CDP_PORT_FILE` — must point at the dedicated-profile runtime port file (`$BROWSER_CORE_RUNTIME_DIR/DevToolsActivePort`); a foreign port file is rejected with `incompatible_override`
- `--port <N>` — leading flag on `browser-core.mjs`/`cdp-core.mjs` that pins the dedicated-profile browser to CDP port `N`: fetches `/json/version`, verifies the port matches the dedicated profile browser, writes `$BROWSER_CORE_RUNTIME_DIR/DevToolsActivePort` and `browser-pin.json`, then runs the command. A foreign browser port fails with `incompatible_override`. Control path only; rejected on `launch`, `stop`, render, and meta commands
- `CDP_HOST` — override CDP host (default `127.0.0.1`)
- `BROWSER_CORE_RUNTIME_DIR` — override for the runtime-state directory (default `~/.tamdoma/browser-core/runtime/`)
- `CHROME_PATH` — override Chrome binary discovery for the render path
- `CDP_BROWSER_BINARY` — explicit Chrome-family binary for `launch` (bare name or absolute path); when unset, `launch` probes PATH for `google-chrome-stable`, `google-chrome`, `chromium`, `chromium-browser`, `brave-browser`, `microsoft-edge` in that order
- `CDP_PROFILE_DIR` — profile directory for `launch` (default `<runtime>/browser-profile`)

## Install

From the `tamdoma-framework` dev home:

```bash
bun run browser-core:install
```

Or directly:

```bash
node .claude/browser-core/scripts/install.mjs
```

The installer updates both global skill locations together. It removes the existing copy at each target and copies the payload directly from the dev home; if a later target fails, already-completed targets are rolled back on a best-effort basis (not transactional — a rollback itself can fail and is then reported on stderr). Per-target is best-effort direct-copy (no stage-and-rename) to sidestep Windows transient rename locks from Defender/OneDrive/indexer on freshly written directories.

## Uninstall

```bash
bun run browser-core:uninstall
```

Removes both installed copies. Does not touch `~/.tamdoma/browser-core/` runtime state.

## Dev home

This skill is authored at `.claude/browser-core/` inside the `tamdoma-framework` repo. Edit there, then run `browser-core:install` to propagate. The installed copies contain only `SKILL.md` and `scripts/`. The dev home also contains `package.json`, `jsconfig.json`, and `tests/` which are **not** shipped.
