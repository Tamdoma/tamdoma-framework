# Brief 10 — check.fix U10: member-scoped halts with writer location (review-B F11)

## Assignment
Repair finding F11 in `review-B.md` (section "2026-11-24 check.review after slot A repair"). Two halves: extractor halt lines gain writer location; the website-review lane attributes halts to the member they concern.

## Lane HEAD
`428b9c0be0` (includes Bs F14 test commit) — worktree head already contains all repairs. B's re-check notes: selecting east-amherst while wheatfield's marker is broken exits 1 on a `HALT:` that names wheatfield; the halt finding carries no writer file/line; the generic marker check's separate finding also lacks a line number.

## Files you own
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts`
- `.claude/hooks/tests/check-review-edit-derivation.test.ts`

Do not touch derive/grammar/readers, `buffalo-snapshot.test.ts`, `expected-outcomes.yaml`, or fixture dirs.

## Repair

### R1 — halt lines carry writer file and line
`halt(code, detail)` in `extract-template-family.ts:111` prints `HALT: CODE: detail`. Member-scoped structural failures inside the per-member loop (UNRESOLVED_CONTENT_SOURCE, CONTENT_AUTHORITY_*, CONSUMER_ID_*, N1_SOURCE_*) know the member's writer page file. Extend the emitted detail for member-scoped halts to carry `<slug> <file>:<line>`:
- `file` = the member's writer page path relative to the members dir (same as misfits use).
- `line` = the best available anchor: the section's marker line when the source exists; when the source marker is absent (UNRESOLVED_CONTENT_SOURCE), the nearest present sibling source's marker line, else the page's first section marker, else 1.
- Family-wide halts outside a member context (INVALID_INPUT on composition, COMPOSITION_IGNORED) keep the current format — no slug to cite.
Implement as a small `memberHalt` wrapper or an optional file:line arg on `halt` — minimum diff, do not restructure the halt mechanism.

### R2 — `check-review-edit.ts` attributes halts to members
~line 433-436 adds every `HALT:` line as a family finding regardless of which member it names. Change: parse the member slug out of the halt detail (the line begins `HALT: CODE: <slug> …` for member-scoped halts — your R1 detail keeps the slug first). A member-scoped halt becomes a `binding_drift` finding ONLY when that member is a reviewed/selected member; a halt on an unselected member produces no finding and does not fail the selected member's review. A halt with no member slug (INVALID_INPUT, COMPOSITION_IGNORED, argument errors) remains a family finding for every selection.

### R3 — findings carry the writer location
When the halt detail carries `<file>:<line>` (R1), the emitted `REVIEW_EDIT_FINDING … <file>:<line>` must use it. The lane's separate generic marker-mismatch finding should also carry the marker's writer line when it can read it from the writer file it already loads — if that location is not discoverable in the current code path, report it as a mismatch, don't invent a second parse.

### Tests
Update/extend `check-review-edit-derivation.test.ts`:
- Fix the existing later-sibling test: selecting a member whose sibling later halts must NOT produce the halt finding.
- Add: selecting the member the halt names DOES produce the finding with file:line.
- Keep: family-wide halt (COMPOSITION_IGNORED/INVALID_INPUT) still fails the selection.

## Constraints
- Minimum diff; `Test-Change:` trailers for the test file.
- The slug-keyed misfit map (U9's `misfitsByMember`) stays; build on it.
- `PAGE_DATA_MISFIT` line format untouched — this is only about `HALT:` lines and lane accounting.

## Checks
- `bun test ./.claude/hooks/tests/check-review-edit-derivation.test.ts`
- `bun run test:extract-template-family` — fixture suite must stay green (halt format change may touch a fixture expecting the old `HALT:` text; update the expected string, not the meaning, and trailer it).
- `bun run hooks:typecheck`

## Report
Commit SHA(s), per-finding changes with file:line, check lines with exits, mismatches. Write to `implementation/w10-report.md`.
