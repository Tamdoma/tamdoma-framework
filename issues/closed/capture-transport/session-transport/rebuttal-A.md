# Rebuttal A: session-transport

Both positions land on the same architecture: lazy `blepsis serve` child per canonical runtime dir inside `bc()`, a one-shot path for everything outside the accepted set, an `ambiguous` failure class that bypasses `bcTransient`, registry keyed by realpath, unref'd handles, adapted NDJSON fakes, and the two-channel shim for criteria 1/9. The differences are four small resolutions and three adoptions, not an architecture fork.

## Resolutions

- F1 (malformed/unattributable response lines): B wants an invalid protocol response settled as a named transport failure; my draft discarded it. Resolved against the criterion text: criterion 5 measures "answers nothing," and an unmatchable line is not an answer. Discard the line, and — this is the part B's framing gets right — do not let it reset the silence window. Only a response that settles a pending id counts as an answer. A corrupt-but-chatty child then dies exactly like a silent one: pending requests fail on their own 30 s deadlines and the watchdog fires. No new failure class; the existing deadline machinery already bounds the damage. Both `ambiguous` and `serve_refused`/`unknown_command` envelopes remain the only named session-level diagnostics (criterion 8).

- F2 (owner death): B suggests preferring existing ownership tags/reaper support; the design names the simpler mechanism — "its stdin closing on owner death ends serve (exit 0 on stdin end, serve-session criterion 5)." Hold EOF: process death closes the pipes, serve drains pending and exits 0. A reaper tag would SIGKILL mid-drain and could interrupt an op the design explicitly lets finish. "No serve outlives its browser runtime" reads on the runtime dir, which owner death does not remove; a drained serve exits within its own request bounds. No new watcher, no env tags on the session child.

- F3 (silence reset): B is right that my "any stdout data bumps lastActivity" is wrong — junk bytes would keep a dead session alive. Adopted: `lastAnswer` advances only when a response resolves a pending id. This makes F1 and the watchdog share one definition of "answer."

- F4 (session registry removal order): Adopted from B — `closeSession` removes the registry entry before ending stdin, so a racing `bc()` can never join a doomed session and instead spawns a fresh child for a still-live runtime.

## Adoptions (conceded details, not forks)

- B's bounded teardown sharpens mine: `closeSession` ends stdin, lets in-flight responses keep resolving pending ids during drain (semantic honesty — a completed op gets its real result), and kills the child if it has not exited within a bound (~OP_TIMEOUT_MS + grace) after stdin end. Covers "close with pending work" without a new lifecycle subsystem.
- B's case-browser assertion: after `closeCaseBrowser`, assert a subsequent accepted op on the parent's `runtimeDir` succeeds on the same session — counts one `blepsis serve` process for the runtime before and after. Cheap, directly proves criterion 7's middle clause. Adopted over my "optional" note.
- B's deliberate-break requirement: per-op routing break must fail the process-log assertion (A1) and replay/serialization/deadline defects each shown rejected (A2). Matches standing design's deliberate-break rule; adopted as plan verification, not just test assertions.
- Header comment fix: `page-measure.mjs`'s "Page ops spawn `blepsis` from PATH" claim dies with the change; updated in the same edit (B's doc point, adopted).

## Where B overreaches, resolved

- "Invalid protocol response is a named transport failure": rejected as a distinct failure class — see F1. An unattributable line cannot carry an id, so it cannot settle a specific request anyway; the deadlines do the work.
- "Prefer existing ownership tags": declined — see F2. The design pre-decided the mechanism; adding reaper tags widens the kill surface (the session child would die with the run owner, not just its browser owner) without a criterion requiring it.

## Agreed without change

- Request deadline per pending id, removed on expiry, late reply discarded by the deleted id.
- Only returned `retryable: true` envelopes enter `bcTransient`'s two retries with 2 s waits; timeouts, exits, write failures, malformed lines never do.
- Old-blepsis detection: child exits having answered nothing with the `unknown command` signature → named failure carrying `BLEPSIS_INSTALL`; spawn error keeps `spawnError` path; zero accepted-op one-shot launches asserted.
- One-shot set unchanged: `--port <n> list_tabs`, bare/multi-target `stop`, direct `list_tabs`, `new_tab`; no arg normalization, no fallback.
- Criteria 2/3 recipe: detached base worktree, installed deps, PNG `cmp` + normalized JSON diff on the fixture in both card modes; Stopsol scratch copy, exit-0 + inventory equality + recorded wall times, head < base, no value comparison.
- Serial-solo shape: one product file and interdependent test files collapse waves to single units.
