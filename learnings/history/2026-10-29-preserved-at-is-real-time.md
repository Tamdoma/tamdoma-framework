# preserved_at is real-time: a far-future prune tick deletes what it just preserved

## Case

phase-leave-retention's rewrite of `close-attempt-records.test.ts` first kept the old
shape: `openDeclaredOutputWindow` called with `now = Date.now() + TTL + 5000`. Under the new
TTL arm the assertion "the preserved attempt still exists" failed — the same tick that
preserved the dispatch also deleted the fresh attempt.

## Evidence

- `preserveAttemptRecord` stamps `preserved_at: Date.now()` (real time) inside the
  mutation, while `pruneSkillDispatches(state, now)` compares `preserved_at + TTL <= now`
  against the *parameter*.
- A tick at `now + TTL + 5000` therefore satisfies the horizon for a record preserved
  milliseconds earlier in the same call — correct behavior under the leaf contract, not a
  bug in the arm.
- The corrected test ticks at `Date.now()`; the fresh attempt survives inside its horizon.

## Learning

Time parameters and wall-clock stamps mix in the hook-state machinery. When a test
advances `now` past a TTL, any record written during that same call carries a real-time
stamp and stays inside its horizon. Assert survival with a real-time tick, and assert
deletion either with a pre-aged `preserved_at` or a second tick — not with a single jump
that spans both creation and expiry.
