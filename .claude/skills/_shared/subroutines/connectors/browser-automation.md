---
name: connectors/browser-automation
type: shared
version: "3.1.0"
description: |
  Browser automation via the `browser-core` checkout adapter. Attach-first CDP
  control to the operator's real Chrome, plus an internal managed-CDP render
  path for exact-size synthetic screenshots. One unified adapter CLI,
  canonical operation names, and typed errors.
---

# Browser Automation Connector

## Purpose

Give any skill browser automation through one shared capability: `browser-core`. The framework sees one set of canonical operations. Engine routing (raw CDP for live-browser control, managed CDP for synthetic rendering) stays inside the core. Skills do not pick an engine and do not talk to a relay server.

## Runtime shape

- **Entrypoint (both runtimes):** `$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs`
- **Transport:** node subprocess. Each operation is `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op> <args...>`.
- **Discovery:** the adapter runs from the repo checkout; a checkout is required at runtime.
- **State:** shared runtime state is at `~/.tamdoma/browser-core/runtime/` (per-tab daemon sockets, `pages.json` cache).

## Prerequisites

- A Chrome-family browser running with remote debugging enabled. Easiest posture: run `browser-core.mjs launch` once. It spawns a Chrome-family browser with `--remote-debugging-port=0` bound to `127.0.0.1` and a dedicated profile, then pins the runtime port file. Binary resolution: `CDP_BROWSER_BINARY` wins, otherwise PATH is searched for `google-chrome-stable`, `google-chrome`, `chromium`, `chromium-browser`, `brave-browser`, `microsoft-edge` in that order. There is no approval dialog on `--remote-debugging-port` and no automation infobar without `--enable-automation`; an enterprise policy disabling remote debugging surfaces as an error.
- Node.js 22+ available on PATH.
- A local Chrome-family browser available for the render path. Set `CHROME_PATH` if the binary is not discoverable through the default platform lookup.

## Canonical Operations

One contract, two engines, routed internally. Every operation is invoked through the unified adapter: `browser-core.mjs <op> <args...>`.

### Control (live Chrome, CDP)

| Operation    | Arguments                        | Result |
|--------------|----------------------------------|--------|
| `launch`     |                                  | Launches a Chrome-family browser with loopback-only CDP on an ephemeral port and a dedicated profile, then writes the runtime port file. |
| `list_tabs`  |                                  | Table of open tabs with unique targetId prefixes. |
| `open_tab`   | `[url]`                          | Creates a new tab (default `about:blank`); prints the new targetId. |
| `navigate`   | `<target> <url>`                 | Navigates the tab and waits for load. |
| `click`      | `<target> <selector>`            | Clicks the first element matching a CSS selector. |
| `click_xy`   | `<target> <x> <y>`               | Clicks at CSS pixel coordinates. |
| `type`       | `<target> <text>`                | Inserts text at the currently focused element. |
| `eval`       | `<target> <expr>`                | Evaluates JavaScript in the page context; prints the result. |
| `snapshot`   | `<target>`                       | Returns an ARIA accessibility tree. |
| `screenshot` | `<target> [file]`                | Captures the viewport; prints DPR + coordinate mapping. |
| `html`       | `<target> [selector]`            | Prints full-page or element outerHTML. |
| `network`    | `<target>`                       | Prints recent network performance entries. |
| `stop`       | `[target]`                       | Stops one or all per-tab daemons. |
| `set_geolocation` | `<target> <latitude> <longitude> [accuracy]` | Overrides the active target's geolocation via CDP; `accuracy` defaults to 100 meters and the override clears on `stop` / daemon teardown. |
| `set_locale` | `<target> <locale> [accept-language]` | Overrides the JS-visible locale (`Emulation.setLocaleOverride`) and the `Accept-Language` request header (`Network.setExtraHTTPHeaders`); the header defaults to `<locale>,<language>;q=0.9` and the override clears on `stop` / daemon teardown. |
| `set_timezone` | `<target> <timezone-id>` | Overrides the IANA timezone (`Emulation.setTimezoneOverride`); clears on `stop` / daemon teardown. |
| `set_viewport` | `<target> <width> <height> [dpr] [mobile]` | Overrides viewport/device metrics until `stop` / daemon teardown. |
| `set_user_agent` | `<target> <user-agent-string>` | Overrides `navigator.userAgent` and client hints until `stop` / daemon teardown. |
| `emulate_device` | `<target> <device-spec>`       | Applies a JSON device spec across metrics, user agent, and touch surfaces. |
| `emulate_media` | `<target> <reduced-motion\|none>` | Overrides `prefers-reduced-motion` via `Emulation.setEmulatedMedia` (`none` clears); clears on `stop` / daemon teardown. |
| `set_script_enabled` | `<target> <true\|false>` | Toggles script execution via `Emulation.setScriptExecutionDisabled`; clears on `stop` / daemon teardown. |
| `press_key`  | `<target> <key> [modifiers]`     | Presses a key on the currently focused element; modifiers are `alt`, `ctrl`, `meta`, and/or `shift`. |
| `scroll`     | `<target> <selector\|x,y>`       | Scrolls an element into view by selector, or scrolls the page by CSS-pixel delta. |
| `wheel`      | `<target> <dx> <dy>`             | Scrolls via a synthesized wheel gesture with the given deltas. |
| `select_option` | `<target> <selector> <value\|label>` | Selects an option in a `<select>` by value or visible label. |
| `wait_for_selector` | `<target> <selector> [state] [timeout_ms]` | Waits for a selector to become `present` or `absent`. |
| `upload_file` | `<target> <selector> <path>`    | Sets a file input from a workspace-relative path; absolute and escape paths are rejected. |
| `back`       | `<target> [steps]`               | Navigates backward in history and waits for load. |
| `reload`     | `<target> [--ignore-cache]`      | Reloads the current page and waits for load. |

