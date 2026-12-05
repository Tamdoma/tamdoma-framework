# Leaf review: lane-shape drafts (slot C)

## 1. Concrete defects

- **`verify-area-lanes` `brief.md` Criterion 2 (unpassable):** Requires "`framework:verify:core` holds **exactly one** `--sequential` member", yet `:core` currently has eight (`core-lane-a/b/c`, `rest-a..d`, `test:meta-content-coverage`) that this leaf does not own. **Fix:** Require adding one `--sequential --no-exit-on-error` heavy-chain member holding the two serial area scripts, keeping `framework:core-lane-b`'s other three scripts (`test:form-delivery`, `test:port-parallel`, `test:recording-replay`) and leaving existing lanes until `verify-area-collapse`.
- **`verify-area-lanes` Criterion 2 & `design.md` `## Leaf architecture` (breaks parallel trims):** Allowing explicit `./` file paths contradicts "a deleted file needs no script edit"—when parallel trim leaves delete a listed file, `akrogon` `run-check.ts` `bunTestRefusal` and `bun test` fail on the missing path. **Fix:** Restrict `verify-area-lanes` to `./` folder prefixes (explicit `./` file paths are safe only in `verify-area-collapse`, after trims land).
- **`verify-area-lanes` Criterion 3 & `verify-area-collapse` Criterion 9 (unrunnable as phrased):** `akrogon run-check` refuses `merge_checks` (`bun run framework:verify`) and runs in `akrogon.slice` (no `CPUQuota`). **Fix:** Specify measuring via `AKROGON_RUN_SLICE=akrogon-land.slice akrogon verify --holder <dir>` (or `:cheap`/`:core` via `run-check` with `AKROGON_RUN_SLICE=akrogon-land.slice`).
- **`verify-area-collapse` `brief.md` `What` (`hooks:selftest` contradiction):** Says "`hooks:selftest` as one member, unchanged", but `hooks:selftest` ignores `.claude/hooks/tests/verify-aliases.test.ts`, which this leaf replaces. **Fix:** Say "`hooks:selftest` stays one unsplit member, updating its ignore list only if the replacement wiring-test path changes."
- **`verify-area-collapse` `What` & Criterion 9 (custom-runner & `flaky 1a` gaps):** Requiring custom runners "inside its area's lane" while allowing only one `--sequential` member in `:core` leaves multi-runner/mixed areas ambiguous (`&&` short-circuits; `rerun-named-failures.ts` requires one trailing `bun test`); Criterion 9 also omits "one test at a time (no `--parallel`)" inside each serial script (`flaky 1a`). **Fix:** State that each serial area script runs one test at a time (no `--parallel`), and allow area custom runners via `&&` before a trailing `bun test` or as direct `:core` area-runner scripts.

## 2. Dropped from old briefs

- **`flaky 1a` intra-script serial rule** in `verify-area-collapse` (present in `verify-area-lanes` Criterion 1 and `lane-shape` Taken, absent in `verify-area-collapse` `What`/Criterion 9).
- **Remaining `framework:core-lane-b` scripts** (`test:form-delivery`, `test:port-parallel`, `test:recording-replay`) unmentioned in `verify-area-lanes` `brief.md`.

## 3. Verdict

**Hand off after named fixes** (the five fixes above).
