# 2026-09-26: fixture Bun.serve hangs when a child calls back during blocking spawn

## Case

`root-registry.ts` (leaf root-files) serves a hermetic npm registry via `Bun.serve`
in the fixture process. The first shape served on the main thread while the
fixture ran `bun install` via `spawnSync`: the child fetched the packument from
the parent's own server and hung forever.

## Evidence

Worker measured zero event-loop ticks during a blocking `spawnSync`, so no
main-thread server can answer while a child runs. Moving the listener into a
data-URL `Worker` thread (still `Bun.serve`, `postMessage` for packuments and
tarball buffers) fixed it; `worker.terminate()` in `stop()` leaves no
listener. Full `test:factory-update` suite (46 files) green with the worker
shape.

## Abstract learning

A fixture server must live off the thread that blocks on subprocesses whenever
a child can call back into it. Default to a `Worker`-hosted `Bun.serve` plus
explicit `stop()` for any fixture registry/stub used across `spawnSync`.
