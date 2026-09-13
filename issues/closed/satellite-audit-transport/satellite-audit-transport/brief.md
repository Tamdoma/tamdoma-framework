# Brief: satellite-audit-transport

## What
Add the crash-reporter flag, a dedicated Lighthouse halt code, and accept a valid report on a teardown-only non-zero exit.

## Why
`test-audit-satellite-network/scripts/audit-core.ts:1036` spawns lighthouse with `--chrome-flags=--headless`; `audit-io.ts:92` turns any non-zero exit into `LIGHTHOUSE_VERSION_MISMATCH`. On Windows chrome-launcher deletes the temp profile while crashpad still holds it, the exit is non-zero, and a valid report is discarded under a misleading code.

## Done-criteria
1. The Lighthouse launch includes `--disable-crash-reporter`; a unit test asserts the flag string.
2. The lighthouse call uses a dedicated halt code (`LIGHTHOUSE_RUN_FAILED`) distinct from version detection; `LIGHTHOUSE_VERSION_MISMATCH` is raised only by the version check.
3. For the lighthouse call only, a non-zero exit with parseable report JSON on stdout is accepted and the exit is logged as a warning; a non-zero exit without a valid report halts.
4. Tests cover flag presence, valid-JSON-on-nonzero acceptance, and halt on invalid output.
