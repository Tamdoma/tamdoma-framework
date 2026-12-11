---
name: connectors/browser-automation
type: shared
version: "4.0.0"
description: |
  Browser automation via the installed `blepsis` CLI. Attach-first CDP
  control to the operator's real Chrome, plus an internal managed-CDP render
  path for exact-size synthetic screenshots. One unified CLI, canonical
  operation names, and typed errors.
---

# Browser Automation Connector

## Purpose

Give any skill browser automation through one shared capability: `blepsis`. The framework sees one set of canonical operations. Engine routing (raw CDP for live-browser control, managed CDP for synthetic rendering) stays inside blepsis. Skills do not pick an engine and do not talk to a relay server.

## Runtime shape

- **Entrypoint (both runtimes):** `blepsis`
- **Transport:** spawned command. Each operation is `blepsis <op> <args...>`; CDP control ops accept a leading `blepsis --port <N> <op>` to pin discovery to CDP port N.
- **Discovery:** `blepsis install` links the command on PATH and the agent skills to the blepsis checkout. Keep that checkout at its installed path.
- **State:** shared runtime state is at `~/.blepsis/runtime/` (per-tab daemon sockets, `pages.json` cache).

## Prerequisites

- Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser).
- A Chrome-family browser running with remote debugging enabled. Easiest posture: run `blepsis launch` once. It spawns a Chrome-family browser with `--remote-debugging-port=0` bound to `127.0.0.1` and a dedicated profile, then pins the runtime port file. Binary resolution: `CDP_BROWSER_BINARY` wins, otherwise PATH is searched for `google-chrome-stable`, `google-chrome`, `chromium`, `chromium-browser`, `brave-browser`, `microsoft-edge` in that order. There is no approval dialog on `--remote-debugging-port` and no automation infobar without `--enable-automation`; an enterprise policy disabling remote debugging surfaces as an error.
- A local Chrome-family browser available for the render path. Set `CHROME_PATH` if the binary is not discoverable through the default platform lookup.

## Canonical Operations

One contract, two engines, routed internally. Every operation is invoked through the unified CLI: `blepsis <op> <args...>`.

### Control (live Chrome, CDP)

| Operation    | Arguments                        | Result |
|--------------|----------------------------------|--------|
| `launch`     | `[--headed]`                     | Launches a Chrome-family browser with loopback-only CDP on an ephemeral port and a dedicated profile, then writes the runtime port file. Headless by default; `--headed` shows a window. Refuses `browser_already_running` when a dedicated-profile browser is already up. A visible (headed) `launch` is the operator's; agents attach to the running browser and open their own tab instead. |
| `list_tabs`  |                                  | Table of open tabs with unique targetId prefixes. |
| `open_tab`   | `[url]`                          | Creates a new tab (default `about:blank`); prints the new targetId. An agent opens its own tab this way and closes it with `close_tab`; it never drives a tab another session opened. |
| `close_tab`  | `<target>`                       | Closes the tab the calling agent opened and stops its per-tab daemon. |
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
| `quit`       |                                  | Quits the dedicated-profile browser. The operator's step: an agent never quits a shared browser another session may be using. |

`<target>` is a `targetId` (or an unambiguous prefix) returned by `list_tabs`. Prefixes are case-insensitive.

### Render (synthetic, internal CDP)

| Operation          | Required                            | Flags |
|--------------------|-------------------------------------|-------|
| `render_html`      | `<html-file\|url\|->`               | `--output <path>` `--width N` `--height N` `--dpr N` `--format png\|jpeg` `--quality N` `--full-page` `--channel chrome` |
| `extract_text_style_evidence` | `<html-file\|url\|->`     | `--output <path>` `--color-scheme light\|dark` `--width N` `--height N` `--dpr N` `--channel chrome` |
| `capture_creative` | `<html-file\|url\|->` `--output <path>` `--width N` `--height N` | `--dpr N` `--format png\|jpeg` `--quality N` `--channel chrome` |
| `render_pdf`       | `<html-file\|url\|->` `--output <path>` | `--paper-width N` `--paper-height N` `--margin-top N` `--margin-bottom N` `--margin-left N` `--margin-right N` `--scale N` `--prefer-css-page-size` `--no-print-background` `--channel chrome` |

Source forms for render ops:

- Path to an HTML file (read and rendered as raw HTML).
- `https://…` / `http://…` / `file://…` / `data:…` URL (navigated by the isolated render browser).
- `-` reads raw HTML from stdin.

`capture_creative` and `render_pdf` always write to disk and return a JSON summary. `render_html` prints the summary to stdout when `--output` is given, or pipes the raw image bytes to stdout otherwise. `extract_text_style_evidence` returns computed text styles and background-chain evidence as JSON without applying contrast policy.

## Invocation

### Typical flow

```bash
# 0. Open the calling agent's own tab on the running dedicated browser.
#    Never pick a tab from `list_tabs` that another session opened, and
#    never launch a visible window: a headed `launch` and `quit` are the
#    operator's. If no browser is running, a control command starts the
#    dedicated browser headless.
blepsis open_tab https://example.com/docs

# Example output (the new tab's targetId):
#   806E3381

# 1. Drive that tab.
blepsis navigate 806E3381 https://example.com/docs
blepsis snapshot 806E3381
blepsis click    806E3381 'button[data-test="submit"]'
blepsis type     806E3381 'hello world'
blepsis eval     806E3381 'document.title'
blepsis screenshot 806E3381 shot.png

# 2. Close the tab this agent opened.
blepsis close_tab 806E3381
```

