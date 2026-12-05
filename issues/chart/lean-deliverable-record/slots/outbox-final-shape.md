# Outbox fork, proposed final shape (A's pick under semi-autopilot), 2026-12-05

Round: outbox, questions 1-6. Corrections from the rebuttals are marked [R-slot].

1a. One append-only `outbox/deliverables.jsonl` per workspace beside `orchestrator/phase-records.jsonl`; each line self-contained (header + note); readers take the newest complete line per record id.
  - Writer: before appending, drops bytes after the last committed newline [R-D]; read, compare and append run under the workspace owner of lean-walk-control (forks/owner.md) and reread their inputs inside it [R-D].
  - Projector: a pure function of (phase-record line, note or none); no header value comes from `state.md` or the blueprint file; the caller passes the current open visit key, and the projector skips that visit [R-B R1, R-C].
  - The line holds no value that differs between two runs on the same inputs (no projection time).
2a. Record id = visit key (`walk_id`, phase, `entered_at`), scoped by the workspace file. No revision field [R-B moved to D]; a rerun writes nothing when its line equals the newest line for that key (compare with the newest line only, so client -> internal -> client keeps the third decision [R-D]). The push chart derives any outside key under N8.
3a. Correction requested from lean-walk-control (unhanded): the phase record adds `bindings` (the walk's bindings as stamped at enter); a called blueprint (`invokes_blueprint`) gets its own `walk_id` at its enter and records its own bindings [R-B R3]. Position, total, last-phase and "next/ended" stay out. If walk control refuses, bindings stay out; never read live state. Fog: "Finished" has no source in v1; it must come from a walk-control fact, decided with N8 [R-B R2].
4a. Outputs by path and sha256 from the phase record only; no copy; no stored "still current" or "in git" flag [R-B, R-C, R-D]. Digests are checked when a file is used: at push (push chart) and when the note writer reads a file for a claim (forks/note.md Q5). Cost in Taken: files cited before N8 may be overwritten by later runs and are then text-and-facts only.
5a. Work outside a walk: off route for v1, reopen with a concrete run. Destination: "kept" is not "exported" [D].
6a. `schema: deliverable-record-v1`; optional additions stay v1; readers ignore unknown keys; a changed meaning gets a new version, no converter; a reader meeting an unsupported version reports that record and never serves an older line for it as current [R-D]. No rebuild promise [R-D]; whether notes live in their own files goes to forks/note.md Q1 [R-C].

Standing dissent: D (3a: omit bindings, no current reader); C (2a: store content_sha256).
