# Report: variant-parity-fold

Base `448d255fe` (origin/main after refresh), head `c4836aaa8`. Prior refresh: `22bd7438b` → `448d255fe`, head `ed5429e` → `343d750` (replayed test commit).

## Changed files

- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` — `launchStats` exported (import-safety read); `selfTest` passes a rejecting `launch` dep beside the injected browser (planted-own-launch coverage, D1); `selfTest` gains two cases: import launches no browser, and a real CLI run on `fail-layout-box` asserting exit 1 + variant path + differing values (criteria 1-2); `runParity` prints `variant: <path>` on a failing parity (criterion 2). The three `waitForTimeout(200)` settle sites are unchanged (criterion 4 branch not triggered, see diagnosis).
- `.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts` — deleted; `test:audit-design-impeccable` discovers by directory glob, no package.json change. Claims covered by the self-test launch budget and the rejecting launch dep; shown red on a planted own launch below.

## Commands and results

- `check plan-red self-test` exit 1 — `implementation/check-plan-red%20self-test-1792865541961-1039851.log`: `[FAIL] import launches no browser (exit 9)`, `[FAIL] parity failure output: exit 1 namesVariant=false namesValues=true` (planned red, commit `343d750`).
- `check before audit` exit 0 — `implementation/check-before%20audit-1792865950081-1845694.log`: `test:audit-design-impeccable` 33.53 s wall, loadavg `62.59 44.09 36.32`, rev `343d7500`.
- `check before variant-parity` exit 1 — `implementation/check-before%20variant-parity-1792866012214-1851562.log`: `test:variant-parity` 58.29 s wall, loadavg `28.27 38.94 35.84`, red on the two planned cases only.
- `check green variant-parity` exit 0 — `implementation/check-green%20variant-parity-1792866090927-1872861.log`: all 12 fixtures keep verdicts, both new cases pass.
- `check planted own launch` exit 1 — `implementation/check-planted%20own%20launch-1792866171427-1929976.log`: `await launchParityBrowser()` planted in the injected branch → `[FAIL] launch budget: 14 browser launch attempts, expected 1 shared`. Reverted, never committed.
- `check after audit` exit 0 — `implementation/check-after%20audit-1792866210690-2004569.log`: `test:audit-design-impeccable` 30.35 s wall, 7 tests across 4 files (was 8/5) on `c4836aaa8`.
- `check repro 1`, `check repro 2` exit 0; `check repro 3 loaded` exit 0 (parallel `test:audit-design-impeccable` running) — logs `check-repro*`: no parity flip in 3 reproduction runs.
- `check compare break` / `check compare break 2` — `implementation/check-compare%20break%202-1792866550475-2156250.log`: `BOX_TOLERANCE_PX = 1e9` plant → `[FAIL] parity failure output: exit 0 namesVariant=false namesValues=false` (a silenced fail fixture turns the self-test red). Reverted, never committed.
- `check after variant-parity` exit 0 — `implementation/check-after%20variant-parity-1792866635720-2171448.log`: `test:variant-parity` 75.25 s wall, loadavg `32.21 35.12 36.01`, rev `c4836aaa8`.
- `akrogon verify` → `verify leaf c4836aaa8: green` — `implementation/check-cheap-1792866695580-2263798.log`.

## Criterion proofs

1. `test:variant-parity` green on `c4836aaa8` (self-test launches one shared browser, asserts `attempts===1`, a planted own launch turns it red, a bare import reads `attempts===0`); `variant-parity-shared-browser.test.ts` absent from the audit glob. Walls recorded above: audit 33.53 s → 30.35 s, parity 58.29 s → 75.25 s (+17 s from the new real-CLI visibility case; net rest time still drops — the deleted test's ~8-10 s child-browser work is gone from rest-a). Full-run before = kept log `check-verify-1792859803083-2861540.log` (387 s, 2026-10-24); full-run after = this leaf's merge verify, read by the door.
2. CLI on `fail-layout-box` now prints `variant: <path>` plus `variant=/dist=` differing values; proven by the new self-test case, green above.
3. **Diagnosis — partially proved.** The hidden failure's cause is named by kept log `check-verify-1792858502513-2231533.log`: the standalone test's child maps any nonzero `runParity` code to `exit(11)` and asserts on `stderr` only, while `runParity` prints failure detail to stdout and `parity-report.json` is removed at exit — the flip was unobservable by construction. The underlying check flip is **unproved**: three reproduction runs (one under parallel lane load) produced no flip, so no failing check was observed. Evidence tried: kept-log scan (one recorded flip), three runs on this host. Per criterion 3's escape the settle waits stay.
4. **Not triggered.** Criterion 3's cause does not implicate the incidental settle sleeps; per the brief the waits stay unchanged. The recorded `wait` action still replays `a.args.ms` (line 160; nine fixtures use it, all green). The deliberate compare break still turns the self-test red (log above), so the compare keeps its verdict semantics.

## Known limitations

- The single recorded exit-11 flip's underlying check was never observed; if it recurs, the report now prints (criterion 2) and future logs will name it.
- Walls measured under high ambient load (loadavg ~30-60); the audit improvement is real but modest.
- No `.env` or credential involvement; no grants used; no docs required updating (no doc references the deleted test; `post-build-gate.md` documents the unchanged CLI).
