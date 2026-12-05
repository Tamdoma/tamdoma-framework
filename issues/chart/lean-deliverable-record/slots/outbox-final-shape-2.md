# Outbox fork, proposed final shape 2 (A's pick), 2026-12-05

Same as outbox-final-shape.md except these corrections from the final check (marked):

1a writer [B N1, C D1, D]: one exclusive lock file beside `deliverables.jsonl` (created exclusively, holding the holder's pid; a lock whose pid is not alive is removed, an objective fact) serializes truncate, read, compare and append for every caller: the advance, the note command and a catch-up run. Inside the lock the writer drops bytes after the last committed newline (a torn first line means offset 0), rereads the newest line for the key and the current note file, then appends. The outbox lock is independent of lean-walk-control's owner (forks/owner.md); a caller with no Claude ancestor may run catch-up, because the outbox is not the tuple.
1a projector [B N2, D]: the caller removes every open visit (all `parallel-with` members of the open slot and both frames during an `invokes_blueprint` call) before calling the projector; the projector stays a pure function of (phase-record line, note or none).
6a [C D2]: `schema` and `record_id` are the fixed outer envelope of every version. A writer finding that a record's newest line has an unsupported `schema` writes nothing for it and reports it; a reader meeting a line with no readable `record_id` reports the file as damaged instead of serving lines from it.
