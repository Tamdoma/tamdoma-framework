# Spaced path readers

## Question

Q1. How does `prepare-rendered-review.ts` get each full handoff path from `batch-lane.ts create`, whose stdout is one `<absolute handoff path> <count>` line per handoff? Options seen so far: (a) take the text before the last space (`line.slice(0, line.lastIndexOf(' '))`), as `run-satellite-live-replay.ts` already does; (b) export one line parser from `batch-lane.ts` and call it; (c) change the producer to print a format that cannot be mis-split (path only, or JSON lines) and update every caller.

Q2. Do the other `split(' ')[0]` readers of `create` output join this leaf? Sites at main: `record-composition-spine.ts` (2), `run-lookup-tools-proof.ts`, `run-extract-worker-reads-proof.ts`, `run-variant-count-proofs.ts`, `record-mockup-video.ts`, `record-mockup-bundle.ts`, `run-batch-lane-trace.ts` (2), all under `.claude/workflow/scripts/`. Options: (a) no, only the reported consumer-facing script; (b) yes, every reader moves to the Q1 answer.

Q3. How does `snapshotIgnoredEntries` in `checkout-guard-shared.ts` read ignored paths so a name with a space or other quoted byte is used as-is? Options seen so far: (a) `git status --porcelain=v1 -z --ignored`, split on NUL, keep `!! ` rows and consume a rename/copy row's source field, as `readPorcelain` in `run-with-checkout-guard.ts` does; (b) move one NUL row reader into `checkout-guard-shared.ts` used by both `readPorcelain` and `snapshotIgnoredEntries`; (c) `git ls-files --others --ignored --exclude-standard --directory -z`.

Q4. `snapshotIgnoredEntries` returns an empty set when `git status` exits non-zero, so the guard compares two empty sets and passes. Does the changed call keep that, or throw with the git args, exit code and stderr as `readPorcelain` does?

### Carries

- Destination (CHART.md): from a checkout whose path or ignored file names contain spaces, prepare-rendered-review prints each full handoff path and hooks:verify passes its checkout guard.
- Opening map: #345 and #356 hold at main bdf91be0b (A,B,C); forks named: parse trailing count vs structured producer output; `-z` reader (A,B,C). [map-merged](../../handback-offer-withdrawn/slots/map-merged.md)
- Sources: Tamdoma/tamdoma-framework#345, #356 (INTAKE.md).

## Findings

Inspected at main ff9c9a8ea, 2026-10-21 (A).

- better-than-training: `batch-lane.ts` create writes `join(opts.handoffDirAbs, file) + ' ' + count + '\n'` per handoff; `repair` shares the emit path. `prepare-rendered-review.ts` `prepareRenderedReview` maps each line with `line.split(" ")[0]` and `main` prints `units=<n> handoffs=<n>` then each path.
- better-than-training: other create readers: the eight `split(' ')[0]` sites above; `run-satellite-live-replay.ts` uses `lastIndexOf(' ')`; `blueprint-run.ts` and `run-context-acceptance.ts` list the handoff dir and ignore stdout.
- better-than-training: `snapshotIgnoredEntries` runs `git status --porcelain --ignored`, keeps lines starting `!! `, `lstatSync`s `repoRoot/rel`, walks ignored dirs. Callers: `run-with-checkout-guard.ts` (`hooks:selftest`) and `run-with-root-state-guard.ts` (`hooks:verify`). `readPorcelain` uses `--porcelain=v1 -z --untracked-files=all` and throws on git failure.
- better-than-training: hook readers `git-ops.ts` `parsePorcelainPath` and `step-baseline.ts` `parsePorcelainLine` already unquote C-quoted paths.
- measured, git 2.56.0, scratch repo, 2026-10-21: without `-z`, `!! ".temp/a b.jpg"` and `?? "c d.txt"` are quoted; with `-z` both are raw. `git ls-files --others --ignored --exclude-standard --directory -z` lists `src dir/` and also `src dir/e f.log` where status lists only `src dir/`, so 3c changes the snapshot set.

## Taken

Blind notes [B](../slots/spaced-path-readers-B.md), [C](../slots/spaced-path-readers-C.md); merged [notes](../slots/spaced-path-readers-merged.md); rebuttals [B](../slots/spaced-path-readers-rebuttal-B.md), [C](../slots/spaced-path-readers-rebuttal-C.md). B moved to Q1c, Q3b in rebuttal; C moved to unconditional Q4. B ran the 23-site rendered-review fixture at a spaced TMPDIR: it fails on cut handoff paths; 46 guard tests pass at a spaced TMPDIR today.

- better-than-training (C): fixture capture scripts parse create output: `composition-spine/scripts/capture-landing-composition.ts`, `client-voice-spine/scripts/capture-website.ts`, `schema-spine/scripts/capture.ts` (`/\.json \d+$/` then first-space). `prepare-briefs.ts` re-prints create stdout verbatim. `gate-repairs.ts` prints `WRITTEN <path> <unit-count>` (other producer).
- better-than-training (A): `--check-scratch` has no caller outside `run-with-root-state-guard.test.ts` (grep of package.json and `.claude`). `framework:verify:cheap` (the `checks`) runs neither `hooks:selftest` nor `test:audit-satellite-network`.

## Taken

A's pick under autopilot, 2026-10-21, not operator words. No standing consultant dissent.

- Q1c: `batch-lane.ts` `emitHandoffs` prints each handoff's absolute path alone on its line, for `create`, `rewrite` and `repair`; the header comment says so. Reason: no reader uses the count, and a line holding only the path cannot be mis-split by any reader, script or agent. Rejected 1a (keeps the ambiguous format; 10 of 11 readers got it wrong) and 1b (same reader edits, still a format that needs a parser). JSON lines rejected: more code per reader, newline-in-path stays unsupported one level up.
- Q2b: every reader of that stdout takes the whole line of `.json` lines: `prepare-rendered-review.ts`, the eight `.claude/workflow/scripts/` sites, `run-satellite-live-replay.ts` (repair), and the fixture capture scripts above. `prepare-briefs.ts` stays pass-through. A closing grep shows no first-space, last-space or `\.json \d+$` read of batch-lane output. Rejected 2a: leaves the same defect and, under 1c, zero-match filters.
- Q3b: one pure NUL row parser in `checkout-guard-shared.ts` returns `{ xy, relPath }` rows and consumes a rename/copy row's source field; `readPorcelain` and `snapshotIgnoredEntries` both use it. `snapshotIgnoredEntries` runs `git status --porcelain=v1 -z --ignored` (same ignored mode) and keeps `!!` rows, trailing-slash strip, scratch exclusions and `walkIgnoredDir`. Reason: the defect came from two copies of one reader. Rejected 3a (recreates the two copies) and 3c (measured: changes the snapshot set).
- Q4a: `snapshotIgnoredEntries` throws when `git status` or `git rev-parse --show-toplevel` fails or cannot spawn, naming the git args, cwd, exit code and stderr or spawn error, never stdout. The check-scratch test "non-git cwd yields an empty snapshot and cannot fail the sensor" is deleted as a false expectation (no supported caller). Reason: an empty set on failure lets the guard pass with its sensor off. Rejected 4b and C's gated variant (keeps a branch for a mode with no caller).
