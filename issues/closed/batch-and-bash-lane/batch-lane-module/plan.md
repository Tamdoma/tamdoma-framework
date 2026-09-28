# Plan: batch-lane-module

Direct synthesis (`debate: no`). Source: `brief.md`, `design.md`, live scripts and tests in the worktree. No credentials named in the design; no env check applies.

## Decisions

- D1: one module `.claude/skills/_shared/scripts/batch-lane.ts` with `create`, `repair`, `sync` subcommands. One shared handoff writer and one boundary YAML parser inside it. YAML via the in-repo `js-yaml` loader. The three `.sh` helpers are deleted.
- D2: one partition rule used by both create and repair. Exact coverage, unique membership, batch cap, collision-free output paths, one `group` value per batch. Repair chunks entries in file order within each `group` and never mixes groups. Units without `group` form one implicit group. `group` passes through into `work.items`. Create validates the supplied `_batch-assignments.yaml` and never recomputes it.
- D3: one mode derivation, repair first, then `review_only`, otherwise create. It lives in `check-batch-reads.ts` as an exported function and is imported by `batch-lane.ts` and `inject-context.ts`. No new `mode` field on units. `check-batch-reads.ts` keeps its CLI so existing callers still work; `batch-lane.ts` imports the validator instead of spawning it.
- D4: create keeps current selection semantics: a unit whose output file exists is excluded unless `review_only: true` or it has no `path`. Handoffs keep the real worker name, `inputs.batch_assignments_path` pointing at the supplied assignments file, the `verified_inputs` list, and extra unit fields passing through unchanged. Atomic emit (stage, validate all, then copy), colliding log-basename detection, and the logs-lane check stay with the same exit codes and stderr evidence.
- D5: repair reads the envelope from design.md, emits repair units even when their file exists, writes the sibling `<repairs>.batches.yaml` only on success, and references it in `inputs.batch_assignments_path`. The gate run-identity argument is owned by gate-repairs and is not added here.
- D6: sync parses the manifest with `js-yaml` (no awk), writes only `status:` per unit plus `updated:`, keeps `complete` for file-exists and `pending` otherwise, never writes another field, and prints per-status counts. Owned docs define `complete` as generated coverage, not acceptance.
- D7: the injection boundary in `inject-context.ts` halts with a named code and the offending unit id for: batch handoff without `work.items`, unit with unmapped `unit_type`, repair kind missing from the worker's `batch.repairs` map, and a unit missing its per-mode reads. Mode is derived once at admission per D3 and the same derivation serves create injection, repair, and check-batch-reads. Create-brief injection (inject-context.ts:208-225) stays.
- D8: guard passage comes from shape, not policy. `batch-lane.ts` is a bun script under `.claude/`, so the existing trusted-runner rule allows it. No guard change.
- D9: doc scope split with gate-repairs holds. This leaf changes only commands and paths in `parallel.md` and `write-content/subroutines/finalize/sync-manifest.md`, plus the criterion-9 fixes (`inputs.units` example removed, manifest-enforcement scope note). Coverage, outcome, and acceptance wording plus the repair invocation in those files belong to gate-repairs.
- D10: tests drive the real module CLI and the real `inject-context` and guard functions on fixture files. Every rejection path in criteria 5-7 has a failing-input test that asserts exit code plus the named unit id in stderr.

## Read-first

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh`
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh`
- `.claude/skills/_shared/scripts/sync-manifest.sh`
- `.claude/skills/_shared/scripts/inject-context.ts`
- `.claude/skills/_shared/scripts/check-batch-reads.ts`
- `.claude/hooks/tests/batch-scripts.test.ts`
- `.claude/hooks/tests/inject-context.test.ts`
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` (trusted-runner rule)
- `.claude/workflow/orchestrator/parallel.md`
- `.claude/skills/AREA.md`
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`

## Needed interfaces

