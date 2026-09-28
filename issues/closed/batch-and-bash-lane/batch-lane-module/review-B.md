# Review B: batch-lane-module

Base: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
Reviewed head: `893681429`
Mode: blind initial review (`debate: no`, no peer review read).

## Verdict: nits

## Verification evidence

- Reran: `bun test ./batch-scripts ./inject-context ./batch-lane-fixtures ./slot-render` → 77 pass, 0 fail. `bun run hooks:typecheck` → exit 0. Report's `hooks:verify` exit 0 accepted (no code changed since; only probes run).
- Reran criterion-1 grep: `git grep -n -E "make-batch-handoffs|make-repair-handoffs|sync-manifest\.sh" -- .claude package.json` → no match.
- AREA.md: one shell pass over every `.claude/` path it names → all 11 exist; 34 lines; exactly the four required `##` sections.
- Read the full new module (442 lines), the check-batch-reads refactor, the inject-context diff, all test diffs, and every doc hunk.
- Exclusions hold: `classify-spec-bash-mutation.ts` untouched, repair takes 8 args (no gate run-identity arg), no new `mode` field (only pre-existing `mode: blueprint`), sidecar write kept, no satellite-specific code, no gate-adapter files touched.
- Tests drive the real CLI, real inject-context, real guard, real validator; no mocks of units under test; no wording assertions beyond literal codes/paths/counts.

## Findings

- N1 (Nit): repair output-collision stderr prints a doubled path. `validatePartition` builds the collision key as `outdirRel + '/' + path`, but repair units already carry repo-rooted paths, so the message reads `output_path collision: /.temp/.../out//.temp/.../out/same.md: c1 c2` (reproduced live; detection itself is correct, exit 1, unit ids named). Reason: the named path does not exist and will mislead debugging. One-line root cause; detection and criterion-5 evidence unaffected.
- N2 (Nit): `work.items: []` exits 0 with no `## Subroutine:` section (reproduced live) — the silent no-procedure shape #55 describes. No in-repo producer emits empty items (module and shell both skip empty batches) and criterion 6 names only the absent case, so no criterion fails; but the boundary exists to catch exactly this class, and `items.length === 0` would close it in one token.

## Checked, not findings

- The ten batch workers' "no injected subroutine … log it and continue" sentence is now unreachable (injection guarantees coverage or halts) but vacuous, not false; touching ten worker files is outside the plan's doc list.
- `parallel.md`'s repair "no spec path" wording predates the leaf (the shell never stripped `spec_path` either) and D9 reserves repair wording for gate-repairs.
- No doc in the diff uses "generated coverage" prose; D9 and the design assign that wording to gate-repairs, while the behavior (complete-iff-exists plus the repair-emits-existing test) and the unchanged disk-derived definition in `sync-manifest.md` carry the substance here.
- `batch_id: 1` vs `"1"` now fails as duplicate rather than colliding (both reject; plan-silent); the collision path is covered by a distinct-values fixture.
- `checksums.json` updates only this leaf's 5 test entries; the file is stale at base for unrelated entries (verified against HEAD tree) and absorbing that would widen the diff.
