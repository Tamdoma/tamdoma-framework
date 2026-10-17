# Review A: recording-replay

Base 9bc74b0bb, reviewed head 1f27fe68c (rebased on origin/main, unchanged). Verdict: **fix**.

## Fixes

- F1 — Committed `.capture-*` artifact dir is scanned as a replay candidate. `replayRecording` collects every `case.json` under `<pin>/recordings/` with no dot-directory exclusion, so `standard/p2-r2-bucket-create/.capture-2026-10-16T11-23-24-381Z/case.json` (written by the live run and committed) becomes a second candidate for the same pin and case name. Realistic source: any caller replaying `["r2","bucket","create",<name>]` without `case` — today the leaf's own tests do. Consequence now: `bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts` is red on the reviewed head — criterion-1 expects 49 cases and counts 50; the criterion-2 success replay returns the capture's stdout (`probe-20261016-lr2-std-uploads`) instead of the recording; an argv-only call goes `recording-missing: ambiguous: p2-r2-bucket-create, p2-r2-bucket-create` (reproduced live). Hits done-criteria 1, 2, 3. Fix direction: exclude dot-directories from the recordings scan (and from `declarationsForPin`'s walk for symmetry), or store captures outside the case tree.
- F2 — `recording-capture.test.ts` imports `runCapture` from `recording-capture.ts`. The locked design (capture plan 3a, binding) says the command "is imported by no test or CI path", and brief criterion 6 repeats it. Realistic source: the leaf's own test file — first line `import { runCapture } from './recording-capture'`. Consequence: the designed import isolation is already broken at delivery; `test:recording-replay` in `framework:verify:core` loads the live command in-process. Fix direction: exercise refusals and `--list` through the shipped CLI (`Bun.spawn` on `bun recording-capture.ts …`, cwd fixture), which also tests the real boundary; `declarationsRoot`/`noWriteDir` seams can then go.

## Nits

- N1 — `--replace` writes a reduced-shape `case.json`/`meta.json` (no `context`, `notes`, `failure_ref`, `reproduced`, `duration_seconds`), diverging from the captured case shape the design describes. Unreachable today (no grant left), promote to Fix if a replace run ever lands.
- N2 — `normalize` splits on `""` when a resource slot has no argv position (`recordedNames`/`capturedNames` empty string), blanking compared streams. Unreachable: every runnable case's slots are in argv.
- N3 — `scanRecordingImports` matches only `data/recordings/` with a trailing slash; a `path.join(dir, "data", "recordings")` split-literal escapes it.
- N4 — Criterion 5's "existing file changes only when an explicit replace flag is passed" is proven only on the unchanged side; the `--replace` path was never exercised (grant bound consumed). Documented in report.md.
- N5 — Report claims the absence sweep confirmed lr1's bucket; the sweep filtered `probe-20261016-lr2`, so lr1's absence rests on the successful cleanup spawn, not a read-back. No leftover suspected; noted for accuracy.

## Verification evidence

- `diff -r` of all three copied trees vs the chart record (excluding cases.json/README.md/.capture-*): empty. `check` output cited in report.
- `bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts` on reviewed head: 6 pass, 2 fail (the two reds above).
- `bun -e` argv-only replay of `p2-r2-bucket-create`: `recording-missing: ambiguous` — F1 repro.
- `akrogon verify` receipt on head: `verify leaf 1f27fe68c: green` — but config `checks` only run `framework:verify:cheap`, which does not include `test:recording-replay`; the leaf tests' last green predates the `.capture-*` commit (proof-order slip, covered by F1).

No AREA.md in the diff. READMEs beside the cases match the shipped flags. Committed `.capture-*` evidence dir is the source of F1 — the artifact is right to keep; the scan must skip it.
