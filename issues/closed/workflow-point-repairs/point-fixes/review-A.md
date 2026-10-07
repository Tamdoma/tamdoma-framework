# Review A: point-fixes

- Base: `e715b9961b4aeefc8082370757541afa453219b7`
- Reviewed head: `097fff3c0` (commits `9b1a975b9`, `e51b715a5`, `0761ba167`, `097fff3c0`)
- Slot: A, initial `check.review`, blind.

## Scope reviewed

7 files, +134/-12: `hook-state-checkpoint.ts`, `validate-handoff-schema.ts`, `batch-lane.ts`, and the four test files. Checked against plan.md decisions D1-D4, the brief's four done-criteria, the design's exclusions (#156, #143, #155, gate receipt/binding not touched — confirmed absent from diff) and the leaf's own tests.

## Per-unit judgment

**#134 (`e51b715a5`)** — D1 applied exactly: the newline-crossing `/active_skill:\s*\S*/` replace is gone, routed through `upsertProgressionField(rewritten, 'active_skill', '')` which renders `active_skill:` and iterates lines without consuming the next key. Order of the two `upsertProgressionField` calls does not matter since they target distinct keys. Test writes `active_skill:` empty followed by `phase_entered_at:` and `blueprint_bindings: {}`, advances twice, asserts all three keys intact — matches criterion 1 verbatim. Fail-before evidence recorded in worker report (`active_skill` became `"1750000000000"`).

**#173 (`0761ba167`)** — `deliverableDir` and the candidate's `normalizedPath` both canonicalized through `normalizeRepoRelativePath` at the parity filter (~:321-323). Root cause confirmed: `repo-paths` `normalizePath` strips quotes/backslashes but not a leading `/`, so `/.spec/...` candidates never matched a repo-relative dir. `normalizeRepoRelativePath` (path-security.ts:11) strips leading and trailing slashes, making the comparison symmetric inside `outputPathSatisfiesDeclaredPath`. The provenance site already compared `normalizeRepoRelativePath(value) === normalizeRepoRelativePath(deliverableDir)` (:902) — symmetric before, untouched now, consistent. Test covers the repo-relative pass and a non-covering negative; criteria 2's both halves proven. The unchanged `output-parity-mismatch` message prints `normalizeDeclaredOutputPath(deliverableDir)` (unstripped); display only, no behavior change.

**#135 (`097fff3c0`)** — `sync` binding is now indent-aware: `/^(\s*)- unit_id:/` opens a record at its own indent, `path:`/`status:` members bind only deeper than the item indent, a non-member line at or shallower indent closes the record, `status:` rewrites preserve the line's own indent. `context_paths` list items can't trigger `path:`/`status:` (different key names) and don't close the record (deeper indent). Top-level `status:`/`updated:` still pass through/rewrite as before. Summary count moved to `/^\s+status:/`, correctly excluding column-0 `status:`. Tests cover the real `compute-content-batch-assignments` two-space form plus a column-0 control and the stdout counts. Criterion 3 proven.

**#144 (`9b1a975b9`)** — source lanes landed earlier in `1fd31c445`; the unit is test-only as planned under D4. `preWriteValidation` now asserted allowed for all three declared filenames and refused for `_content-batch-assignments.other.yaml`, per category. Criterion 4's "real Write hook" wording satisfied. Precedence check: `decideSpecPath` refuses the sibling via the unknown-name/no-pattern path, so the `.allowed === false` assertion is honest.

## Docs and index pointers

No `AREA.md` touched. Behavior-facing doc claims unchanged: `handoff-schema.md` already documents `deliverable_dir`; `AREA.md`'s `sync` line ("derives unit status from disk") stays true; `state-template.md` is a template. No documented behavior changed.

## Checks evidence

- `bun run hooks:selftest`: 2225 pass / 0 fail (148 files), 120s — on lane after all picks.
- `bun run hooks:parity`: 17/0.
- `bun run contracts:verify`: `contracts: ok` (pre-existing warnings only).
- Worker worktrees removed; lane clean.

## Nits

- N1: `batch-lane sync` summary counts any indented `status:` line, not only bound ones; no contract writer emits `status:` nested under other keys, so counts are correct today. Deferred: only promotes to a Fix if a writer introduces nested `status:` under non-unit keys.
- N2: `advancePhase` `phase:\s*\S+` replace could cross a newline if `phase:` were ever empty — same shape as the #134 defect, but state always writes a non-empty phase, so not reachable today.

## Operator actions

None.

## Verdict

`ready`
