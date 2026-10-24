# Design: ignored-path-reader

## Binding decisions, verbatim

From [spaced-path-readers](issues/chart/spaced-path-output/forks/spaced-path-readers.md) Taken, A's pick under autopilot, 2026-10-21:

- Q3b: one pure NUL row parser in `checkout-guard-shared.ts` returns `{ xy, relPath }` rows and consumes a rename/copy row's source field; `readPorcelain` and `snapshotIgnoredEntries` both use it. `snapshotIgnoredEntries` runs `git status --porcelain=v1 -z --ignored` (same ignored mode) and keeps `!!` rows, trailing-slash strip, scratch exclusions and `walkIgnoredDir`. Reason: the defect came from two copies of one reader. Rejected 3a (recreates the two copies) and 3c (measured: changes the snapshot set).
- Q4a: `snapshotIgnoredEntries` throws when `git status` or `git rev-parse --show-toplevel` fails or cannot spawn, naming the git args, cwd, exit code and stderr or spawn error, never stdout. The check-scratch test "non-git cwd yields an empty snapshot and cannot fail the sensor" is deleted as a false expectation (no supported caller). Reason: an empty set on failure lets the guard pass with its sensor off. Rejected 4b and C's gated variant (keeps a branch for a mode with no caller).

Excluded here: Q1c and Q2b (batch-lane stdout and its readers) belong to the sibling leaf `handoff-path-lines`.

Off route (chart): `git-ops.ts` `parsePorcelainPath` and `step-baseline.ts` `parsePorcelainLine` unquote with `JSON.parse`, which handles spaces and tabs but not git's octal escapes, so non-ASCII tracked paths there stay as-is; they stay unchanged (C); newline and non-UTF8 bytes stay a known limit shared with `readPorcelain`'s utf8 decode.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1 and 2 reproduce a proven bug, so they fail on the base and pass after; criteria 3 and 4 are new behavior shown by one deliberate break. The real boundary is each guard script run as a CLI over a mkdtemp git repo, as the existing guard tests already do; no new machinery. The fixture must make git list the ignored file individually (a tracked file inside the ignored directory, or a file-pattern ignore), because with only `.temp/` ignored and nothing tracked inside git prints `!! .temp/` and the current code passes. The deleted non-git test is a false expectation after Q4a. No outside call: the `git status -z` behavior is recorded in readiness `proofs`.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/scripts/checkout-guard-shared.ts`: new exported parser over the `-z` stdout buffer; `snapshotIgnoredEntries` uses it, keeps `--ignored` (not `--ignored=matching`), and throws on failed `status` or `rev-parse` with args, cwd, exit code and stderr or `error.message`.
- `.claude/hooks/scripts/run-with-checkout-guard.ts` `readPorcelain`: keeps its args (`--porcelain=v1 -z --untracked-files=all`), tracked hashing and throw; its row loop becomes the shared parser.
- `.claude/hooks/scripts/run-with-root-state-guard.ts`: `--check-scratch` snapshot calls reach the new throw.
- Tests: `.claude/hooks/tests/run-with-checkout-guard.test.ts`, `.claude/hooks/tests/run-with-root-state-guard.test.ts`.

Consumers of the changed state: `run-with-checkout-guard.ts` `snapshotCheckout` and `diffCheckouts` rely on `ignored` holding repo-root-relative paths, which `-z` porcelain keeps from any cwd (C measured); `run-with-root-state-guard.ts` compares `ignoredBefore` and `ignoredAfter`.

Open for the plan: how the root-state guard reports the new throw (uncaught error exit 1 vs a `[root-state-guard]` line) so criterion 4's message names the git command.
