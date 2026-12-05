# Outbox final-shape check 2, slot B

Slot B, 2026-12-05. Read `outbox-final-shape-2.md` and `outbox-final-shape.md`. Three defects in the corrections. The projector correction: no defect.

- N1 · 1a writer, the lock file. Two faults in "holding the holder's pid; a lock whose pid is not alive is removed".
  - A pid alone is reused by the system. Walk control stores pid, process start time and boot id for this reason (`issues/chart/lean-walk-control/forks/owner.md` `## Taken` 1). If an unrelated live process gets the old pid, the lock is never removed. Every append then fails, the advance only warns, and the outbox stops growing with no stop anywhere.
  - Removing a stale lock races. Two callers both see the dead pid. The first removes it and creates its own lock. The second then removes that fresh lock and creates another. Both now hold it. Outside source: Resham Joshi, arXiv 2611.19960, 2026-11-15, section 3.4: "a stale lock must be taken over, which has races".
  - Fix, either one: (a) a kernel file lock, which the system releases when the holder dies, so there is nothing stale to take over. (b) keep the lock file, store the same three values as the owner, and take over by an atomic rename of the stale file, not remove then create. Also state what a caller does when the lock is held (wait with a bound, or skip and let catch-up do it).

- N2 · 6a, "a reader meeting a line with no readable `record_id` reports the file as damaged". This clashes with 1a, "readers take the newest complete line per record id".
  Evidence: the lock in the corrected 1a covers the advance, the note command and catch-up. Readers are not in that list. A reader that runs during an append sees an incomplete last line, which has no readable `record_id`.
  Consequence: a normal read during a normal append reports the whole file as damaged and serves nothing.
  Fix: an incomplete last line (no closing newline) is skipped, as 1a already says. "Damaged" applies only to a complete line with no readable `record_id`.

- N3 · 6a, "a writer finding that a record's newest line has an unsupported `schema` writes nothing for it". "Unsupported" does not say newer or older.
  Evidence: the kept 6a says a changed meaning gets a new version with no converter. After such a change, the newest line of every existing record has the old version name.
  Consequence: if the old name counts as unsupported, the new writer writes nothing for every record that already exists, and a late or revised note for those visits can never be recorded. Before N8 that is every record. It also contradicts 2a, where a rerun appends whenever its line differs from the newest one.
  Fix: the writer holds back only when the newest line's `schema` is a name it does not know (written by a newer release). An earlier name it knows is just a different line, so it appends its current-version line.