- CLI (fixed, from design): `bun .../batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` (9 args), `... repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` (8 args), `... sync <manifest>` (1 arg). Stdout stays `<path> <unit-count>` per handoff.
- `deriveUnitMode(item): 'create' | 'review' | 'repair'` exported from `check-batch-reads.ts`; repair when `repair` key present and non-null, else review when `review_only === true`, else create.
- `validateReads(skill, items): void` exported from `check-batch-reads.ts`, throwing or exiting with `unit <id> mode <mode> missing required key <key>` / `path not found: <path>` evidence; CLI wrapper keeps exit codes 0/1/2.
- `validatePartition(units, batches, cap): void` inside `batch-lane.ts`: throws one error per defect class naming offending unit ids (unassigned, double-assigned, over cap, output-path collision, mixed groups in one batch).
- Cap resolution: `units_per_batch`, else `config.units_per_agent_per_round`, else 8; from the manifest for create, from the envelope for repair.
- Boundary halt codes in `inject-context.ts`: one named code per case in D7, each printing the offending unit id (e.g. `batch-missing-work-items`, `batch-unmapped-unit-type:<type>`, `batch-unmapped-repair-kind:<kind>`, `batch-missing-read:<key>`).

## Acceptance criteria

1. `batch-lane.ts` exists with create/repair/sync; the three `.sh` files are deleted; the criterion-1 grep returns no match outside history notes.
2. Every caller doc in criterion 2 runs the new module command form.
3. Guard test: `classifySpecBashMutation` with each new command form on guarded workspace paths returns `allowed: true`.
4. `batch-scripts.test.ts` runs against the module with its existing assertions kept; assignments-path reference, `<repairs>.batches.yaml` generation and reference, and `verified_inputs` lists preserved.
5. Partition tests: create validates supplied assignments without recompute; unassigned unit, unit in two batches, batch over cap, duplicate output path, and mixed groups each exit non-zero naming unit ids; repair chunks in file order within each group, never mixes groups, implicit single group when absent; valid grouped input gives exact coverage in create and repair.
6. Boundary tests: the four halt cases in D7 each halt with a named code and the offending unit; mode derivation order repair, review_only, create shared by create injection, repair, and check-batch-reads.
7. Sync reads disk only, writes only status values, docs define `complete` as generated coverage; a unit whose file exists is still emitted by repair when an envelope lists it.
8. Fixture handoffs for write-batch, dev-extract-batch, design-variant-batch (create, repair, review-only where declared) are produced by the module and pass `validate-handoff`.
9. #55 fixes: dev-extract-batch declares reads and prep supplies `spec_path`; write-content runs unit-spec extraction before manifest writing; extract-unit-specs no longer caps batches at pool size; `parallel.md` loses the `inputs.units` example and states manifest-enforcement checks only unit_id handoffs.
10. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Checklist

Order: module, boundary, callers, #55 fixes, tests, docs, deletion, verification.

