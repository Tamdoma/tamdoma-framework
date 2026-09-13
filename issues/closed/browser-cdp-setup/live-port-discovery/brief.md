# Brief: live-port-discovery

## What
Change `getWsUrl` in `cdp-core.mjs` (line 273) so it iterates every existing candidate from `devToolsCandidatePaths()` in order, probes each with the existing `/json/version` request, and uses the first that answers; a candidate that does not answer is skipped and listed in the error context. When no candidate answers, throw `ChromeNotFoundError` listing the searched paths and the dead candidates. Outcome: a stale port file from another browser profile no longer wins over a live one.

## Why
Discovery takes the first existing file without checking it. A stale file in the default Chrome profile made every attach fail with `connection_refused` while a live Chromium was running.

## Operator inputs
None.

## Done-criteria
1. A unit test with two temporary port files, the first pointing at a closed port and the second at a test HTTP server answering `/json/version`, resolves to the second.
2. A unit test with only dead candidates throws `ChromeNotFoundError` whose context lists each dead candidate with its port.
3. The runtime port file written by `--port` or `launch` is probed first, as today.
4. Existing browser-core tests pass.
