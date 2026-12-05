# Note final-shape check, slot B

Slot B, 2026-12-05. Read `note-final-shape.md`. Checked the named proof fixture exists and holds the cited value (it does: `competitor_benchmark.competitor_count` is 2). Four defects. Everything else: no defect.

- N1 · 1a, "the projector ... projects `note: null` with a warning when [the shape checks] fail". This can withdraw a note that was already recorded.
  Evidence: `forks/outbox.md` `## Taken` 2a: a run appends whenever its line differs from the newest line for that key. A visit whose newest line holds an accepted client note, and whose note file now fails a check, projects `note: null`. That differs, so a header-only line is appended and becomes the newest.
  Consequence: a hand edit that breaks the file removes a recorded client note. Worse, a later framework release that adds or tightens one check removes every older note that fails it, at the next catch-up, with only warnings.
  Fix: when the note file fails, the projector keeps the note from the newest outbox line. It projects `note: null` only for a visit that has no recorded note yet.

- N2 · 5a, "hashes each cited file at submission ... a mismatch refuses that submission". This also blocks a later revision that does not touch the citation.
  Evidence: `forks/outbox.md` `## Taken` 4a accepts that cited files are overwritten by later runs. 2a expects a note to change audience more than once (client, internal, client).
  Consequence: once a source file is overwritten, a note with a table can no longer be revised, not even to fix the summary or change `audience`, unless the model deletes a table that was correct when recorded.
  Fix: a citation that is identical to one in the newest recorded note for that key (same source, same rows) is not hashed again. Only new or changed citations are hashed.

- N3 · Proof done-criteria, "a source file's text below the marker does not appear in a fixture note". This proves nothing as written.
  Evidence: 3a says the source side is teaching text only, so no code removes that text. A fixture note is written by the test's author. The case cannot fail on a broken copy, which walk control's acceptance walk requires of every case (`issues/chart/lean-walk-control/forks/leaves.md` `## Taken` 1). If a model wrote the note instead, the case would hold an expected value for a model's wording, which the standing design rule forbids.
  Consequence: a permanent test with no failing state, against the operator's 2026-12-03 correction (few tests that prove something).
  Fix: drop that half. Keep "a client note holding the marker is refused".

- N4 · 1a, "same format stored and submitted" with "the raw key in the frontmatter". The stored file has a key in its frontmatter. The submitted file gets its key from the command argument.
  Consequence: a model that reads a stored note, edits it and submits it sends a frontmatter key too. The shape does not say what happens when that key differs from the argument.
  Fix: the argument is the key. A submitted frontmatter key that differs is refused.
