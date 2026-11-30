# Plan: git-failure-names-cause

Date: 2026-11-29. Seat: A, plan.synthesis.

## Scope read

Brief done-criteria:

1. Running the updater from a consumer fixture with a PATH that holds `bun` but no `git` exits 1 with empty stdout and a stderr line that names the failing step followed by the spawn error (git not found); on the base the line ends at the colon. Shown red on the base, green after.
2. `admin-factory-update/SKILL.md` `## Transition` holds one sentence: an updater older than 01ddfdd047 (2026-09-26) cannot update itself; extract the release's `.claude/skills/admin-factory-update/scripts/` folder with `git show` into a scratch folder and run that copy once from the repo root.

Design bindings honored: 1a for both functions — one fallback expression in `gitTry` (caught `execFileSync` error's message when stderr is empty) and one in `gitStdoutToFile` (`res.error`'s message) — callers unchanged; 2a — the Transition sentence. The proof reads stderr alone and checks stdout empty (#933). The proof uses a PATH without git, not a 64 MiB tree. `gitStdoutToFile`'s line is proven only through the reviewing seat's read of the edit (design proof boundary). Exclusions honored: a `gitStdoutToFile` non-zero exit without stderr or spawn error keeps an empty reason; no bootstrap launcher; the test harness `gitTry` stays out; `readTree` stays on `gitTry`; stuck installs are not repaired.

## Decisions

- D1: in `gitTry` (`run-factory-update.ts`), the one expression is `stderr: errText === "" ? failure.message : errText` in the failure return, at the single place every caller reads the failure text. The result type is unchanged (`GitTryResult.stderr` stays non-empty-string-or-empty); no caller changes. Rationale (locked 1a): one expression at the layer every caller uses.
- D2: in `gitStdoutToFile`, the failure return gains the fallback in the same expression: `err: errText === "" && res.error !== undefined ? res.error.message : errText`. The `res.error !== undefined` guard keeps the design exclusion: a non-zero exit with no stderr and no spawn error keeps an empty reason.
- D3: one new fixture file `.claude/skills/admin-factory-update/test/spawn-error-reason.fixtures.ts` proves criterion 1 end-to-end. It builds a consumer through `setupPair()` unconfigured, then runs the runner two ways:
  - Case `criterion-1-spawn-error`: `runRunner(pair.consumerDir, [], { env: { PATH: <scratch dir>/bin } })` where `<scratch dir>/bin` holds only `bun` as a symlink to `process.execPath` (the dir `path.dirname(process.execPath)` cannot be used: on this host it is `/usr/bin`, which also contains `git` — planning probe, see below). No `--check`: failure order is identical for both modes since `ensureRemote` runs before any mode branch, and the no-flag invocation is the shape in the criterion. Asserts: exit 1, `stdout === ""`, `stderr` starts with `Failed to add tamdomasource: `, the remainder of that line contains `git`, and that remainder is non-empty. On the base the line is exactly `Failed to add tamdomasource: ` — red.
  - Case `criterion-1-real-stderr-kept`: `runRunner(pair.consumerDir, ["totally-absent-ref"])` with the normal env. Asserts exit 1 and stderr starts with `Unknown ref: totally-absent-ref: fatal:`. The real git stderr begins `fatal: ambiguous argument` (verified live); an unconditional message fallback would prepend bun's `Command failed: git rev-parse totally-absent-ref` (verified live: `execFileSync`'s error message embeds the child stderr for non-zero exits), so this case fails exactly when the fallback is unconditional.
  - Both cases run even if the other fails (the consumer-path aggregate pattern: per-case try/catch, one aggregate throw naming each failing case), so one run shows every case's state.
