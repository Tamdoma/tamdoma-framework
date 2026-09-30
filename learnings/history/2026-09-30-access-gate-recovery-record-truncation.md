# In-place updates can destroy a recovery record

Date: 2026-09-30. Leaf: emdash-access-gate. Review: slot B.

## Case

The gate creates Cloudflare Access resources and records their IDs for a later `close` command. After proving the gate, the CLI overwrites the same record with the proof before deleting the resources. Plain `writeFile` truncates that file before completing the replacement. A failed replacement therefore removes the only readable recovery state.

## Evidence

Reviewed head: `759bdf2cb5717055063a6297d3b255e4a8a0ede9`.

A local reproduction used the actual `runCheck`, `runClose`, and REST adapter with HTTP stubs. A child process had `RLIMIT_FSIZE=1024` and SIGXFSZ ignored. The smaller open record persisted, all four gate probes completed, and the larger proof-record write failed with EFBIG. The resulting 1024-byte file was incomplete JSON. Recovery raised SyntaxError before any DELETE call.

The shared atomic writer already exists at `.claude/skills/_shared/libraries/atomic-write/index.ts`. Review F1 was recorded in `issues/open/emdash-cms/emdash-runtime/emdash-access-gate/review-B.md`. The defect was not repaired during review.

## Learning

When a file is the recovery authority for external mutations, update it by replacing a complete temporary file. A failed update must preserve the last complete record. Test an interrupted or failed replacement, not only a successful write followed by a simulated later crash. Atomic replacement does not by itself solve a crash between an external create and the first durable record of its ID.