To pin control ops to a specific dedicated-profile CDP port:

```bash
blepsis --port 9333 list_tabs
```

### Render flow

```bash
# Exact-size creative from a local HTML file:
blepsis capture_creative ./creative.html \
  --output out.png --width 1080 --height 1080 --format png

# Raw HTML from stdin rendered at Meta feed size:
echo '<!doctype html><body style="background:#0af">hi</body>' | \
  blepsis render_html - --output meta.png --width 1200 --height 628

# Print-first PDF from a local HTML file:
blepsis render_pdf ./page.html \
  --output page.pdf --prefer-css-page-size
```

## Response shapes

- **Success:** human-readable or JSON text on stdout. Per-tab control commands also spawn a short-lived background daemon on first use; the observable attach event is a single JSON line on stderr:
  ```json
  {"ts":"2026-04-16T20:40:33.590Z","skill":"blepsis","event":"cdp.attach","targetId":"…","sessionId":"…","pid":45936}
  ```
- **Failure:** non-zero exit code, with a JSON error envelope on stderr:
  ```json
  {"name":"RenderFailedError","code":"chrome_binary_not_found","retryable":false,"message":"…","context":{"hint":"set CHROME_PATH"}}
  ```

Always inspect the `code`, not the human message. Known codes:

| Code                         | Meaning                                                                 | Retryable |
|------------------------------|-------------------------------------------------------------------------|-----------|
| `browser_already_running`    | `launch` found a live dedicated-profile browser and refused to replace it. Inspect `context.mode`, `context.pages`, `context.port`; wait for the owning step or have the operator close the idle browser, then rerun. `quit` is the operator's step. | false     |
| `incompatible_override`      | `CDP_PORT_FILE`/`CDP_HOST`/`--port` conflicts with the dedicated runtime (port file outside the runtime, non-loopback host, or a port that does not match the dedicated profile's `DevToolsActivePort`). | false     |
| `port_unreachable`           | The pinned CDP endpoint or a `--port` target failed the `/json/version` fetch. Inspect `context.reason`. | true      |
| `invalid_version_response`   | `/json/version` answered without a usable `webSocketDebuggerUrl`. Inspect `context.reason`. | false     |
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
| `engine_spawn_failed`        | The CLI couldn't spawn the sub-engine process.                          | false     |
| `daemon_foreign`             | A live daemon owned by another install was refused — run `stop` from the owning install or let it idle out. | false     |

## Environment

| Variable                 | Default       | Description |
|--------------------------|---------------|-------------|
| `CDP_PORT_FILE`          | (auto-detect) | Override path to `DevToolsActivePort`. Use when the browser writes it outside the default locations. |
| `CDP_HOST`               | `127.0.0.1`   | Override CDP host. |
| `BLEPSIS_QUIET`          | unset         | Set to `1` to suppress observable NDJSON lines on stderr. |
| `BLEPSIS_RUNTIME_DIR`    | `~/.blepsis/runtime/` | Override for the runtime-state directory. |
| `CHROME_PATH`            | (auto-detect) | Override Chrome binary discovery for the render path. |
| `CDP_BROWSER_BINARY`     | (auto-detect) | Explicit Chrome-family binary for `launch`; overrides the PATH search. |
| `CDP_PROFILE_DIR`        | `<runtime>/browser-profile` | Profile directory used by `launch`. |

## Interaction posture

Default: CSS-selector-first. Selectors stay stable across small page updates and don't require a prior snapshot round-trip. Use `snapshot` when you need to reason about page structure as an ARIA tree. Use `eval` when you need a custom query, a bulk action, or to read structured data from the page. Open your own tab with `open_tab` and close it with `close_tab` when done; a visible `launch` and `quit` are the operator's, never an agent's.

Render ops are internal and synthetic: they launch a fresh isolated headless Chrome via CDP, render HTML at a specified viewport, and close. They do not touch the operator's live tabs.

## Usage from skills

```markdown
### Step N: Drive a live tab

Invoke subroutine: connectors/browser-automation
- operation: open_tab
- url: https://example.com

(opens the agent's own tab and returns its targetId; a visible headed `launch` and `quit` are the operator's, so no agent launches a window or drives another session's tab)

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

Invoke subroutine: connectors/browser-automation
- operation: close_tab
- target: 806E3381

(close the tab this agent opened)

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

- The CLI is identical across Claude Code and Codex; both spawn `blepsis` from PATH.
- Per-tab daemons auto-exit after 20 minutes of idleness or when the tab closes.
- Any control command that connects to the dedicated browser (`list_tabs`, `open_tab`, every target command) starts it headless when none is running; `quit`, `stop`, `version`, `--self-check` and the isolated render commands start none. A visible window is the operator's: a headed `launch` and `quit` are the operator's steps, and an agent works in its own tab instead, opened with `open_tab` and closed with `close_tab`. A second `launch` refuses `browser_already_running`. `blepsis --self-check` probes both paths and reports readiness.
- Downstream issues should refer to canonical operation names in this file, not to engine specifics. Engine choice is an internal decision of blepsis.
