# Brief: pre-page-evidence

## What

`verify-astro-architecture.js` run with no `--dist-root` and no `--strict` skips the dist assertion and Checks 21 and 29, each with a printed skip line counted in the summary, and runs its source checks. `--strict` without `--dist-root` still fails. The documented post-build command in `whole-skill-default.md` gains `--dist-root`.

## Why

Seed #647. The pre-page command in `pre-page-gate.md` passes no `--dist-root`, so the verifier exits `DIST_ROOT_MISSING` before any check, and building a dist before page assembly fails `PAGE_MAP_BINDINGS_INVALID`.

## Done-criteria

1. The pre-page command exactly as `subroutines/phases/pre-page-gate.md` documents it, run on a fixture project with no `dist/`, runs the source checks and prints a skip line for the dist assertion and for Checks 21 and 29, each counted in the summary.
2. `--strict` without `--dist-root` exits non-zero with `DIST_ROOT_MISSING`.
3. A legacy `--dist-dir` argument is rejected with its existing named error with and without `--strict`.
4. The post-build command in `subroutines/phases/whole-skill-default.md` passes `--dist-root` and reaches the checks on a built fixture, and `libraries/prohibitions.md` tells the reader to run the non-strict command before page assembly and the strict command with `--dist-root` after the build (D).
5. `subroutines/phases/pre-page-gate.md` is byte-identical to head (C).
