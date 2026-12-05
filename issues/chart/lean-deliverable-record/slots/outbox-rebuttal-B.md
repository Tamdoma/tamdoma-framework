# Outbox rebuttal, slot B

Slot B, 2026-12-05. Read only `outbox-merged.md`. Disagreements only. I change sides on two of the three open differences. Paths are relative to `/home/ivan/Work/infra/tamdoma/framework/`.

## Wrong, missing or badly weighed

- R1 · Sections 1 and 3 contradict each other. Section 1 keeps my rule: the projector skips the visit equal to the tuple's current visit. Section 3 says the projector imports no `state.md` reader. The skip rule needs to read the current visit key from `state.md`.
  Evidence: `issues/chart/lean-walk-control/forks/record.md` `## Taken` 1: the line is appended before the tuple rename, and a retry after a crash in that window appends a corrected line. So a line can exist for a visit that is not closed yet.
  Consequence if built as merged: the plan must drop one of the two rules without knowing it chose. Pick one in Taken:
  - (a, my pick) Reword section 3 to "no header value comes from `state.md` or the blueprint file". Allow one narrow read: the current visit key, used only as a "not yet" test. A projected line then never depends on live state.
  - (b) No tuple read at all. A catch-up run in the crash window can then write a line for a visit that is still open, and a later line corrects it. After N8 that early line could already be sent.

- R2 · Section 3, "ended" · I give up the "where the advance sent the walk next" fact (see Q3 below). But the merged file does not record what is lost.
  Evidence: `issues/chart/framework-lean/INTAKE.md`, whiteboard transcription: "Not started -> Started -> Finished -> Email Report!!!". `forks/record.md` `## Taken` 1: `closed_by` has five values and none says the walk ended. `issues/chart/lean-walk-control/forks/advance.md` `## Taken` 1a: enter and return-from-call are tuple actions, not visit closes.
  Consequence: the v1 outbox cannot say a walk finished, and nobody will notice until the push chart tries to send the one state the operator underlined. Add a Fog line: "Finished has no source in v1; it must come from a walk-control fact, decided with N8." Same treatment the map gave `started`.

- R3 · Open question U4 is half answerable now and it touches the bindings request.
  Evidence: `forks/advance.md` `## Taken` 4: `invokes_blueprint` frames open and close through the enter and return-from-call actions. `forks/record.md` `## Taken` 1: `walk_id` is stamped at enter. Neither says whether a called blueprint gets its own `walk_id` or whose bindings its lines carry.
  Consequence: if the request to walk control says only "add `bindings`", a called audit's lines may carry the caller's bindings or none. Ask the question in the same request.

## Where slots differ

- Q2 revision form · I move to D: store nothing beyond the visit key. Section 1 already makes the line a pure function of its inputs, so the line's own bytes are its revision. "Rerun with no change writes nothing" is a byte compare with the last line for that record. The push chart can hash the line if it wants a key. A stored hash (mine) and a stored counter (A, C) are both values anyone can derive, and a counter can still give one number to two bodies when two processes run.
- Q3 bindings · Hold add (A, B, C). It is the only fact that says what a walk is about, and D's "no current consumer" also applies to the whole outbox before N8.
- Q3 "next/ended" · I move to omit (A, C, D), with the Fog line in R2. The meaning under `invokes_blueprint` is not settled, and question 6 lets it be added later.
- Q4 stale-file fact · I move to C: check at push or in a read-only report, never stored in the line. My own rule in section 1 (no value that differs between two runs on the same inputs) rules out my earlier pick, because a file's current bytes change over time and would make new lines for no reason.