`<target>` is a `targetId` (or an unambiguous prefix) returned by `list_tabs`. Prefixes are case-insensitive.

### Render (synthetic, internal CDP)

| Operation          | Required                            | Flags |
|--------------------|-------------------------------------|-------|
| `render_html`      | `<html-file\|url\|->`               | `--output <path>` `--width N` `--height N` `--dpr N` `--format png\|jpeg` `--quality N` `--full-page` `--channel chrome` |
| `capture_creative` | `<html-file\|url\|->` `--output <path>` `--width N` `--height N` | `--dpr N` `--format png\|jpeg` `--quality N` `--channel chrome` |
| `render_pdf`       | `<html-file\|url\|->` `--output <path>` | `--paper-width N` `--paper-height N` `--margin-top N` `--margin-bottom N` `--margin-left N` `--margin-right N` `--scale N` `--prefer-css-page-size` `--no-print-background` `--channel chrome` |

Source forms for render ops:

- Path to an HTML file (read and rendered as raw HTML).
- `https://…` / `http://…` / `file://…` / `data:…` URL (navigated by the isolated render browser).
- `-` reads raw HTML from stdin.

`capture_creative` and `render_pdf` always write to disk and return a JSON summary. `render_html` prints the summary to stdout when `--output` is given, or pipes the raw image bytes to stdout otherwise.

## Invocation

### Resolve the entrypoint

Run the adapter from the repo checkout:

```bash
node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" list_tabs
```

For repeated calls, pin it once:

```bash
ENTRY="$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs"
```

### Typical flow

```bash
# 1. Discover tabs and pick one by its prefix.
node "$ENTRY" list_tabs

# Example output:
#   806E3381   active   Example — Docs            https://example.com/docs
#   BE552364            New Tab                   chrome://newtab/

# 2. Drive that tab.
node "$ENTRY" navigate 806E3381 https://example.com/docs
node "$ENTRY" snapshot 806E3381
node "$ENTRY" click    806E3381 'button[data-test="submit"]'
node "$ENTRY" type     806E3381 'hello world'
node "$ENTRY" eval     806E3381 'document.title'
node "$ENTRY" screenshot 806E3381 shot.png
node "$ENTRY" stop     806E3381
```

### Render flow

```bash
# Exact-size creative from a local HTML file:
node "$ENTRY" capture_creative ./creative.html \
  --output out.png --width 1080 --height 1080 --format png

# Raw HTML from stdin rendered at Meta feed size:
echo '<!doctype html><body style="background:#0af">hi</body>' | \
  node "$ENTRY" render_html - --output meta.png --width 1200 --height 628

# Print-first PDF from a local HTML file:
node "$ENTRY" render_pdf ./page.html \
  --output page.pdf --prefer-css-page-size
```

## Response shapes

- **Success:** human-readable or JSON text on stdout. Per-tab control commands also spawn a short-lived background daemon on first use; the observable attach event is a single JSON line on stderr:
  ```json
  {"ts":"2026-04-16T20:40:33.590Z","skill":"browser-core","event":"cdp.attach","targetId":"…","sessionId":"…","pid":45936}
  ```
- **Failure:** non-zero exit code, with a JSON line on stderr matching `BrowserCoreError.toJSON()`:
  ```json
  {"name":"RenderFailedError","code":"chrome_binary_not_found","retryable":false,"message":"…","context":{"hint":"set CHROME_PATH"}}
  ```

Always inspect the `code`, not the human message. Known codes:

