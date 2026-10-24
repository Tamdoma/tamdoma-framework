# Review A: capture-share

Base: `78dfe8cc10d90ca0390e9c95b615b48724d798af`
Reviewed head: `23fc28a6ab9d6e89556de0b1e8e78313fc856320`
Diff: one file, `.claude/skills/test-verify/test/storefront-evidence.test.ts`
(+178/−179, de-indent included).

## Findings

None at Fix level.

- F1 (verdict-neutral observation, not a defect): the eager module-scope
  `mkdtempSync` means a hypothetical "run only the stub case" invocation
  still creates a shared root and pays its `afterAll` removal — cost: one
  empty mkdir/rm pair. Consequence today: none; no criterion hits this.
- F2 (observation): `??=` memoization is per-file-process; Bun runs this
  file's cases serially in one process, so the lazy production runs once per
  run, as designed. The two capture roots (`default`, `no-card`) cannot alias
  because `runCapture` derives `handoff.json`/`out` under each root.

## Evidence checked

- `implementation/check-suite-after-1792423306519-633330.log` (head
  `23fc28a6a`): 8/8 pass, 131 expect() calls — identical to baseline
  `check-suite-before-1792423119748-98127.log` (8/8, 131). Real spawns 8→2,
  stub 1→1. C1, C2a, C3.
- `implementation/check-manifest-widths-1792423406214-674044.log`: real
  manifest carries `width: 360` and `width: 1440`. C2b.
- `implementation/check-break-default-1792423416349-688568.log`: 8/8 red,
  each failure shows `DIST_ROOT_NOT_FOUND` from the capture's stderr — every
  shared-default reader fails loudly. C5a (stub also reds, noted in report;
  it consumes the same broken `dist_root` input, not a defect).
- `implementation/check-break-no-card-1792423480617-689491.log`: exactly
  scroll-0 red at `expect(runB.status, runB.stderr)` with stderr; seven
  others green. C5b. Both breaks reverted (`git diff` clean at review time).
- C4: plan-required `find ${TMPDIR}/storefront-*` empty after both success
  and failure runs; readers only call `measured`/`manifest` (read-only).
- `verify leaf 23fc28a6a...: green` via
  `implementation/check-cheap-1792423520282-705898.log`.
- `Test-Change:` trailer present on `23fc28a6a` for the one changed test
  path (matched by `src/test-files.ts` path rule).
- No AREA.md in the diff; no doc names this suite's capture counts — the
  plan's "no doc affected" line holds.

## Verdict

`ready`.
