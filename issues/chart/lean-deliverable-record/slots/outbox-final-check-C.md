# Outbox final-shape check, slot C

Slot C, 2026-12-05. Read `outbox-final-shape.md` and `lean-walk-control/forks/owner.md` (`## Taken`). Defects only; no other file edited.

- **D1 · `1a` contradicts `lean-walk-control/forks/owner.md` (`## Taken` 1–3) and fails to serialize the outbox writer.**
  - *Evidence:* `1a` says "drops bytes after the last committed newline; read, compare and append run under the workspace owner of lean-walk-control (`forks/owner.md`)". `forks/owner.md` (`## Taken` 1–3) deletes `session-lease.ts` and replaces it with a live-process PID check (nearest `claude` ancestor PID + start time + boot id + epoch), NOT a mutual-exclusion lock. Under `owner.md` 2, a no-ancestor caller (operator shell or CI) is refused while a live Claude session owns the workspace unless it transfers ownership.
  - *Consequence:* (1) Two concurrent calls from the same Claude session share the same `claude` PID, so `owner.md` admits both at once — one writer's tail truncation (`drops bytes after the last committed newline`) can destroy the other writer's in-flight append, and read-compare-append still races. (2) Running standalone catch-up from an operator shell while a walk is live either fails or steals walk ownership from the live Claude session (and couples D1/D2 to `lean-walk-control` L7 instead of L4/L5).
  - *Fix:* Serialize truncate/read/compare/append with a small exclusive lock file beside `outbox/deliverables.jsonl` (handling no-newline torn first line as offset 0), independent of `forks/owner.md`.

- **D2 · `6a` (with `2a`) cannot enforce "never serves an older line for it as current" across a schema bump.**
  - *Evidence:* `6a` allows a future version (`v2+`) to change meanings/shape while requiring a `v1` reader to suppress older `v1` lines for that record; `2a` compares only against the newest line for that key and does not guard against writing a `v1` line after an unsupported `v2+` line.
  - *Consequence:* (1) If `v2` changes the key shape, a `v1` reader cannot tell which `v1` record to suppress and silently serves stale `v1` data. (2) If an older `v1` projector runs catch-up after a `v2` line exists for that key, appending a `v1` line makes the stale `v1` line the newest line and resurrects it.
  - *Fix:* Freeze top-level `schema` and `record_id` as the version-invariant outer envelope (if an unsupported line has no readable `record_id`, fail/taint the read instead of serving `v1` lines), and have a `v1` writer skip/report any `record_id` whose newest line carries an unsupported `schema`.
