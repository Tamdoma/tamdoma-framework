# Review A: extraction-manifest-path

Base `008cc39638`, reviewed head `bd63f9cd3` (3 commits: `bf531d9fb7` tests,
`b2fb579f6` join fix, `bd63f9cd3` docs+drivers).

## Evidence

- `akrogon verify` green on `bd63f9cd3` (implement pass; receipt exists).
- `akrogon run-check` criterion run on `b2fb579f6`: 23 pass 0 fail,
  `implementation/check-criterion-tests-1795247196061-1581634.log`.
- Red-on-main reproduction recorded at `check-criterion-tests-on-main-…-1520419.log`
  (repair joined assembly `schema_facts`); red/green offer-scoping logs exist
  (`check-offer-scoping-red-on-old-plant-…`, `check-offer-scoping-green-…`,
  `check-offer-scoping-final-…`).
- Diff read in full: `git diff 008cc39638..bd63f9cd3`.
- `Test-Change` trailers present on all three commits touching matched files.

## Judgments by criterion

- Criterion 1: `batch-lane.ts` repair resolves the join manifest via
  `gateHandoff.inputs.phase_handoff_path` → that handoff's `inputs.manifest_path`,
  never `outdirAbs`. `gateReceiptDirs` already consumes the same chain
  (`advance-phase` reads `phase_handoff_path`; `batchHandoffJson` emits
  `manifest_path`), so the convention holds on every batch lane. Silent-empty on an
  unresolvable chain preserves the prior opportunism; `SCHEMA_` still fails closed.
  The `lt` test proves the criterion's full shape: extraction manifest byte-intact
  after assembly prep, `lt-page` joins extraction `schema_facts`/`source_paths`,
  distinct JSON/Astro paths. Other lanes cannot regress: a phase handoff with no
  `manifest_path` joins nothing (same as a missing file before), and
  `write-content`/`dev-assemble`/`design-variant` handoffs declare it; verified by
  the sr/sx fixtures now chained (`writeGateChain`).
- Criterion 2: Step 4.5 writes the context path + `output_dir: /[output_path]` on
  both branches; `resolveOutputDir` keeps `inputs.output_path` at the project and
  `unit-outcomes.json` beside the manifest. Fixture green.
- Criterion 3: read `content-extraction-coverage.md` — `inputs.manifest_path` read
  with no derivation; `<output_path>/manifest.yaml` named page-assembly. The
  assignments `else` fallback remains (correct: only the manifest derivation was
  scoped for deletion).

## Sweep findings

- Other lanes' `<output_path>/manifest.yaml` docs (`compute-batch-assignments.md`,
  `content-writing-coverage.md`, `finished-site-review.md`) unchanged — correct,
  only the extraction lane moved.
- `_shared/subroutines/prep/manifest-init.md` stays generic `[output_path]` —
  extraction does not route through it (blueprint uses `compute-content-batch-assignments`).
- `validate-spec-path.ts` unchanged and already admits `manifest.yaml` under
  `context/[category]/[project]/` — no validator gap.
- `manifest_path_pattern` example in skill-partitioning-migration.md line ~158
  kept generic; the consistency rule names the extraction exception (plan D6).
- Committed recordings untouched per 5a; capture-website recorder const updated.
- No AREA.md files touched. No lessons invoked.
- Report count lines: no paid sessions — matches the check logs and state.

## Verdict

`ready`. No Fixes, no Nits of consequence. Residual limitation (D4 silent-empty
join) is recorded in plan.md and report.md and preserves prior behavior.