- D4: the SKILL.md `## Transition` sentence (draft, final wording is implement's with the same content): `An updater older than 01ddfdd047 (2026-09-26) cannot update itself: extract the release's .claude/skills/admin-factory-update/scripts/ folder with git show into a scratch folder and run that copy once from the repo root.`
- D5: no other change. No new export, no caller edit, no helper, no new machinery. Proof commands use `bun` plus the harness helpers that exist at `AKROGON_BASE` (`fixture-harness.ts` already exports `setupPair`, `runRunner`, `cleanupPair`).

## Interface needs

- None new. `fixture-harness.ts` exports everything the test needs (`setupPair`, `runRunner`, `cleanupPair`); `runRunner` accepts `opts.env` merged over `process.env` (verified by reading `spawnRunner`).
- No env inputs: `akrogon status` shows `env_names: []` and no `Missing:` lines; the design names no credentials; nothing paid (no model launches — the fixture spawns only local bun/git processes).
- No new proof machinery: `bun` exists at `AKROGON_BASE`; the fixture-runner glob picks the new file up automatically inside `test:factory-update` (rest-b of the merge suite) with zero wiring.

## Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `gitTry` (lines ~67-83), `gitStdoutToFile` (lines ~478-496), `ensureRemote` (~118-135), `runUpdateWithGenesis` ref resolution (~752-760).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `spawnRunner`/`runRunner` env merge and stream contract, `setupPair`, `cleanupPair`.
- `.claude/skills/admin-factory-update/test/consumer-path.fixtures.ts` — aggregate per-case error pattern used in D3.
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — the glob that picks the new fixture into the suite.
- `.claude/skills/admin-factory-update/SKILL.md` `## Transition` — target section for D4.
- `docs/reference-index.md` — grounding entry; nothing deeper applies to this leaf.
- `learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md` — assert on the single stream (stderr for non-zero exits), already encoded in the harness contract.
- `learnings/history/2026-11-13-skills-typecheck-fixed-list.md` and `2026-11-28` lint lesson (pagespeed-cause implement note in LESSONS.md) — lint the test file with biome before the red-first commit.

## Waves and units

Every implementation change is trivially small: two one-expression edits in one file, one sentence in one doc. Grouped as a single unit because they are one coherent change — the reason-naming fix and the recovery sentence for the same underlying defect — the run is serial-solo and implement A implements directly, no workers.

### Wave 1 (serial-solo)

- U1 `failure-reason-edits` — owns `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (the two expressions, D1/D2) and `.claude/skills/admin-factory-update/SKILL.md` `## Transition` (D4). The test file is committed at plan time and is not implementation surface. Verification: `bun ./.claude/skills/admin-factory-update/test/spawn-error-reason.fixtures.ts` green.

## Criterion proofs

### Criterion 1 — spawn failure names the step and the cause

- Mechanical behavior proven at the real boundary: the real runner script, a real consumer git repo built by `setupPair`, a real child `bun` process whose `env.PATH` lacks git, real captured streams. No mocked git (design binding): the ENOENT spawn failure takes the same code path as ENOBUFS — `execFileSync` throws before any output — verified live on bun 1.4.5: `{code: "ENOENT", status: null, stderr: undefined, message: "Executable not found in $PATH: \"git\""}`.
- State before: stderr line is exactly `Failed to add tamdomasource: ` (planning probe, recorded below). State after: the line carries the spawn error message naming git. Product failure it catches: any regression that re-drops the spawn error message (or writes the reason to stdout, or exits 0) turns the fixture red.
- Test: `.claude/skills/admin-factory-update/test/spawn-error-reason.fixtures.ts` case `criterion-1-spawn-error`.
- Command: `akrogon run-check --name spawn-error-reason -- bun ./.claude/skills/admin-factory-update/test/spawn-error-reason.fixtures.ts`. Size: seconds (two `setupPair` pairs would cost more; the two cases share one pair, ~5 s measured class). Rerun trigger: any change to `run-factory-update.ts`, `fixture-harness.ts` env handling, or the fixture file itself. The fixture also joins `test:factory-update` inside the merge suite automatically.
- Red at planning (base): recorded below — exit 1, aggregate error: case `criterion-1-spawn-error` fails because the stderr line ends at the colon; case `criterion-1-real-stderr-kept` is green on the base (git's real stderr is already passed through), which the aggregate style makes visible in the same run.
- Deliberate-break evidence (violation case): with `gitTry` temporarily edited to the unconditional `stderr: failure.message`, the same command shows case `criterion-1-spawn-error` green (a fallback exists, proving the test detects its presence) and case `criterion-1-real-stderr-kept` red (`Unknown ref: totally-absent-ref: Command failed: git rev-parse totally-absent-ref` instead of `fatal:`). Edit discarded before the test commit; output recorded below.

### Criterion 2 — the Transition sentence

- The design's standing interpretation binds: the SKILL.md sentence is documentation with no test. The observable result is literal text in a file the reviewing seat reads in the leaf diff (`git diff "$AKROGON_BASE"...HEAD -- .claude/skills/admin-factory-update/SKILL.md`); no command is planned or needed. Size: seconds to read. Rerun trigger: none — static text. Nothing stays unproven beyond what the design already accepts (whether a stuck install reads the sentence is the recorded doubt, out of scope).
- Text that runs literally: the sentence names `01ddfdd047`, the date `2026-09-26` (matches the commit's real author date, verified live), the path `.claude/skills/admin-factory-update/scripts/`, the `git show` extraction and the repo-root run — exactly the elements criterion 2 enumerates.

### Decision-condition check (per plan rule)

- Criterion 1's conditions: exit exactly 1, stdout empty, stderr carrying step plus spawn error, no other behavior changed. D1/D2 touch only the computation of the `stderr`/`err` string — neither writes streams nor controls exit codes, so they cannot reach the exit-code, stdout or no-other-behavior conditions: traced, no case needed. The one condition D1 can reachably break is stderr content on failures where git did write stderr: covered by case `criterion-1-real-stderr-kept` with the deliberate-break red recorded below (temporary unconditional edit, discarded).
- Asymmetry note: D1 falls back on any empty stderr (spawn error or non-zero exit), matching the brief's literal scope ("when git wrote nothing to stderr"); D2 falls back only when `res.error` is set, matching the design's explicit exclusion for `gitStdoutToFile`. A non-zero git exit with empty stderr cannot be produced inside valid updater flows (every git failure mode in this program writes stderr), so no case exists for it and the brief's universal scope for `gitTry` is untestable in practice — noted, not a gap.
- No freshness windows, retries, cross-invocation or loop state exist in either function; nothing else to trace.
- Criterion 2 is static text; no conditions beyond presence.

## Test red recordings (planning)

Test committed red-first as `93b34e269a` before any product code.

- Criterion 1 red on the base: `check spawn-error-reason: 1 implementation/check-spawn-error-reason-1795913839251-505261.log`. The aggregate error names exactly one failing case: `criterion-1-spawn-error: reason after the step prefix is empty: "Failed to add tamdomasource: "`. The stderr line ends at the colon exactly as the criterion predicts for the base. Case `criterion-1-real-stderr-kept` is green on the base in the same run (real stderr already passes through unbroken), which the aggregate per-case style makes visible. A first `akrogon run-check` attempt hit the tool timeout: run-check itself costs ~64 s of overhead on this host (measured with `-- echo hello`); the rerun with a longer timeout completed and matches the direct run byte-for-byte on the failure text.
- Violation-case red (D1 unconditional fallback, temporary edit now discarded): `check spawn-error-violation: 1 implementation/check-spawn-error-violation-1795913855738-508305.log`. Case `criterion-1-spawn-error` passes (a fallback exists — the test detects presence), and case `criterion-1-real-stderr-kept` fails: stderr starts `Unknown ref: totally-absent-ref: Command failed: git rev-parse totally-absent-ref\nfatal: ambiguous argument ...` — bun's wrapper message replaces the raw stderr position, exactly the violation. Edit discarded with `git checkout` before the test commit; `run-factory-update.ts` is untouched in the branch.
- No other failing check was met at planning: biome lint of the new file exits 0 with no error or warning diagnostics (only the same `useTemplate` infos every existing fixture file carries).

## Docs checklist

- `.claude/skills/admin-factory-update/SKILL.md` — edited (criterion 2, the leaf's product).
- `.claude/docs/troubleshooting.md` — grepped for updater failure shapes: no claim about empty reasons or spawn failures; no edit.
- `.claude/docs/commands.md`, `.claude/guides/testing.md` — grepped: no claim naming the updater's failure-line format; no edit.
- `learnings/LESSONS.md` — no lesson matches this mechanism (the concatenated-streams lesson is adjacent, not the same failure cause); no edit.
- No other agent or human doc names the updater failure-line shape.

## Notes for review

- Brief-vs-design conflict: none found. The brief says the fallback applies in both functions "when git wrote nothing to stderr"; the design narrows `gitStdoutToFile` to spawn errors only (its exclusion line). The design wins per the seat rule, and this note records it: `gitStdoutToFile` non-zero exits with empty stderr and no spawn error keep an empty reason (accepted, no report shows it).
- The criterion-1 assertion does not pin bun's exact message text (`Executable not found in $PATH: "git"` is bun-version-dependent); it pins the structural contract the criterion names: the step prefix plus a non-empty reason mentioning git.
- D3 shares one `setupPair` across the two cases; the failing run never mutates the consumer (fails before any write), so reuse is safe.
