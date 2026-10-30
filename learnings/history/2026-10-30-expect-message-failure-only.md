# bun:test expect message prints only on failure

Date: 2026-10-30

## Case

Leaf capture-settle-trace (chart capture-settle-order, GitHub #495): two
capture-settle cases needed ordered Node-side page events printed in the
failure only when an expected digest is missing. Three candidate
mechanisms: console.log (fires on green too, violating criterion 2), a
try/catch rethrow (extra machinery), and bun's `expect(actual, message)`
second argument. The message argument won: zero added output on green,
trace attached at the assertion site.

## Evidence

Scratch run on bun 1.4.4: `expect(undefined, "TRACE-HEADER\n +0ms page close\n +5ms captureSite returned").toBe("abc")`
prints the message above `Expected:`/`Received:` only when the assertion
fails. Leaf runs: `capture-trace-break` (exit 1) printed the full trace
under the failure; `capture-trace-green` (exit 0) printed zero
`capture trace` lines.

## Learning

For diagnostics that must appear only in failure output (traces for
flake-prone browser/network tests), pass the rendered text as the
bun:test `expect` message argument instead of logging unconditionally or
wrapping assertions in try/catch.
