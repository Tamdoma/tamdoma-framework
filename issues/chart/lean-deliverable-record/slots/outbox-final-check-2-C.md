# Outbox final-shape check 2, slot C

Slot C, 2026-12-05. Read `outbox-final-shape-2.md` (holding `outbox-final-shape.md` in context). Defects in the corrections only; no other file edited.

- **D1 · `1a writer` dropped `phase-records.jsonl` from the in-lock reread.**
  - *Evidence:* `outbox-final-shape.md` `1a` required rereading "their inputs inside it", while `outbox-final-shape-2.md` `1a writer` narrows this to "rereads the newest line for the key and the current note file". Yet `1a projector` takes `(phase-record line, note or none)`, and `lean-walk-control/forks/record.md` (`## Taken` 1) allows a crash retry to append a corrected line for the same visit key to `phase-records.jsonl`.
  - *Consequence:* A caller holding an older phase-record line `H1` that waits on the lock while a retry appends `H2` to `phase-records.jsonl` and `deliverables.jsonl` will compare stale `H1` against newest `H2`, see a mismatch, and append `H1` on top of `H2`, regressing the outbox.
  - *Fix:* Inside the lock, reread the effective `phase-records.jsonl` line for the key alongside the newest outbox line and the current note file (and skip if the visit is now open).

- **D2 · `1a writer` stale-lock removal has an `O_EXCL`-then-write empty-file window.**
  - *Evidence:* `1a writer` says "created exclusively, holding the holder's pid; a lock whose pid is not alive is removed". Creating a lock file with `O_CREAT|O_EXCL` and then writing the PID leaves a window where the file exists with 0 bytes.
  - *Consequence:* A second concurrent writer seeing an empty/unparsed lock file and treating it as "pid not alive" unlinks a live lock and breaks mutual exclusion right before tail truncation.
  - *Fix:* Populate the PID in a temp file and publish the lock atomically via `link` (or refuse to unlink an empty/unparseable lock unless older than a stale-empty window; only unlink parsed PIDs confirmed dead via `ESRCH`).

- **D3 · `6a` contradicts `1a` on an incomplete (torn) trailing line.**
  - *Evidence:* `1a` (`outbox-final-shape.md`) specifies "readers take the newest complete line per record id" (skipping an unterminated torn tail), whereas `6a` (`outbox-final-shape-2.md`) says "a reader meeting a line with no readable `record_id` reports the file as damaged instead of serving lines from it".
  - *Consequence:* A mid-append crash leaving a truncated last fragment without `\n` has no readable `record_id`, so `6a` as written refuses to serve any record from the file instead of letting `1a` skip the incomplete tail.
  - *Fix:* Scope `6a`'s damaged-file refusal to any **complete (newline-terminated)** line with no readable `record_id`, keeping an unterminated trailing fragment under `1a`'s incomplete-tail rule.
