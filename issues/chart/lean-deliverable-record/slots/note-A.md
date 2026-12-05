# Note fork notes, slot A

Written before any slot's note notes. 2026-12-05. Builds on the outbox final shape (slots/outbox-final-shape.md).

## 1 Who writes, when, and how it ties to the visit

- Pick: the orchestrating session, after the visit closes, runs one command (`deliverable-note`) with no new dispatch. The command lists closed visits of this workspace that have no note; the model passes the visit key exactly as listed (text that runs literally) plus a note file. The command saves the note as its own file under `outbox/notes/` named by the visit key, then calls the one projector, which appends the record line. Reason: after close the outputs are promoted and hashed (C's timing trap); a listed key is copied, not retyped from memory (B R5); one advance closing two visits gives two listed keys. A note in its own file stays a durable source the outbox line is built from (C rebuttal on 6). Cost: one command and one folder.
- Rejected: note path printed per open visit and written before close (pre-promotion paths, C); a forked producer skill per milestone (dispatch cost, B, C changed sides).
- Evidence: better-than-training · `.claude/workflow/orchestrator/interaction-checkpoints.md` `## Post-Phase Checkpoint Protocol` (via B, C) · the session already writes a phase summary at checkpoints; `skill-log-template.md` `## Summary` · every dispatch already writes one.
- Pitfall: note for a visit still open (removed: the command lists only closed visits, from the phase record, excluding the caller-passed open visit).

## 2 Which visits

- Pick: the model's choice per visit; no note means internal and not eligible for client use, visible as "no note" in the line. Reason: standing design puts "which items apply" with the model; 81 of 274 phases run log skills (B). Cost: a finished client phase can go un-noted; the teaching text says when a note is expected (a phase that finished something a client or account manager would recognize).
- Rejected: every visit (D): forced text on plumbing phases and a script that would have to require it, which G2 rules out.

## 3 Internal text

- Pick: teaching text tells the writer to use only content above `<!-- METADATA -->` in the files it reads (the existing consumer contract); the command refuses a `client` note whose body or summary still holds the literal marker line (an objective literal check). Reason: the model reads files itself, so no script can strip its input; the literal marker is the one thing a script can judge. Cost: a paraphrased internal remark is the model's responsibility, read by the reviewing seat in the proof.
- Rejected: a stripper over the final body (C) as the main guard: it cannot catch paraphrase and duplicates G4's audience choice; nothing (B): leaves a pasted changelog claims block reaching a client.

## 4 Changelog

- Pick: yes. A client note's summary is the plain-language "We ..." changelog entry for that phase; teaching text only, no wording check (B R3, C). Reason: no blueprint runs `cast-draft-changelog`, so the note is the only client changelog a walk produces.

## 5 Stale evidence

- Pick: the note lists the visit outputs it relied on; the command checks each is one of the visit's outputs and that its current sha256 equals the phase record's; a mismatch refuses that note write with the file named, so the model rewrites from what it can still show or marks the note internal. The walk is never stopped. Reason: hash equality is one-right-answer; a note about bytes that no longer exist would tell the client something nobody can show. Cost: a rerun that overwrote an output blocks client notes for older visits.

## 6 Chart rows

- Pick: optional tables in the note (title, unit, columns, rows) each citing a source output of the visit; the command checks shape, finite numbers and that the source is a visit output. The proof includes one real table taken from an existing audit data file (D) on the acceptance fixture walk. No new chart producer.

## Questions the fork does not ask

- Client language: the note follows the business records' language as the writer already does for reports (C fog); teaching text, no check.
