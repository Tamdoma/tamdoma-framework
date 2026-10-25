# Plan: variant-parity-fold

Fold the injected-browser proof into `test:variant-parity`, make parity failures print their report, diagnose the recorded exit-11 flips, and replace the incidental settle sleeps only if the diagnosis implicates them.

## Decisions

- **D1** The fold target is `selfTest` inside `verify-variant-parity.ts`; no new test file. The existing launch-budget check (`launchStats.attempts !== 1`) already proves "injected browser, no own launch"; `selfTest` additionally passes a rejecting `launch` dep beside the injected browser so a regressed preference for `deps.launch` throws and fails. Import safety is proven by the new self-test case that imports the module in a child `bun -e` and asserts `launchStats.attempts === 0`; `launchStats` gets an `export` keyword — no new counter, no getter. "Turns red on a planted own launch" is implementation evidence: a temporary own-launch in the injected branch is run, recorded in `implementation/report.md`, and reverted; the plant is never committed (cut-rules Q2).
- **D2** Failure visibility: `runParity` prints `variant: <path>` on the parity FAIL line and `selfTest` surfaces failing check names; differing values already print via `[FAIL] <mode>:<check> — <detail>`. The new self-test case runs the real CLI on `fail-layout-box` and asserts exit 1 plus `fail-layout-box/variant.html` and `variant=`/`dist=` in output.
- **D3** `variant-parity-shared-browser.test.ts` is deleted in the same commit as the green survivor (atomic; `test:audit-design-impeccable` discovers it by directory glob, so no package.json change). No doc names the file — verified by grep; the checklist states no doc is affected.
- **D4** Diagnosis from the kept log: `check-verify-1792858502513-2231533.log` shows the standalone test's child exiting 11 with `stderr: ""`; the child maps any nonzero `runParity` code to `exit(11)` and the assertion reads only stderr, so every `[FAIL]` detail (printed to stdout) plus `parity-report.json` under the exit-removed tmpdir were unobservable by construction. That is the nameable cause of the *hidden* failure. The underlying check flip is diagnosed by bounded reproduction: after D2 lands, run `test:variant-parity` up to 3 times (at least once alongside parallel rest-lane load, matching the flake's verify-run conditions); the first flip prints the failing check and differing values, which names the mechanism. No flip in 3 runs → `report.md` records "unproved" with the evidence tried and the settle waits stay (brief criterion 3's own escape).
- **D5** Wait replacement is conditional per the brief: only if the diagnosed cause implicates the incidental `waitForTimeout(200)` calls (the three settle points in `sectionBoxes`, the pre-scenario load, and the reduced-motion/js-off contexts). Replacement is one named helper `settlePage(page)` waiting on the page condition the cause names (e.g. `document.fonts` ready plus two `requestAnimationFrame` frames; js-off keeps fonts+load only — script-driven conditions must not block a JS-off page). The recorded `wait` action (`a.type === 'wait'` replaying `a.args.ms`) is never touched. If D4 ends unproved, this unit does nothing beyond recording the branch taken.
- **D6** Callers answered (design's open question): `runParity` is called only by `selfTest` (injected browser), `main` (own launch), and the deleted test. `post-build-gate.md` invokes the CLI, not the function. No caller relies on the 200 ms sleeps; they are incidental internal settle points.
- **D7** `implementation/report.md` records: the exit-11 cause (or unproved + evidence), walls of `test:audit-design-impeccable` and `test:variant-parity` before and after on this host with `git rev-parse HEAD` and `/proc/loadavg`, the planted-launch red run, the deliberate compare-break red run, and cites kept log `check-verify-1792859803083-2861540.log` (387 s) as the full-run before. The after full run is this leaf's merge verify, read by the door — the plan adds no merge-check requirement.

## Read first

- `issues/open/verify-revisit/variant-parity-fold/{brief,design}.md` (leaf)
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` — runParity, selfTest, launchStats
- `.claude/skills/dev-build-astro/test/variant-parity-fixtures/` — `plain-css`, `scroll-reveal`, `fail-layout-box`
- `.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts` — the fold source (deleted)
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `launchTestBrowser`
- `package.json` — `test:variant-parity` (line 174), `test:audit-design-impeccable` (line 30), rest lanes
- Kept logs: `issues/open/satellite-binding-seed/audit-ledger-seed/implementation/check-verify-1792858502513-2231533.log` (exit-11), `…-1792859803083-2861540.log` (clean before run)
- `issues/chart/verify-revisit/forks/{cut-rules,lanes-and-guard}.md`

## Interfaces

- `runParity(opts, deps: { browser?, launch? })` — unchanged signature.
- `launchStats: { attempts: number }` — newly exported for the import-safety read.

## Work units (serial-solo: every wave holds one unit)

| Wave | Unit | Owned paths | Shared test resource | Needs |
|---|---|---|---|---|
| 1 | U1 visibility + import safety + fold | `verify-variant-parity.ts` (export, variant line, rejecting launch dep); delete `variant-parity-shared-browser.test.ts` | chromium via launchTestBrowser, fixture dir | — |
| 2 | U2 exit-11 diagnosis | `implementation/report.md` | kept logs (read), reproduction runs of `test:variant-parity` | U1 |
| 3 | U3 conditional wait replacement + wall record | `verify-variant-parity.ts` (three settle sites), `implementation/report.md` | same as U1 | U2 |

Docs affected: none (grep confirms no doc references the deleted test; `post-build-gate.md` documents the unchanged CLI).

## Done-criterion proofs

| # | Boundary | Before → after | Failure it catches | Proof command | Size | Rerun |
|---|---|---|---|---|---|---|
| 1 | `test:variant-parity` selfTest + file glob | child-browser test in rest-a; no import-safety or planted-launch proof → file deleted, selfTest asserts one launch, import leaves 0, planted own launch turns red | per-fixture browser relaunch; import-time launch; silent exit-11 without detail | `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`; `test ! -f .claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts`; planted-launch run + before/after walls recorded in `implementation/report.md` | ~60 s | merge verify replays `test:variant-parity` in rest-d |
| 2 | real CLI on `fail-layout-box` | exit code only; variant path absent from output → `variant: <path>` line plus differing values | a real parity break invisible to the operator | self-test case inside the same command as #1 | seconds | same |
| 3 | `implementation/report.md` content | exit 11 with `stderr: ""` and a deleted report → named cause or recorded unproved | repeating a flake hunt with no evidence | `grep -n 'exit-11\|unproved' implementation/report.md` after ≤3 reproduction runs | minutes | on review |
| 4 | `runParity` settle sites + selfTest verdicts | three fixed `waitForTimeout(200)` → named condition each (iff cause implicates), recorded `wait` replay intact | sleeps too short for the real settle; broken compare passing silently | `grep -n 'waitForTimeout' .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (only the recorded-`wait` replay line remains, iff replaced); `bun run test:variant-parity` green; deliberate compare break red, recorded | ~60 s | merge verify |

## Planned-test red evidence (committed ed5429e78, before product code)

`check plan-red self-test: 1 …/implementation/check-plan-red%20self-test-1792865541961-1039851.log`:

```text
[FAIL] import launches no browser (exit 9)
[FAIL] parity failure output: exit 1 namesVariant=false namesValues=true
```

Exit 9 = `launchStats` not yet exported; `namesVariant=false` = variant path not printed. All 12 fixtures kept their verdicts.
