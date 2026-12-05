# Note final-shape check, slot C

Slot C, 2026-12-05. Read `note-final-shape.md` (holding `forks/outbox.md` `## Taken` and `standing-design.md` in context) and checked the `findings.json` fixture path on disk (exists; `competitor_benchmark.competitor_count` = 2). Defects only; no other file edited.

- **D1 · `Proof done-criteria` sentinel check contradicts `3a` and `standing-design.md`.**
  - *Evidence:* `Proof done-criteria` requires that "a source file's text below the marker does not appear in a fixture note", while `3a` rejects a source-read helper ("Source side: teaching text to use only content above the marker; Standing dissent: D"). Under `3a`, no script ever reads the source markdown file's text (`5a` only hashes bytes). `standing-design.md` forbids expected-value tests or dedicated paid model calls for model adherence ("the reviewing seat reads it on a run the leaf makes anyway... and the leaf states what stays unproven").
  - *Consequence:* As a scripted fixture test, checking that a handwritten fixture note omits a string from a source file no code reads is vacuous; as a live model test, adding a paid call to assert output text contradicts `standing-design.md`.
  - *Fix:* Keep the deterministic test on `deliverable-note` refusing a `client` note holding `<!-- METADATA -->`; verify source-side adherence by inspecting a run the chart makes anyway (or state teaching-text adherence as unproven by scripted tests).

- **D2 · `1a` save-then-project order clashes with `forks/outbox.md` `## Taken` `6a` (unknown schema hold-back).**
  - *Evidence:* `1a` saves `outbox/notes/<encoded key>.md` atomically and "then runs the projection". `forks/outbox.md` (`## Taken` `6a`) requires a writer to hold back and write nothing for a record whose newest outbox line carries an unknown `schema`.
  - *Consequence:* Running a `v1` `deliverable-note` against a record whose newest line is `v2` overwrites `outbox/notes/<encoded key>.md` on disk while appending nothing to `deliverables.jsonl`, leaving the note file and outbox silently out of sync.
  - *Fix:* Inside the lock, check the `6a` unknown-schema guard before writing `outbox/notes/<encoded key>.md`; refuse and write nothing when the record's newest outbox line has an unsupported `schema`.

- **D3 · `3a` phrasing `"holds the literal <!-- METADATA --> line"` under-matches single-line fields (`summary`, `table text`).**
  - *Evidence:* `3a` applies `"holds the literal <!-- METADATA --> line"` to `summary`, `body`, and table text, yet `summary` and table cells (`title`, `columns`, `rows`) are single-line scalars in frontmatter.
  - *Consequence:* Implementing a whole-line match (`^<!-- METADATA -->$`) lets inline `<!-- METADATA -->` text inside `summary` or table cells slip through into a `client` note.
  - *Fix:* Check literal substring `<!-- METADATA -->` across `summary`, `body`, and table text (`metadata-boundary.json` `delimiter`).
