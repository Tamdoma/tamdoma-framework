# Note fork, merged notes (A, B, C, D), 2026-12-05

Sources: note-A.md, -B.md, -C.md, -D.md. Builds on forks/outbox.md Taken.

## 1 Who, when, where, tie to visit
- The orchestrating session writes after the visit closes, no dispatch (A,B,C,D). Before close the paths are pre-promotion and unhashed (C, B changed).
- The note lives in its own file per visit under `outbox/notes/`, named by an encoded visit key with the raw key inside; saved atomically under the outbox lock, then the same projection runs inside that lock (A,B,C,D). Outbox-only storage rejected: catch-up rereads the note file; a crash between save and append must not lose the note (C,D).
- Tie: the advance prints the full key of every visit it closed (two for a `parallel-with` slot) (B,C,D); the command takes the key exactly as printed or as listed (A); never "latest phase" inference (D; C had offered `--phase`).
- The note reaches the command by `--input <json>` or stdin, so markdown never passes through shell quoting (C).
- Evidence: yureki_lab, DEV, Aug 14 (entries written at the start were stale a quarter of the time) and Adam Juhasz, Rally, 2026-11-23 ("a changelog written at the end is written from memory"; reversal is a new entry) (B); DataDog PR 24748 (B); OxyHQ PR 206, 2026-12-03 (D); interaction-checkpoints `## Post-Phase Checkpoint Protocol` (A,B,C).
- Pitfalls: a note for no closed visit is refused or listed, never lost (A,B,C); unsafe characters in keys: deterministic encoding as in `walk-receipt.ts` `walkReceiptPath` (C); notes submitted in reverse order for a pair and interrupted after save recover under their own keys (D, proof).

## 2 Which visits
- Model's choice per visit (A,B,C) · aim for every visit (D).
- Agreed (A,B,C,D): a visit with no note is `note: null`, "undecided", not "chosen internal", and not eligible for client use; the command prints the undecided closed visits on every run; nothing forces a note; no exit code depends on that list (B).
- Evidence: yureki_lab, DEV, Aug 14 (an explicit "no user impact" answer stopped invented angles; about 35% dropped) and Juhasz, Rally ("not every commit") (B); standing design model-choice line (A,B,C); 81 of 274 phases run log skills (A,B,C).

## 3 Internal text
- Literal cut: the projector cuts note text at the `<!-- METADATA -->` line and the command reports the cut (B) · refuse a `client` note holding the marker (A,C) · strip source before composing (D).
- Fallback headings ("Handoff Notes" and the like): no, on model text that is a wording match (B) · yes, line-anchored headings from `metadata-boundary.json` (C).
- Agreed: no script can stand between the model and the files it reads (A,B); source-side use of the boundary is teaching text (A,B); a sentinel proof places a known string below the marker and checks the client fields never hold it (B,C,D); the boundary is not a sanitizer for HTML, zip or logs (D); secrets in notes are a push-chart item under N3 (B,C).

## 4 Changelog
- Yes: a client note's summary is the plain-language changelog entry for that phase; teaching text only, no wording check; `cast-draft-changelog` stays for git-range changelogs on request (A,B,C,D). Summary and body are separate structure fields, never split by a heading (B U2).

## 5 Stale evidence
- The command hashes each cited file (table source or named attachment) and compares with the phase record: mismatch refuses that note revision, file named, walk goes on, model revises (A,B) · model omits the dependent claim (D, same effect) · record a `stale_sources` field and warn, no refusal (C).
- Agreed: the model never copies hashes; nothing time-varying goes in the outbox line (forks/outbox.md 1a); prose is never parsed for citations (B).

## 6 Chart rows
- Optional tables (title, unit, columns, rows of text or finite numbers, source among the visit's outputs); checks only shape, finite numbers, source, hash (A,B,C,D).
- Proof: one real row from an existing recorded audit data file, no model call: D read `competitor_benchmark.competitor_count` from `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json` (recording commit 1da2d53746); C named `test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/output/findings.json` (A,B,C,D).
- Pitfall: L4 must list promoted outputs per file, not per folder, or a table source cannot match (C).

## Where slots differ
- Q2: model's choice (A,B,C) vs aim for every visit (D).
- Q3: cut (B) vs refuse (A,C); fallback headings no (B) vs yes (C); C's `--read-source` helper vs teaching text (A,B).
- Q5: refuse (A,B,D) vs stored `stale_sources` (C).

## Open questions raised
- B U1: will walk control's protection hooks (bindings only, forks/binding.md) refuse a note write after close? (A: the command writes the note file itself from stdin or `--input`, so the model writes nothing under `.spec/` directly.)
- B U4: an operator hand edit to a note file is recorded by the next run as a new line; no guard.
- Language: notes follow the business records' language; teaching text (A,B,C).
- D: measure note authoring time and count on the before/after walk slice.
