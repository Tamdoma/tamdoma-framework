# Brief: point-fixes

## What
Four small root fixes.

- #134: `advancePhase` clears `active_skill` without crossing a newline (`hook-state-checkpoint.ts:638,640`), by reusing `upsertProgressionField` (`:513`). An empty `active_skill` stays empty and the next frontmatter line is untouched.
- #173: the handoff output-parity check normalizes leading-slash and repo-relative paths through `normalizeDeclaredOutputPath` (`subroutine-registry.ts:79-81`) before comparing them. `/.spec/...` and `.spec/...` count as the same path.
- #135: `batch-lane.ts sync` (`:497-505`) binds `path:`/`status:` to the enclosing `- unit_id:` item at any list indent.
- #144: `validate-spec-path.ts` (`buildWorkspaceContextPatterns`) gets a Write lane for `context/[category]/[project]/{_content-batch-assignments,_content-batch-assignments.candidate,manifest}.yaml`, so `compute-content-batch-assignments` can stage, publish and write its manifest.

## Why
- #134: every second phase advance corrupts state. `active_skill` takes the next line's value, and that key, which can be `blueprint_bindings`, is lost.
- #173: a repo-relative `deliverable_dir` gets a false `output-parity-mismatch`.
- #135: an indented manifest never leaves `pending`, so the pending-unit guard is bypassed.
- #144: `data-extraction-prep` always halts because its declared files have no write lane.

## Done-criteria
1. Advancing a phase twice from state frontmatter where an empty `active_skill:` is followed by `phase_entered_at:` and then by `blueprint_bindings: {}` leaves `active_skill` empty and both following keys intact. The test fails at HEAD and passes after.
2. A finalize/forms-declaration handoff with `outputs.deliverable_dir: .spec/workspaces/<ws>/deliverables/development/` passes output parity, exactly as the leading-slash form does. A directory that does not cover the declared outputs still fails. The test fails first.
3. `batch-lane.ts sync` on a manifest with units at two-space indent, written in the `compute-batch-assignments` example form, marks each unit `complete` when its file exists and `pending` when it does not. Column-0 manifests sync as before. The test fails first.
4. A Write of each of the three content-batch context files in a workspace succeeds through the real Write hook. A sibling file with an undeclared name in the same directory is still refused. The test fails first.

All four are proven by the leaf's own tests in `bun run hooks:selftest`.
