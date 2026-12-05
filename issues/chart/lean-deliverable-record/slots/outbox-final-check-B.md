# Outbox final-shape check, slot B

Slot B, 2026-12-05. Read `outbox-final-shape.md` and, for the two checks below, lean-walk-control `forks/owner.md` `## Taken` and `forks/advance.md` `## Taken` 4. Two defects. Everything else: no defect.

- N1 · 1a writer, "read, compare and append run under the workspace owner". The owner is not a lock. It is an identity check.
  Evidence: `issues/chart/lean-walk-control/forks/owner.md` `## Taken` 1: the owner is the live Claude process (pid, start time, boot id, epoch). It refuses another live owner. It does not stop two commands started by the same process, such as the advance's projector call and a note command sent as parallel tool calls. `## Taken` 2 covers only tuple writes for a caller with no Claude ancestor and says nothing about other files.
  Consequence: two writers under one owner both pass the check. With "drops bytes after the last committed newline", one can cut the line the other is still writing. Also unstated: whether a catch-up run from an operator shell may append.
  Fix, either one: (a) take a real file lock around read, compare and append, and keep the truncation. (b) No lock and no truncation: start each append on a fresh line, and readers skip any line that does not parse. Identical duplicate lines are already harmless under 2a. Then state the rule for a caller with no Claude ancestor.

- N2 · 1a projector, "the caller passes the current open visit key" (one key). More than one visit can be open.
  Evidence: `issues/chart/lean-walk-control/forks/advance.md` `## Taken` 4: slots stay, and decide closes a slot when every member's facts hold. So the two members of a `parallel-with` pair are open together and get two phase-record lines before one tuple rename. 3a adds a second case: during an `invokes_blueprint` call the caller's visit and the called walk's visit are both open.
  Consequence: a catch-up run in the crash window between append and rename skips one member and projects the other member's line, which a retry may still correct.
  Fix: the caller passes the set of open visit keys and the projector skips each.
