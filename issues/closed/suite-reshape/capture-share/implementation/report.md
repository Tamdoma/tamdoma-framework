# Implementation report: capture-share

Mode: serial-solo (one unit, one wave). Base `78dfe8cc10d90ca0390e9c95b615b48724d798af`, head `23fc28a6ab9d6e89556de0b1e8e78313fc856320`. Branch `capture-share` was already on `origin/main` tip; fetch showed no refresh needed.

## Changed files

- `.claude/skills/test-verify/test/storefront-evidence.test.ts` — one shared
  `mkdtempSync` root with `afterAll` removal; `defaultRun`/`noCardRun` memo
  bindings behind `sharedDefault()`/`sharedNoCard()` (lazy, first-use
  capture); the six default-arg cases and the scroll-0 case read the shared
  outputs; the stub case keeps its private `withRoot` run. Every expectation
  unchanged (git diff -w shows only the sharing mechanics plus de-indent).

Commit `23fc28a6a` carries `Test-Change:` for the test file; no existing
expectation changed.

## Commands and results

All kept output via `akrogon run-check`; logs under `implementation/`.

- `suite-before` (baseline, base tree): `check suite-before: 0
  implementation/check-suite-before-1792423119748-98127.log` — 8 real
  (`stub=0`) + 1 stub (`stub=1`) `run-site-capture.ts` starts, 8 pass / 131
  expect() calls, wall 392 s.
- `suite-after` (head `23fc28a6a`): `check suite-after: 0
  implementation/check-suite-after-1792423306519-633330.log` — **2 real + 1
  stub** starts, 8 pass / 131 expect() calls, wall **93 s**.
- `manifest-widths` (head): `check manifest-widths: 0
  implementation/check-manifest-widths-1792423406214-674044.log` — manifest
  of a real capture shows `width: 1440` and `width: 360`.
- `break-default` (temporary `dist_root: dist-missing`, never committed):
  `check break-default: 1
  implementation/check-break-default-1792423416349-688568.log` — 8 fail, each
  red case printing `DIST_ROOT_NOT_FOUND: .../dist-missing` from the
  capture's stderr; the stub fails identically because it shares the same
  deliberately broken `dist_root` input. Reverted.
- `break-no-card` (temporary `dist_root` broken only when `extraArgs`
  non-empty, never committed): `check break-no-card: 1
  implementation/check-break-no-card-1792423480617-689491.log` — exactly one
  red, `scroll-0 evidence is identical` at its `expect(runB.status,
  runB.stderr)` line with `DIST_ROOT_NOT_FOUND` stderr; the other seven pass.
  Reverted.
- `akrogon verify` (head `23fc28a6a`): `verify cheap: 0
  implementation/check-cheap-1792423520282-705898.log`, `verify leaf
  23fc28a6a...: green`. Wall ~4 min for the cheap lane output observed.

## Done-criteria

1. Two real starts, three total — met: `suite-before` 8/1 vs `suite-after`
   2/1 (real/total above).
2. Every judgment holds — met: 8/8 pass, 131 expect() calls identical before
   and after; both widths 360 and 1440 confirmed via `manifest-widths`.
3. Scroll-0 compares shared default vs shared `--no-card-measure` — met: the
   case passes on `runA = sharedDefault()` / `runB = sharedNoCard()`, two
   independently executed captures in distinct roots.
4. No case writes a shared output; shared root removed on success and
   failure — met: readers only call `measured`/`manifest` (read-only);
   `find ${TMPDIR}/storefront-*` empty after `suite-after` (success) and
   after `break-default`/`break-no-card` (failure), `afterAll` removal
   confirmed.
5. Broken shared default reds every reader with stderr — met: 8/8 red with
   `DIST_ROOT_NOT_FOUND` shown per case; broken no-card reds only scroll-0.
   Both recorded above and reverted.
6. Wall time recorded — 392 s before, 93 s after (this host); no cap set.

## Limitations

- The `break-default` demo reds the stub case too, because `runCapture`
  validates `dist_root` before stub-mode short-circuits. Criterion intent
  (every shared-default reader red with stderr) is met.
- Wall 93 s ≈ two captures; the suite is now bounded by single-capture time,
  not case count.
