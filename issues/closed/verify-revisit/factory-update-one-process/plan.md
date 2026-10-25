# Plan: factory-update-one-process

Debate off (`debate: no`); synthesized directly from brief + design + live surfaces.

## Read-first

- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — the 51-spawn runner being replaced.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — shared module every fixture imports; audit shows constants/pure functions only, no mutable globals, no `process.chdir`, no `process.env` writes.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` — the one fixture with a real `process.exit(1)` (line 247); its `section()` helper already accumulates per-section failures.
- `.claude/skills/admin-factory-update/test/release-runner.fixtures.ts` — `process.exit(7|9)` appear only inside string literals written into generated runner files, not live exits.
- `.claude/skills/admin-factory-update/test/install.fixtures.ts` + `root-registry.ts` — top-level `await` + Worker-backed registries pattern; all 6 async fixtures use top-level `await` (throws reach module evaluation), registries `stop()` per case.
- `.claude/skills/test-verify/test/spaced-checkout.test.ts` — consumer that spawns `bun run-fixtures.ts` in a spaced clone; contract kept: same entry, exit 0/1, FAIL naming.
- `package.json` — `test:factory-update` script unchanged; `skills:typecheck` lists `run-fixtures.ts` so the rewrite must typecheck.
- Kept baseline log `issues/open/satellite-binding-seed/audit-ledger-seed/implementation/check-verify-1792859803083-2861540.log` line 18525: `test:factory-update ... Done in 74.59s` clean, 2026-10-24.

## Decisions

- D1 — Sequential dynamic import, one process. `run-fixtures.ts` keeps its file shape (glob `readdirSync` filter `.fixtures.ts` sorted, timestamped log under `os.tmpdir()/factory-update-tests/`, `writeFileSync` log, exit 1 on any failure) and replaces the `spawnSync` loop with `await import(pathToFileURL(path.join(dir, file)).href)` inside try/catch, in sorted order. The design's open question is answered: fixtures are plain top-level scripts, so evaluation on import is the real run — no `bun test` conversion of 52 files.
- D2 — `process.exit` guard during fixture evaluation. During each import, `process.exit` is assigned a throwing stub; a fixture calling `process.exit(n)` throws `new Error("fixture called process.exit(" + n + ")")` which lands in the catch as that file's failure; nonzero `n` fails the file, `exit(0)` ends its evaluation as pass (same as the old child exit-0 path). The real `process.exit` is restored after each import, so the runner's own terminal `process.exit` is genuine.
- D3 — Whole-run output tee. `process.stdout.write`/`process.stderr.write` are wrapped once for the whole run: each call appends the rendered text to `chunks` and forwards to the original stream. This preserves the timestamped log and improves on the old split (stdout/stderr now interleave in true order). `PASS <file>`/`FAIL <file>: <error>` per file, then the existing summary line.
- D4 — `release-strip.fixtures.ts`: replace `process.exit(1)` with `throw new Error(String(failures.length) + " section(s) failed")` after the existing `FAILED (...):"` print. Assertions untouched; the guard in D2 would catch it anyway, but a thrown error is the honest in-process failure signal (design: "a reported failure").
- D5 — No other fixture file is changed. Live audit: no `chdir`, no `process.env` writes, no shared mutable harness state, no `setInterval`, no `process.on` handlers, no `import.meta.main` checks. `import.meta.dir`, `process.cwd()` are unused for fixture logic (runner children spawn with explicit `cwd`). If implementation surfaces a polluter/failing file in-process, it stays on a per-file `spawnSync` fallback path (bounded pool of one) and `implementation/report.md` records the file, the failure or pollution observed, and the evidence (criterion 1's own-process clause).
- D6 — Per-file spawn timeout (900 s) is dropped with no replacement inside the runner; a hung fixture cannot be preempted in-process. The lane/leaf wall bounds the whole run (`spaced-checkout.test.ts` spawns it under a 1800 s timeout; rest-a is sequential). Recorded as a real limitation.
- D7 — Proof test file `.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` (bun:test, committed on the leaf branch). The runner imports no project-local module, so the test copies `run-fixtures.ts` into `mkdtemp` scratch dirs with hand-written scratch fixtures and spawns `bun <scratch>/run-fixtures.ts` — the real product boundary — and asserts on status, PASS/FAIL output, the `process.pid`-sentinel file, and the timestamped log under `tmpdir()/factory-update-tests/`.
- D8 — `skills:typecheck` keeps passing: the rewritten `run-fixtures.ts` and the proof test must satisfy the existing `tsc` invocation (the test file is not in the typecheck list; the runner is).

## Waves

Serial-solo: one wave, one unit.

- Wave 1, Unit 1 — `.claude/skills/admin-factory-update/test/run-fixtures.ts` (rewrite loop), `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` (exit→throw), `.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` (new). Owner: A.

## Done-criteria proofs

### Criterion 1 — one process, same verdicts, before/after wall recorded

- Boundary: the real runner over the real 52-file suite.
- Before: kept clean log `check-verify-1792859803083-2861540.log` line `test:factory-update | Done in 74.59s` (2026-10-24, clean host). After: this leaf's merge verify `Done in` line for `test:factory-update`, recorded in `implementation/report.md` with revision and load; the door reads the full-run after (C X1).
- Command (leaf gate): `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` — exits 0, prints `all 52 fixture files passed`, writes the log. Expected wall well under 74.6 s.
- Size: minutes. Rerun trigger: any change under `.claude/skills/admin-factory-update/test/`.

### Criterion 2 — induced failure exits non-zero, names the file, others still run

- Test: `run-fixtures-proof.test.ts` builds a scratch dir with copied `run-fixtures.ts` plus `b-throw.fixtures.ts` (`throw new Error("planted")`), `a-exit.fixtures.ts` (`process.exit(7)`), `c-ok.fixtures.ts` (`process.stdout.write("c-ok\n")`). Asserts: status 1; output contains `FAIL a-exit.fixtures.ts`, `FAIL b-throw.fixtures.ts`, `PASS c-ok.fixtures.ts` in glob order; `2 fixture file(s) failed: a-exit.fixtures.ts, b-throw.fixtures.ts`; scratch sentinel file contains the same `process.pid` for all three files (one-process proof) — each scratch fixture appends `${process.pid} ${import.meta.file}`.
- Command: `bun test ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` — red at plan time (`check criterion-2-3-proof: 1`, run cd5a49fa): `expect(pids.size).toBe(1)` received 4, one pid per spawned child; FAIL/PASS naming and the summary line already pass under the old runner and stay locked.
- Size: seconds. Rerun trigger: any `run-fixtures.ts` change.

### Criterion 3 — new `*.fixtures.ts` joins by glob; timestamped log written

- Same test file: `d-new.fixtures.ts` (a fourth scratch fixture written before the run, after the runner copy exists — proving glob-at-runtime) asserts `PASS d-new.fixtures.ts` appears; after the run, `readdirSync(path.join(tmpdir(), "factory-update-tests"))` filtered to `.log` contains a file whose name stamps this run (assert `mtime >= runStart`), and its content contains the `N fixture file(s) failed:` line.
- Command: same `bun test` invocation, same test case. Red at plan time on the pid assertion above; glob-join and the timestamped log already pass under the old runner and stay locked.
- Size: seconds. Rerun trigger: runner glob or log-path change.

### Green-gate

- `bun run skills:typecheck` must stay green on the rewritten runner (D8), run via `akrogon run-check --name typecheck -- bun run skills:typecheck`.

## Docs affected

- `.claude/guides/testing.md` — no change (cheaper-proof rule already covers this leaf's shape).
- `admin-factory-update` SKILL.md — no change; runner contract identical to consumers.

## Limitations

- L1 (D6): a fixture that hangs synchronously now hangs the single runner process; outer timeouts still bound it. Accepted under the cut license: no quarantine, no blanket timeout machinery.
