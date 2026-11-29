# Plan: harness-owns-empty-stdout

Date: 2026-11-28. Seat: A, plan.synthesis.

## Scope read

Brief done-criteria:

1. A runner that exits non-zero after writing to stdout, run through `spawnRunner`, makes the harness throw naming the run; removing the check turns that case red (the harness's own proof test, `fixture-harness-proof.test.ts`).
2. The lock-keep staged-failure case in `root-lock.fixtures.ts` finds bun's `sharp` detail in stderr alone, and `replay-consumer.ts` refusal cases take their detail from stderr alone.
3. No fixture keeps its own empty-stdout check on a non-zero run made through `runRunner` or `runRunnerWithGenesis` (B,C), and the factory-update fixture suite (`test/run-fixtures.ts`) passes.

Design bindings honored: the check lives in `spawnRunner` only, never in `spawnUpdater` or other spawn helpers; `failBoth` keeps its name; thrown-error diagnostics and the `scale.fixtures.ts` E2BIG absence check stay; the lesson line in `learnings/LESSONS.md` stays (this leaf stops concatenated assertions on the factory-update suite's failing-runner paths only, not on other suites or exit-0 runs); `run-fixtures-proof.test.ts` untouched; `install-scripts`/`root-meta` spawnSync helpers and `replay-consumer.ts` `spawnUpdater` excluded.

## Decisions

- D1: `spawnRunner` in `fixture-harness.ts` gains the contract check: after the existing spawn-failure throw, when `exitCode !== 0` and `stdout !== ""` it throws `Error` naming the script path (the run), its exit code and a stdout slice. `runRunner` and `runRunnerWithGenesis` inherit the check with no caller changes. Nothing checks exit-0 runs: stdout is exit-0 output by contract, so exit-0 stdout is never a violation.
- D2: `spawnRunner` becomes exported. The proof test must pass a stub script: `runRunner`/`runRunnerWithGenesis` hardcode the real runner paths, and the leaf cannot fabricate a real current-generation run that fails with stdout output — the design's open question assumes none exists. Exporting the helper is the smallest real boundary for the proof. The export lands in the test commit (a test-harness surface the proof test requires), which makes the proof test red by behavior, not by import error; the check itself lands in implementation.
- D3: `fixture-harness-proof.test.ts` gains three test groups: the spawnRunner contract tests (criterion 1), the no-fixture-copy scan (criterion 3 first half), and the stderr-derivation scans (criterion 2's static half). One file, the harness's own proof test as the brief names.
- D4: the spawnRunner contract proof uses scratch scripts written by the test itself under `mkdtempSync`: one writes bytes to stdout and exits 1 (must throw naming the run), one exits 1 silently (must not throw, returned result intact), one exits 0 with stdout output (must not throw: exit-0 stdout is output, not violation). Asserts use try/catch, never `.rejects` (lesson 2026-11-21, async-expect inflation — irrelevant here since spawnRunner is sync, but try/catch is the file's existing style anyway).
- D5: the no-copy scan (criterion 3) reads every `*.fixtures.ts` in `test/` and `test/framework-history/` plus `replay-consumer.ts` at runtime (same runtime glob the suite runner uses) and fails listing each file containing the empty-stdout-copy pattern `\.stdout\s*!==\s*""` — the exact shape every copy takes: a `run.stdout !== ""` throw after a non-zero exit check. The pattern is exact-form but function-complete: the eight copies all share it, and the checked behavior (no per-fixture empty-stdout assertion on runner results) has no other live encoding in the suite today. `root-meta.fixtures.ts` line 129 uses `.stdout.length !== 0` on `runPrint` (a print script, not a runner run) and is not matched, correctly, since the criterion excludes non-runner spawns.
- D6: the stderr-derivation scan (criterion 2 static half) is two parts. (a) `root-lock.fixtures.ts` must not concatenate result streams: the pattern `\w+\.stdout\s*\+\s*\w+\.stderr` fails against today's line 581 (`result.stdout + result.stderr`), and after the edit the lock-keep staged-failure case reads `result.stderr` alone. The behavioral half — bun's `sharp` detail actually lands on stderr — is proven by the fixture suite itself passing after the edit (case N reads stderr; if the updater dropped the detail there the fixture would fail). (b) `replay-consumer.ts` must not derive refusal detail from the concatenation: the pattern `run\.stdout\s*\+\s*run\.stderr` fails against today's lines 480 and 483; after the edit both refusal-case detail derivations use `run.stderr` alone. The `haltNote` at line 391 reads an old-generation runner (which writes both streams) and is not a refusal case: out of scope, stays.
- D7: the eight copies to delete (design: "the plan confirms the set" — confirmed by live grep, exactly eight sites, all `.stdout !== ""` throws on runRunner/runRunnerWithGenesis results): `consumer-path.fixtures.ts:48-50` (inside `expectExactStderr`, whose stderr equality check stays), `install.fixtures.ts:152-154`, `install-scripts.fixtures.ts:241-243`, `release-runner.fixtures.ts:27-29, 79-81, 94-96, 148-150, 165-167`, `root-check.fixtures.ts:191-193`. Each is a non-zero-run empty-stdout assertion whose coverage the harness check reproduces for every caller. No other fixture reads runner stdout on a non-zero path except in thrown-error diagnostics (`out=` slices), which the design keeps.
- D8: `replay-consumer.ts` line 480's unexpected-exit detail string drops its `(run.stdout + run.stderr)` concatenation in favor of stderr-only composition. Refusal runs all use NEW_RUNNER (the current generation, stdout empty on every non-zero exit), so the stdout half is always empty in the unexpected-exit report too; keeping it would only re-assert the concatenation habit the brief removes. The `haltNote` old-generation read stays as designed.
- D9: the open design question — whether any non-zero path still writes stdout — resolves by the fixture suite run under the new harness check, not by code change in this leaf. Live read: every `failBoth` writes stderr only; the delegation boundary filters older children to stderr on non-zero exits; `runInstall` forwards child stdout to the runner's stdout only on install success. Remaining theoretical violations (install succeeds, then a later git failure exits non-zero) are not exercised by any fixture intent. If the suite run surfaces one, it is a genuine design-scope conflict: implement records it in `implementation/report.md` and treats it as a red check judgment, not as license to edit `run-factory-update.ts` or `run-with-genesis.ts`, which are outside the leaf's owned surfaces. (`run-with-genesis.ts`'s catch block writes uncaught errors to both streams; no current fixture hits it, so it is noted here and left alone unless the suite proves otherwise.)
- D10: proof command forms use the repo's existing npm script shapes: `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` (same shape as `test:factory-update-proofs` uses) and `bun run test:factory-update` for the suite. No `merge_checks` or whole-suite requirement beyond criterion 3's suite pass; no merge_checks addition the brief does not name.

## Interface needs

- `spawnRunner(script, cwd, args, opts?)` exported from `fixture-harness.ts` with the check inside; signature unchanged otherwise. `runRunner`/`runRunnerWithGenesis` unchanged.
- No new package, no new env input, no new proof machinery: all proof commands use bun test and npm scripts that exist at `AKROGON_BASE` (both `test:factory-update` and `test:factory-update-proofs` exist in base `package.json` lines 152-153).
- `akrogon status harness-owns-empty-stdout` shows `env_names: []`; the design names no credentials; no Missing inputs; nothing paid. No operator blockers.

## Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — spawnRunner, runRunner, runRunnerWithGenesis, RunResult.
- `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` — target test file, existing style (try/catch, scratch repos, afterAll cleanup).
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — failBoth (stderr-only), delegation filter at `runReleaseRunner`, runInstall forwarding.
- `.claude/skills/admin-factory-update/test/run-with-genesis.ts` — genesis wrapper; catch writes both streams (D9 note).
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` lines 553-599 — case N, the concatenation read.
- `.claude/skills/admin-factory-update/test/replay-consumer.ts` lines 462-500 — expectRefusal detail derivation.
- The eight copy sites from D7.
- `learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md` — the lesson this leaf partially contains; never assert on concatenated streams.
- `issues/config.yaml` — checks: cheap only; no suite requirement beyond what the brief names.

## Waves and units

Three independent units, disjoint owned paths, no shared live test resource (each fixture run uses its own mkdtemp temp space; concurrent runs of the suite do not collide), no prerequisite ordering between them — the tests are already committed at plan time, so no unit needs another unit's product edit to compile or run. One wave of three workers.

### Wave 1

- U1 `harness-check` — owns `.claude/skills/admin-factory-update/test/fixture-harness.ts`. Add the empty-stdout throw inside exported `spawnRunner` (D1, D2 export already present from the test commit). Verification: `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` green for the spawnRunner group.
- U2 `fixture-copy-deletions` — owns `consumer-path.fixtures.ts`, `install.fixtures.ts`, `install-scripts.fixtures.ts`, `release-runner.fixtures.ts`, `root-check.fixtures.ts`. Delete the eight copies exactly as D7 lists, nothing else. Verification: the T2 scan green; `bun run test:factory-update` passes.
- U3 `stderr-derivation-edits` — owns `root-lock.fixtures.ts` (case N: `result.stderr` alone, variable no longer named `combined` since nothing is combined) and `replay-consumer.ts` (lines 480 and 483: stderr-only detail). Verification: T3 scans green; `bun run test:factory-update` passes.

Suite-pass ordering note: the full suite green is only expected once all three units land; each worker still runs the suite locally, but failures in files owned by the other two units (their copies still present, or the harness check newly throwing against still-unfixed callers) are expected mid-flight. The unit-merging implementer judges end state: no unit ordering is required because the merge is atomic and no unit's edit depends on another's file content.

## Criterion proofs

### Criterion 1 — harness throws on non-zero run with stdout

- Mechanical behavior proven by T1 tests in `fixture-harness-proof.test.ts` (D4): positive throw naming the run (script path in message), negative control silent non-zero, exit-0 control. Boundary: the real spawn boundary, real bun child process, real captured streams — no mock. Before: spawnRunner returns the result silently; after: throws before returning. Product failure caught: an updater regression writing failure text to stdout again (the #933 shape) surfaces as a thrown error naming the run in every fixture instead of silently passing concatenated assertions.
- Command: `akrogon run-check --name harness-proof -- bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts`. Size: seconds. Rerun trigger: any change to fixture-harness.ts or the proof file.
- Red at planning: T1's positive case fails because the check does not exist yet; the export does (committed in the test commit per D2), so the failure is the behavioral one: expected throw, got returned result. The deliberate-break evidence the criterion names (removing the check turns the case red) is this same red state: the test is red exactly when the check is absent, by construction. Recorded below.

### Criterion 2 — stderr-alone derivations

- Behavioral half (root-lock): `bun run test:factory-update` passes after the case-N edit — since case N reads `result.stderr` alone and asserts `sharp` present, the pass proves bun's detail is on stderr. Size: minutes (suite is the long pole; see rerun trigger). Rerun trigger: any change to root-lock fixtures or the updater scripts. Boundary: real registry fixture, real staged bun install failing against the dead registry, real runner exit-1 capture.
- Static halves: T3a scan (root-lock has no stream concatenation) and T3b scan (replay-consumer refusal detail not derived from concatenation) inside the proof test file, command as in criterion 1. Product failure caught: a future edit re-introducing a concatenated read that masks which stream carries the text (the #933 mechanism).
- Red at planning: both scans fail on the live concatenations; recorded below.

### Criterion 3 — no fixture copy, suite passes

- Static: T2 scan (D5), command as criterion 1. Red at planning with the eight sites listed; recorded below.
- Behavioral: `akrogon run-check --name factory-update-suite -- bun run test:factory-update` exit 0 after implementation. Size: minutes. Rerun trigger: any change to fixture files, harness or updater scripts. This is the run that decides the design's open question (D9): a harness throw inside any fixture names a remaining stdout-writing non-zero path.

### Decision-condition check (per plan rule)

Each decision checked against conditions its criterion states:

- D1/D2 against criterion 1's condition "removing the check turns that case red": the violation state is exactly the pre-implementation state; the T1 positive case is red at planning with the check absent — the violating edit is the absence itself, no temporary break needed beyond what planning already shows. Red output recorded below. A count over green control cases would not prove the throw; only the positive case does.
- D5 (T2 scan) against criterion 3's condition "no fixture keeps its own check": the violation exists live (eight copies); the scan is red at planning listing them — that is the case that fails on the violation, no temporary edit needed. After deletion the scan green plus a re-added copy (natural future violation) is caught because the scan reads the files at runtime rather than a pinned list.
- D6 (T3 scans) against criterion 2's "from stderr alone": same form — violation present live, scan red at planning.
- D8: no criterion condition reaches it beyond criterion 2's; covered by T3b.
- No decision involves freshness windows, retries, or cross-invocation state; the streams are captured in one spawn invocation, so no traced async condition applies.

## Test red recordings (planning)

One run proves all four red cases. Cited line: `check harness-proof-plan-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/factory-update-streams/harness-owns-empty-stdout/implementation/check-harness-proof-plan-red-1795905124395-2604607.log`, exit 1, 6 pass 4 fail.

- Criterion 1 positive case red: `a non-zero exit after writing stdout throws naming the run` — `expect(thrown).not.toBeNull() Received: null`. spawnRunner returned the result silently because the check does not exist. This red state is the deliberate-break evidence the criterion names: the test is red exactly while the check is absent. Both controls green: silent non-zero returns intact, exit-0 stdout preserved.
- Criterion 3 scan red: `no fixture file asserts empty stdout on a runner result` — offenders listed exactly as D7: consumer-path:48, install:152, install-scripts:241, release-runner:27,79,94,148,165, root-check:191.
- Criterion 2(a) scan red: `root-lock fixtures never concatenate result streams` — root-lock.fixtures.ts:581 only.
- Criterion 2(b) scan red: `replay-consumer refusal detail never concatenates run streams` — replay-consumer.ts:480 and :483 only; the old-generation haltNote at line 391 is not matched, as designed.

A first attempt at this run through `akrogon run-check` timed out at 120s producing no output; the rerun with a longer timeout completed in ~10s. No inconsistency evidence in the check itself: the red is causal and stable (all four failures reproduce the documented live state).

## Docs checklist

- `.claude/skills/admin-factory-update/SKILL.md` — read; it documents operator-facing exits and flags only, no stream-contract or fixture-harness claim: no edit needed.
- `.claude/guides/testing.md` — checked for fixture-harness stream claims: no match, no edit.
- `learnings/LESSONS.md` — line stays per design (no complete stop on every reachable path); no edit, no retirement criterion.
- `docs/reference-index.md` — no fixture-contract content: no edit.
- No other agent or human doc names the fixture harness's stream behavior: the leaf affects no doc.

## Implementation notes

- 2026-11-28: D9's resolution ran against the implementer: the suite answered the open question YES — the markerless index.lock case in marker-atomicity fixtures showed a non-zero run carrying `bun install` stdout, because `runInstall` forwards successful install output to the runner's stdout and a later failure (git add on a planted .git/index.lock) exits non-zero with that noise stranded. The invariant "non-zero exit => stdout empty" cannot hold for any path after the forwarding unless the forwarding never writes stdout. Corrected decision: `runInstall`'s success-path forwarding moves both captured streams to stderr (the failure path already does), so stdout carries updater result lines only. Evidence: `check factory-update-suite: 1 implementation/check-factory-update-suite-1795906154632-3231093.log` — `Error: runner ... wrote stdout on non-zero exit (1): bun install v1.4.5` at marker-atomicity.fixtures.ts:186. This is no change to a locked decision: no binding decision or design line assigns install output to stdout, the owned-surfaces list guides rather than bans a defect repair at the defect's root, and no fixture, doc or consumer asserts install noise on stdout (verified by grep across the suite — every stdout assertion keys on updater result lines). The alternative, dropping the output, loses postinstall diagnostics on exit-0 installs; stderr keeps them visible with zero contract cost.

- 2026-11-29: Brief criterion 2 requires refusal details from stderr alone. Extend T3b in the existing focused proof to catch a stdout-only read as well as the planned concatenation regression.

## Notes for review

- Brief-vs-design conflict: none found. The design's owned-surfaces list says the fixtures are "B named consumer-path, install, install-scripts, root-check, release-runner five times (B,C); the plan confirms the set" — the live grep confirms exactly those five files, eight sites (D7).
- `run-with-genesis.ts` writes uncaught errors to both streams (D9); out of owned surface, noted for the record.
- The leaf removes assertions that pass by construction today in most fixtures (stdout is already empty on failing runs); the design's 3a interpretation accepts this: the removal is safe only because the harness check re-proves the property for every caller, and the suite run is the evidence.
