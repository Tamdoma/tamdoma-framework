# Bun timeout reports can omit a late failure

## Case

The #705 regression test expected a child Bun run to report one timeout and one passing case. It also needed the timed-out body to resume, publish a snapshot, and clean up before the passing case checked its own state.

## Evidence

The slot B review ran the real child fixture on Bun 1.4.4. A deliberate rejection at the late snapshot call printed an unhandled error outside the cases. A separate break skipped the late cleanup. Both runs still returned exit 1 and the same per-case JUnit results as the control, with the discard root left on disk. See `check-review-b-c1-late-completion-1795065000426-324595.log` in the leaf's implementation evidence.

## Learning

When a test requires work after a timeout, check that outcome in the case that waits for it. An expected timeout and exit code describe the original case result even when its continuation fails.
