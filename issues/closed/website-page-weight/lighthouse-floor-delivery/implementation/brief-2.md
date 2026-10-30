# Sub-brief 2: gate run policy with LIGHTHOUSE_ENVIRONMENT (unit U2)

## 1. Goal

Give `verify-lighthouse-floor.js` a best-of-three run policy (plan decisions
D6–D8, D10): a below-floor page reruns up to three times until one reaches the
floor, best score governs; every run line carries score, `benchmarkIndex` and
load1; a below-floor run with `benchmarkIndex <= 1000` ends the page as
`LIGHTHOUSE_ENVIRONMENT:<route>`; three below-floor runs all above 1000 stay
`LIGHTHOUSE_FLOOR`.

## 2. Acceptance criteria

Done-criterion 2 (from the leaf brief): the floor gate's run policy, fed report
sequences, yields: a page passing on the first run runs once; a page below the
floor on run one and at the floor on run two passes after two runs; three
below-floor runs with benchmark index above 1000 give `LIGHTHOUSE_FLOOR` with all
three runs printed; a below-floor run with benchmark index 1000 or below gives
`LIGHTHOUSE_ENVIRONMENT` at that run, not `LIGHTHOUSE_FLOOR`; every run line
carries score, benchmark index and load average; a missing score keeps its
current `LIGHTHOUSE_SCORE_MISSING` verdict.

The committed tests in `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`
prove the criterion. You write and edit no test; a test that stays red once your
code is correct is a mismatch, not your fix.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — the file you edit.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — the committed proof; read the three `run policy:` tests, the helpers `belowReport`/`passReport`/`missingScoreReport`, and the updated `routeLine` regexes.
- `.claude/skills/dev-build-astro/test/lighthouse-floor/capture-fixture.mjs` — you add one provenance comment line here.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` and
`.claude/skills/dev-build-astro/test/lighthouse-floor/capture-fixture.mjs`
(comment only). No prerequisite units. Shared test resource: none.

Changes to `verify-lighthouse-floor.js`:

- New constants `MAX_PAGE_RUNS = 3` and `ENVIRONMENT_BENCHMARK_MAX = 1000`,
  both added to `module.exports`.
- `evaluatePage(route, report)` keeps its signature and return shape but its
  `routeLine` gains three trailing fields for every report:
  ` score=<rounded|missing> benchmarkIndex=<number|missing> load1=<number>`.
  `score` is `Math.round(rawScore * 100)` or `missing`; `benchmarkIndex` reads
  `report.environment.benchmarkIndex` (non-number → `missing`); `load1` is
  `os.loadavg()[0]` read at call time (`os` is already imported).
- New export `decidePageRun(route, reports)` placed after `evaluatePage`, fed
  the parsed reports accumulated for one page, returning in order:
  - `{ kind: 'scoreMissing', line }` when the newest report's `evaluatePage`
    yields `scoreMissing` — checked first, ends the page on any run.
  - `{ kind: 'pass' }` when the newest run reached the floor.
  - `{ kind: 'environment', line: 'LIGHTHOUSE_ENVIRONMENT:' + route }` when the
    newest run is below floor with numeric `benchmarkIndex <= 1000` — checked
    before the run-count rule.
  - `{ kind: 'rerun' }` when `reports.length < 3`.
  - `{ kind: 'floor', floorLine, blockingLines }` at three reports, carrying the
    highest-scoring below-floor run's `floorLine` and `blockingLines` (compute
    via `evaluatePage` per report).
- `main()` page loop: after the launch and report-exists checks (unchanged),
  `reports.push(report)`, print `evaluatePage(...).routeLine`, then
  `decidePageRun`. `rerun` → launch again; `pass` → break; `scoreMissing` →
  `fail(decision.line)` return 1 (unchanged behavior); `environment` →
  `console.log` the line and return 1 without launching remaining pages;
  `floor` → `belowFloor += 1`, print `floorLine` and `blockingLines`, break and
  continue to the next page. `belowFloor > 0` still exits 1; the ok line is
  unchanged. Keep the per-page `reportPath` (`index + '.json'`).
- `capture-fixture.mjs`: add a provenance line to the header comment noting that
  fixtures recaptured after this change are served through the compressing
  `serveStatic`, so transfer fields differ from pre-compression captures.

## 5. Do-not, reasons and exceptions

- Do not edit `lighthouse-floor.test.ts` or the fixture JSON files: committed proof and inputs owned by A; a red or wrong expectation is a mismatch return.
- Do not change `selectPages`, `routeFor`, `runLighthouse`, the fail codes, or page selection: out of scope.
- Do not keep running remaining pages after `environment`: the verdict aborts the gate (the remedy reruns it anyway and the host is suspect for the whole session).
- Do not emit `LIGHTHOUSE_ENVIRONMENT` when the page reached the floor or the score is missing: the verdict requires a below-floor run.
- Do not re-record fixtures or launch Lighthouse yourself beyond the two tests the command in section 7 names; the suite's launch budget is asserted.
- Do not run `akrogon verify` or other test files.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: 2 files, under 8 turns.

1. Edit `verify-lighthouse-floor.js` per section 4; `node --check` it.
2. Add the `capture-fixture.mjs` comment line.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree if `node_modules` is absent.
4. Run the section-7 commands through `akrogon run-check`; the policy/verdict run must be 6/6 pass. The two real-launch tests are excluded from your run (A runs them in the final proof).
5. Commit on the detached HEAD; no `Test-Change` trailer.

## 7. Commands

```
akrogon run-check --name u2-policy -- bun test --isolate -t "policy|verdict|fixture|selection|registry" ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts
```

(The `-t` filter excludes the two real-launch tests; run exactly this.)

## 8. Done-when, evidence and report

All six filtered tests pass; `decidePageRun`, `MAX_PAGE_RUNS`,
`ENVIRONMENT_BENCHMARK_MAX` are exported; the comment is added; the diff touches
only the two files. Report the commit ID and cite the `check u2-policy:` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