1. `.claude/skills/_shared/scripts/batch-lane.ts` (new: create/repair/sync, shared writer, partition rule, js-yaml parse) — criteria 1, 4, 5, 7.
2. `.claude/skills/_shared/scripts/check-batch-reads.ts` (export deriveUnitMode + validateReads, keep CLI) — criteria 5, 6.
3. `.claude/skills/_shared/scripts/inject-context.ts` (boundary halts with named codes, shared mode derivation) — criterion 6.
4. `.claude/skills/dev-extract-batch/SKILL.md` (declare `batch.reads` for create/review/repair) — criteria 8, 9.
5. `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (prep supplies `spec_path` on units) — criterion 9.
6. `.claude/skills/write-content/SKILL.md` (unit-spec extraction before manifest writing; new sync command + path) — criteria 2, 9.
7. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (batch formula not capped at pool size) — criterion 9.
8. `.claude/workflow/orchestrator/parallel.md` (commands + paths only; drop `inputs.units` example; manifest-enforcement scope note) — criteria 2, 9.
9. `.claude/skills/write-content/subroutines/finalize/sync-manifest.md` (command + path only) — criterion 2.
10. `.claude/skills/AREA.md` (helper paragraph names the module) — criterion 2.
11. `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` (command + path) — criterion 2.
12. `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` (command + path) — criterion 2.
13. `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (command + path) — criterion 2.
14. `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` (command + path) — criterion 2.
15. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (command + path) — criterion 2.
16. `.claude/skills/test-audit-deliverable/subroutines/prep/compute-check-batches.md` (command + path) — criterion 2.
17. `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md` (command + path) — criterion 2.
18. `.claude/hooks/tests/batch-scripts.test.ts` (retarget at module, keep assertions; drop `bash -n` case; add partition, sync/repair-interaction cases) — criteria 4, 5, 7.
19. `.claude/hooks/tests/inject-context.test.ts` or new boundary test file (four halt cases + mode-order case) — criterion 6.
20. Guard test in `.claude/hooks/tests/write-lane-reachability.test.ts` or beside it (three command forms allowed on guarded paths) — criterion 3.
21. Fixture handoffs for write-batch, dev-extract-batch, design-variant-batch produced by the module + `validate-handoff` pass — criterion 8.
22. Delete `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `sync-manifest.sh`; run the criterion-1 grep — criterion 1.
23. `bun run hooks:typecheck` and `bun run hooks:verify` — criterion 10.

Agent docs affected, one line each: `parallel.md` commands/paths plus two #55 wording fixes; `AREA.md` helper paragraph; `write-content/SKILL.md` prep order plus sync command; `sync-manifest.md` command/path; `extract-unit-specs.md` batch formula; the eight prep subroutines in steps 11-17 command/path; `dev-extract-batch/SKILL.md` reads block. Human docs affected: none.

## Verification

- `git grep -n -E "make-batch-handoffs|make-repair-handoffs|sync-manifest\.sh" -- .claude package.json` returns no match outside history notes.
- `bun test ./<touched test files>` green, then `bun run hooks:typecheck` and `bun run hooks:verify`.
- Real CLI probes on fixtures: create with each defect class exits non-zero naming unit ids; repair emits a file-existing unit listed in the envelope; sync flips status only on disk truth; each emitted handoff passes `bun .claude/hooks/scripts/validate-handoff.ts <worker> <handoff>`.
- Real guard probe: `classifySpecBashMutation` on the three new command forms over guarded workspace paths returns `allowed: true`.

## Open limitation

Create trusts the prep-supplied assignments file as the partition of record; a prep that writes a wrong but self-consistent partition passes validation and only a later round (missing output, sync still pending) reveals it. No cross-round reconciliation is added here.

## Dependencies

None. gate-repairs starts after this leaf (it consumes this leaf's repair command and owns the follow-on wording).

## Implementation notes (2026-09-26)

- Checksum regen refines D10 and step 18: `.claude/hooks/checksums.json` covers every `.ts` file under `.claude/hooks/` except `scripts/`, including `tests/batch-scripts.test.ts`. After the last hook-tree edit, run `bun .claude/hooks/scripts/generate-checksums.ts` and confirm only touched-file hashes changed. No hook-tree edit may land after the regen.
- Typecheck scope refines step 23: `hooks:typecheck` covers only `.claude/hooks` and `.claude/workflow`, so `batch-lane.ts` is outside it. Keep the module type-clean at the `check-batch-reads.ts` strictness level and verify with an ad-hoc `tsc --noEmit` run on the file; blocking gates stay `hooks:typecheck` and `hooks:verify`.
- Test invocation refines Verification: run file-scoped tests as `bun test ./<path>` with the `./` prefix, otherwise bun treats the path as a name filter and runs zero tests green.

## Repair notes (2026-09-26, check.fix round 1)

- F1 refines D6: `sync` must bind each `status:` line to its enclosing item's `path:` in the line walk (awk `unitpath` semantics), never by parsed-unit index. Only `- unit_id:`-led items are recognized; `status:` lines outside one pass through unchanged and uncounted; empty/missing path means `pending`. Parsed YAML stays only for `output_dir`. Regression fixture: an item with `path:` before `unit_id:` followed by a file-existing unit keeps `complete`. Nits N1-N8 (A) and B N1-N2 stay recorded and non-blocking; N3 duplicates B N1.
