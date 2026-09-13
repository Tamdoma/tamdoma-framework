# Brief: browser-port

## What
browser-core exposes its CDP port through a port file or --port flag.

## Why
Intake A55. `cdp-core.mjs:132,223-277` accepts only the `CDP_PORT_FILE` env; there is no `--port` and no written DevToolsActivePort.

## Done-criteria
1. `browser-core.mjs` writes DevToolsActivePort under its run directory and accepts `--port`; `cdp-core.mjs` reads either.
2. A fixture launch with `--port` connects; one with the port file connects.