| Code                         | Meaning                                                                 | Retryable |
|------------------------------|-------------------------------------------------------------------------|-----------|
| `chrome_not_found`           | No live `DevToolsActivePort`: every existing file's port failed the `/json/version` probe. Inspect `context.dead_candidates`; run `launch` or start Chrome with remote debugging. | false     |
| `browser_not_installed`      | `launch` found no Chrome-family binary. Set `CDP_BROWSER_BINARY`.     | false     |
| `browser_launch_failed`      | `launch` spawned the browser but it failed before announcing a CDP port. | true      |
| `connection_refused`         | Port file pointed at an endpoint that wouldn't accept the WebSocket.    | true      |
| `websocket_dropped`          | The CDP socket was dropped mid-command. Reconnect and retry.            | true      |
| `cdp_protocol_error`         | Chrome returned a protocol-level error. Inspect `context.chrome_error`. | false     |
| `action_failed`              | A control primitive failed (selector missed, timeout, …).               | mixed (see `retryable`) |
| `prefix_not_found`           | Target prefix didn't match any tab.                                     | false     |
| `prefix_ambiguous`           | Target prefix matched multiple tabs. Use a longer prefix.               | false     |
| `render_failed`              | Render failed after CDP setup or output handling.                       | false     |
| `chrome_binary_not_found`    | Chrome discovery exhausted for the render path.                         | false     |
| `chrome_launch_failed`       | Render Chrome failed to start or attach cleanly.                        | true      |
| `navigation_failed`          | URL navigation or HTML document injection failed.                       | false     |
| `screenshot_failed`          | Screenshot capture failed after page setup.                             | false     |
| `invalid_options`            | Render options failed validation (nonpositive viewport, missing source, …). | false     |
| `invalid_port_file`          | `DevToolsActivePort` content was malformed. Surfaces only as a `dead_candidates` reason on `chrome_not_found`, never thrown top-level. | false     |
| `engine_spawn_failed`        | Adapter couldn't spawn the sub-engine process.                          | false     |
| `daemon_foreign`             | A live daemon owned by another checkout path, or a legacy unowned daemon, was refused — run `stop` from the owning checkout or let it idle out. | false     |

## Environment

| Variable                 | Default       | Description |
|--------------------------|---------------|-------------|
| `CDP_PORT_FILE`          | (auto-detect) | Override path to `DevToolsActivePort`. Use when the browser writes it outside the default locations. |
| `CDP_HOST`               | `127.0.0.1`   | Override CDP host. |
| `BROWSER_CORE_QUIET`     | unset         | Set to `1` to suppress observable NDJSON lines on stderr. |
| `CHROME_PATH`            | (auto-detect) | Override Chrome binary discovery for the render path. |
| `CDP_BROWSER_BINARY`     | (auto-detect) | Explicit Chrome-family binary for `launch`; overrides the PATH search. |
| `CDP_PROFILE_DIR`        | `<runtime>/browser-profile` | Profile directory used by `launch`. |

Authentication in the relay era (`BROWSER_AUTOMATION_TOKEN`, `x-browser-automation-token`) is gone. The new core attaches directly to the operator's Chrome via CDP; trust is established by the browser's one-time "Allow debugging?" per-tab prompt.

## Interaction posture

Default: CSS-selector-first. Unlike the old relay's snapshot-ref contract, selectors stay stable across small page updates and don't require a prior snapshot round-trip. Use `snapshot` when you need to reason about page structure as an ARIA tree. Use `eval` when you need a custom query, a bulk action, or to read structured data from the page.

Render ops are internal and synthetic: they launch a fresh isolated headless Chrome via CDP, render HTML at a specified viewport, and close. They do not touch the operator's live tabs.

## Usage from skills

```markdown
### Step N: Drive a live tab

Invoke subroutine: connectors/browser-automation
- operation: list_tabs

(pick the target prefix from the table)

Invoke subroutine: connectors/browser-automation
- operation: navigate
- target: 806E3381
- url: https://example.com

Invoke subroutine: connectors/browser-automation
- operation: snapshot
- target: 806E3381

Invoke subroutine: connectors/browser-automation
- operation: click
- target: 806E3381
- selector: button[data-test="submit"]

### Step N+1: Capture a pixel-exact creative

Invoke subroutine: connectors/browser-automation
- operation: capture_creative
- source: ./creative.html
- output: ./out/creative-1080.png
- width: 1080
- height: 1080
- format: png
```

## Notes

- The adapter is identical across Claude Code and Codex; both run from the repo checkout.
- Per-tab daemons auto-exit after 20 minutes of idleness or when the tab closes.
- The core does not auto-spawn Chrome on attach, but `launch` spawns one on demand. Error codes (`chrome_not_found`, `connection_refused`) are explicit when Chrome isn't reachable.
- Downstream issues should refer to canonical operation names in this file, not to engine specifics. Engine choice is an internal decision of `browser-core`.
