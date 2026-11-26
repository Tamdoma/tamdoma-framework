# Log facts contract

Agent-written logs carry machine facts in frontmatter. The log body is free prose. Headings, Coverage lines, and Route lines in the body are ignored.

## Frontmatter keys

- `skill` (required): the dispatched skill name.
- `result` (required): terminal outcome, one of `DONE|PARTIAL|FAILED`, case-insensitive and trimmed on read.
- `coverage` (required): `complete`, or a mapping `{ residue: [<obligation>, ...] }` naming each obligation the run did not execute. The obligations list must be non-empty.
- `units` (optional, default []): one entry per dispatched unit, `{ unit_id, result, outputs?, findings? }`. `result` is exactly one of `done|failed|not_run`. `outputs` and `findings` are string lists, default []. A dispatch with units must list every dispatched unit_id exactly once: `done` means performed and reported (including a review with a negative judgment), `failed` means attempted and not finished, `not_run` means not performed. The `units` key must match the dispatched unit set exactly: a dispatch whose handoff carries no `work.items` lists `units: []` or omits the key; invented ids fail `log-facts unresolved`.
- `inventory` (optional, default []): string list of dynamic output paths the run produced — each entry is a literal repo path, never a pattern.
- `local_plans` (optional, default []): string list of subroutine ids actually used; each id must resolve to `.claude/skills/<skill>/subroutines/<id>.md` or `.claude/skills/<skill>/subroutines/<id>/SKILL.md`.
- `halt` (optional): the halt code the run stopped with; a non-empty string, only on `result: FAILED`.

## Contradiction rules

- `coverage: complete` contradicts `result: PARTIAL` (a completed route cannot report a partial outcome); `result: FAILED` with complete coverage is a ran-everything-but-failed outcome, not residue.
- `coverage: { residue: [...] }` requires `result: PARTIAL`.
- `status` (when present) mirrors `result`: success=DONE, partial=PARTIAL, failed=FAILED.

Missing, malformed, or contradictory facts are unresolved: the write is rejected or the read throws, never treated as complete.

## Script-written logs

A log written by a script carries its machine facts in a sidecar the script alone writes. Agent notes for such a log go in the free body and must not add facts frontmatter.
