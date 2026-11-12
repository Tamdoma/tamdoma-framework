# Review A: batch-library-map

Base: `8f33da9f14` (origin/main). Reviewed head: `3877c9534c` (tree identical to
verified head `bb243aa0d1`; the extra commit is trailer-only).
Verdict: **nits** — one Nit, no Fix, no operator action.

## Scope

Whole initial diff (4 commits, 22 files, +332/-59) judged against plan.md,
design.md, brief done-criteria 1-10 and `implementation/report.md`.

## Evidence reviewed

- Builder expression now selects `always` + selected subroutine entries for
  batch, empty-selected prints nothing; non-batch path untouched. Replay script
  mirrors it and removes `$INJECTED.list`. Matches design decisions 1-3.
- `dev-build-astro` map edits match the design's leaf architecture verbatim;
  `html-artifact-fidelity` joins `libraries.required` (flow style keeps the
  file at the 500-line `skills:scan` threshold — leaf-caused regression caught
  by verify on `82553fed3`, repaired by `bb243aa0d`).
- Kept tests: `batch-library-map.test.ts` (criteria 1,2,3-headers,4,5,6,7) and
  `batch-size-fit.test.ts` (criterion 8, both refusal forms + private-TMPDIR
  stage cleanup). All run through the commands `plan.md` names; 116 pass on the
  committed head (`check-blm-tests-final`), `akrogon verify` green on
  `bb243aa0d`.
- Criterion 3: byte-identical renders observed (`check-c3-assemble`,
  `check-c3-extract`, `cmp` exit 0 vs saved base renders).
- Criterion 4 deliberate break recorded (restored `batch -> targets.full`
  turns the universal case red, `check-c4-deliberate-break`), discarded.
- Criterion 10 figures re-derived independently: kept log `check-c10-bytes`
  reproduces the report table (84102/35793/32535/0/0/32535/84102/54340).
- Scan for leftovers re-run by test and by me: YAML-shape walk + literal regex;
  only remaining `batch.libraries`-shaped hit before the fix was my own comment
  prose and the `batch/[unit]-batch:` subroutine-token false positive, both
  resolved.
- Doc surfaces: `.claude/skills/AREA.md` still names `routes:` and
  `batch.inject` maps for context splicing — general and still true;
  `llm-context.md`, `batched-delivery.md`, `creating-components.md`,
  `skill-partitioning-migration.md`, `meta-create-skill` contain no claim about
  the removed key. No AREA.md in the diff.
- Spot check: `write-satellite-batch` (parent without `context_loading`) still
  renders the unchanged `libraries.required` branch (0 libraries — parent has
  none), matching the "kept" clause.

## Nits

- N1 (deferred): the criterion-6 test's literal scan treats any `batch.libraries`
  string in `.claude` source/docs as a violation, so a future doc naming the
  removed key would fail a criterion test rather than a doc review. Deferred
  because the brief's criterion 6 names the literal string itself, no such doc
  exists today, and the friction is documented intent of the scan. Promotion
  evidence: a legitimate `batch.libraries` mention appears in docs and trips
  the test.

## Findings

No Fixes. No report gaps material to correctness; criterion proofs recorded
with commands, commits and kept logs.
