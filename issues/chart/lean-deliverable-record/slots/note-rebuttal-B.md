# Note rebuttal, slot B

Slot B, 2026-12-05. Read only `note-merged.md`. Disagreements only. I change sides on one difference (Q3 cut or refuse). Paths are relative to `/home/ivan/Work/infra/tamdoma/framework/`.

## Wrong, missing or badly weighed

- R1 · Section 1, "saved atomically under the outbox lock, then the same projection runs" · The merge does not say what happens to the note file when a revision is refused. Sections 3 and 5 both refuse revisions.
  Evidence: `issues/chart/lean-deliverable-record/forks/outbox.md` `## Taken` 1a: every later run rereads "the current note file".
  Consequence if the file is saved first and refused after: the refused text replaces the last accepted note in the file. Every later advance rereads it and refuses it again, so the refusal prints on every run, and the file no longer matches the newest outbox line.
  Fix: check the input first. Save only an input that passes, then project. A refused input stays with the model. A file that fails after an operator's hand edit is reported on each run until it is fixed, which is right for a hand edit. The crash case still holds: a saved note is always one that passed.

- R2 · Section 1, `--input <json>` · The merge names the input format and not the stored format. They should be the same thing.
  Evidence: the agreed open point "an operator hand edit to a note file is recorded by the next run". `CLAUDE.md` `## Conventions`: state files are YAML frontmatter plus markdown.
  Consequence if the stored note is JSON: an operator edits markdown that sits escaped inside a JSON string, and the main reason for a separate note file (easy to read and revise) is gone. If the command turns JSON into a markdown file, one note has two formats and a converter.
  Fix: one format, a markdown file with frontmatter (audience, reason, summary, tables, attachments) and the body below. The model passes that file by path or on stdin. Summary and body stay separate structure fields, as section 4 says.

- R3 · Open questions, A's answer to my U1 · Having the command write the note file moves the question from the Write tool to Bash. It does not answer it.
  Evidence: `issues/chart/lean-walk-control/forks/binding.md` `## Taken` 1: write authority ends at the visit close and "closed bindings ... grant nothing". `## Taken` 2: the kept Read and Bash hooks fail closed. The note command runs through Bash, after the close, with no open binding.
  Consequence: if a kept Bash hook refuses it, no note is ever recorded. Nothing stops, because the projection is warn-only, so the outbox quietly fills with header-only lines.
  Fix: a done-criterion, not a design change. In walk control's scripted acceptance walk, the note command runs through the real hook entries after a close and its line appears.

- R4 · Section 6 pitfall, "L4 must list promoted outputs per file" · This is a second request to lean-walk-control, and section 5's hash compare depends on it too. It is listed as a pitfall with no cost and no fallback.
  Evidence: `issues/chart/lean-walk-control/forks/record.md` `## Taken` 1 lists outputs as (path, sha256, bytes, mtime) and does not say what is recorded for a folder such as `outputs.deliverable_dir`.
  Consequence: if the record holds one entry per folder, no table source and no attachment can match, so every note with a table is refused under section 5. If it holds one entry per file, a build phase can list thousands of files, and every outbox line and every revision repeats them.
  Fix: put it beside the bindings request as a question to walk control (what does the record hold for a folder output), and say here what this chart does in each case.

- R5 · new · My U3 was dropped: a visit with a client note is later rewound and redone.
  Evidence: `forks/record.md` `## Taken` 1: `closed_by` includes rewind, and a redone phase is a new visit with a new key.
  Consequence: two client records for one phase of one walk, the older one describing work that was redone. Nothing in the merge tells the push chart the newer visit replaces the older.
  Fix: one line for the push chart. No mechanism here. The model may also revise the old note to internal.

## Where slots differ

- Q2 · Hold model's choice (A, B, C). With the agreed rules (undecided is printed, nothing forces a note) D's version differs only in the teaching text, and "aim for every visit" there pushes the model to write something for log and verify phases.
- Q3 cut or refuse · I move to refuse (A, C), for a `client` note only. Section 5 already refuses a revision for an objective fault, so refusing is the same mechanism and my "new stop state" objection no longer holds. It also keeps the script from changing what the model wrote.
- Q3 fallback headings · Hold no. The list in `.claude/skills/_shared/constants/metadata-boundary.json` is "SEO Principles", "Handoff Notes", "Writing Notes". A client note for a handover phase may fairly carry a "Handoff Notes" heading, and refusing it is a keyword match on model text, which the standing design rule does not allow. The marker is a fixed machine delimiter. The headings are prose.
- Q3 `--read-source` helper · Hold teaching text (A, B). The session reads files with its normal Read tool, so a helper is a second way to read that nothing requires.
- Q5 · Hold refuse (A, B, D). A stored `stale_sources` value changes over time, which `forks/outbox.md` `## Taken` 1a rules out.
