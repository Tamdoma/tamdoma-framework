# Plan: pre-page-evidence

Seed #647. `verify-astro-architecture.js` exits `DIST_ROOT_MISSING` when run the way
`pre-page-gate.md` documents it (no `--dist-root`, no `--strict`), so the pre-page gate
can never reach its source checks. Make the dist requirement conditional on `--strict`.

## Decisions

- D1. `--dist-root` stays required only under `--strict`. In non-strict mode with no
  `--dist-root` flag at all, `main()` skips the `assertDistRoot` call, prints a skip
  line for the dist assertion, and prints each of Check 21 and Check 29 as
  `[SKIP] <message>` inside their own `--- Check N ---` output blocks. A new `skips`
  counter is printed in the pass summary line.
- D2. `dist-dir.js` is not edited (answers the design's open question). `parseDistRoot`
  and `assertDistRoot` keep their exact contract and are shared by ~20 other verifier
  scripts; every new branch lives in the caller. The skip branch is taken only when
  `args.indexOf('--dist-root') === -1` and `--strict` is absent, so a bare
  `--dist-root` with no value still hard-fails `DIST_ROOT_MISSING` in every mode.
- D3. Skip evidence uses the existing raster-gate `project` fixture (all-green checks
  1-28) materialized to a temp dir with `dist/` and `.build-published.json` removed;
  a new self-test block drives the real CLI through `spawnSync(process.execPath,
  [__filename, ...])` exactly as the pre-page-gate doc command prescribes
  (`--mockup-path <mockups> --component-library-path <lib>`), asserting three `[SKIP]`
  lines (one inside the Check 21 block, one inside the Check 29 block, one for the
  dist assertion) and a `skipped` count in the summary. Skip lines use the `[SKIP]`
  marker so they are countable and cannot read as `[PASS]`.
- D4. `whole-skill-default.md` Phase 18 command gains `--dist-root <dist-path>`;
  the self-test reads that documented command line from disk, asserts it carries
  `--dist-root`, and replays it (strict + dist-root + mockup-path + component-library)
  against the built raster-gate fixture expecting exit 0.
- D5. `prohibitions.md` line 134 and line 183 are rewritten to direct the reader to
  run the non-strict (no-`--dist-root`) command before page assembly (Phase 10) and
  the strict `--dist-root` command after the build (Phase 15+). `pre-page-gate.md` is
  byte-identical to base; its diff is `git diff --exit-code "$AKROGON_BASE"...HEAD`.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (main(), self-test drivers, summary)
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (kept contract: parseDistRoot, assertDistRoot)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` (checkFontDeliveryEvidence signature)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/raster-image-check.js` (checkRasterImages signature)
- `.claude/skills/dev-build-astro/scripts/fixtures/raster-gate/project/` + `README.md` (reused all-green fixture)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (lines ~860 pre-page, ~1206 post-build)
- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (do-not-edit command source)
- `.claude/skills/dev-build-astro/libraries/prohibitions.md` (lines 134, 183)
- `.claude/skills/dev-build-astro/verification-gates.json` (architecture-compliance gate already passes --strict --dist-root; unchanged)
- `package.json` test:sb-arch-* scripts (runner semantics)

## Interfaces

- `main()` in verify-astro-architecture.js: argv parsing block around
  `parseDistRoot(args)` / `assertDistRoot(projectPath, ...)`.
- Check bodies 21 and 29: become conditional on `distRoot != null`; keep their
  `--- Check N: Title ---` headers so block extraction stays stable.
- Summary block: add skip count line; leave failure/warning lines untouched.
- `runSourceChecksSelfTest`: add one case group; add a CLI variant that launches
  without `--dist-root` (existing `runCli` always injects it).

## Waves (serial-solo: one unit, A implements)

U1 (wave 1, only unit): owns `scripts/verify-astro-architecture.js`,
`subroutines/phases/whole-skill-default.md`, `libraries/prohibitions.md`.
Shared test resource: none (tmp fixtures only). Doc lines: `pre-page-gate.md`
explicitly not edited; `SKILL.md` and `verification-gates.json` unaffected.

## Criterion proofs

Runner: `bun run test:sb-arch-source-checks`
(= `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-source-checks`),
the repo's configured runner for this script's CLI-boundary tests.

### C1 — non-strict, no --dist-root runs source checks, skips dist assertion + 21 + 29 counted

New self-test cases (runSourceChecksSelfTest):
- `pre-page-skip-mode`: materialized no-dist fixture, run as the doc command
  prescribes (`--mockup-path` + `--component-library-path`): exit 0, output has
  `[SKIP]` inside Check 21 block, inside Check 29 block, and one dist-assertion
  skip line; summary line contains `skipped` with count 3.
- `pre-page-source-checks-still-run`: same fixture plus `src/data/pages.json`
  planted: exit 1 and Check 1 block `[FAIL]` — proves skip mode did not gate the
  source checks (a run that skips everything would falsely exit 0).
- `pre-page-bare-flag-fails`: no-dist fixture + bare `--dist-root` (no value),
  non-strict: exit 1, `DIST_ROOT_MISSING` — proves D2's flag-absent-only gate.

Condition tracing vs criteria: the only condition that must hold "between" is
that a skipped dist requirement never suppresses strict mode (C2 covers) and
never swallows a present-but-malformed flag (bare-flag case covers). Skips count
in the summary, not in failures or warnings — the summary line is asserted
directly (a counter added to `failures` would flip the exit code; the skip-mode
case expecting exit 0 catches that).

### C2 — --strict without --dist-root exits non-zero with DIST_ROOT_MISSING

New self-test case `strict-still-requires-dist-root`: no-dist fixture + `--strict`
only: exit 1, stderr contains `DIST_ROOT_MISSING`. (Already true at head — this is
a regression guard; shown red only by deliberate break, see below.)

### C3 — legacy --dist-dir rejected with its named error, strict and non-strict

New self-test cases `legacy-dist-dir-normal` / `legacy-dist-dir-strict`: exit 1,
`DIST_ROOT_LEGACY_FLAG`. (Already true at head; same deliberate-break proof.)

### C4 — post-build doc command gains --dist-root and reaches checks on built fixture; prohibitions.md directs non-strict pre-assembly, strict+dist-root post-build

New self-test cases:
- `doc-postbuild-command-carries-dist-root`: read whole-skill-default.md, extract
  the `--strict` command line, assert it contains `--dist-root`; then replay the
  documented flag set (`--strict --dist-root <fixture>/dist --mockup-path <mockups>
  --component-library-path <lib>`) on the built fixture: exit 0.
- `doc-prohibitions-directs-modes`: read prohibitions.md, assert it names the
  non-strict command for before-page-assembly and `--dist-root` for after-build
  (asserts presence of `dist-root` token and non-strict/phasing words in the two
  edited regions — property assertion, not verbatim-line pin, per signpost 4a).

### C5 — pre-page-gate.md byte-identical to head

`git diff --exit-code "$AKROGON_BASE"...HEAD -- .claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md`
— already green; the leaf never touches the file (paid `pre-page` recording pins it).

## New proof machinery

None. All proofs run through the existing `--self-test-source-checks` runner plus
the `git diff` invocation above.

## Deliberate-break records (conditions check)

Red results observed at plan time (`akrogon run-check` labels in
`implementation/check-*.log`):

- C1/D1 skip gating: natural red — `pre-page-skip-mode` and
  `pre-page-source-checks-still-run` fail with exit 1, zero `[SKIP]` lines
  (current code exits `DIST_ROOT_MISSING` before any check). Log:
  `check-plan-red-confirm-1794988362017-832859.log`.
- C2 strict + bare-flag: deliberate break `const distRoot = null` (dist never
  required) turned `strict-still-requires-dist-root` and
  `pre-page-bare-flag-fails` red (no `DIST_ROOT_MISSING` emitted). Log:
  `check-plan-break-strict-1794988311832-828491.log`. Reverted.
- C3 legacy flag: deliberate break removing the `--dist-dir` early return in
  dist-dir.js turned `legacy-dist-dir-normal` and `legacy-dist-dir-strict` red
  (exit 1 on `DIST_ROOT_MISSING` instead of `DIST_ROOT_LEGACY_FLAG`). Log:
  `check-plan-break-legacy-1794988349618-831670.log`. Reverted.
- C4 doc edit: natural red — `doc-postbuild-command-carries-dist-root` fails
  (`doc has --dist-root: false`, replay exit 0) and
  `doc-prohibitions-directs-modes` fails (no `dist-root` in the enforcement
  region). Same log as C1.

Tests committed before product code: `cfbe3e3e73` (carries `Test-Change`
trailer for the existing-file case addition).

## Implementation notes

- 2026-11-18 (check.fix): review-B F2 removed the `doc-prohibitions-directs-modes`
  case — a prose matcher deciding whether model-written doc text conveys the
  required direction is a model-choice proxy with no named source. Criterion 4's
  prohibitions.md reading is recorded here instead: the two edited lines name the
  non-strict command for before Phase 10 (page assembly) and the strict
  `--dist-root` command for after Phase 15, read and verified by the reviewing
  seats on the diff itself; the literal post-build command keeps its executable
  check (`doc-postbuild-command-carries-dist-root`).
- 2026-11-18 (check.fix): review-B F3 corrected `pre-page-skip-mode` — the numeric
  summary count is now asserted (`=== 3` on `N check(s) skipped`) instead of a
  first-`skipped`-word match; deliberate wrong count shown red
  (`check-fix-break-count-1794989015531-1186652.log`).

## Credential / blocker check

`akrogon status pre-page-evidence`: `env_names: []`, no `Missing:` lines. No grants
needed — no paid or live operations.

## Notes for review

- Design wins over brief: brief criterion 4 names `whole-skill-default.md` and
  `prohibitions.md` (D); followed as written. Criterion 5 marks `pre-page-gate.md`
  frozen (C); the leaf adds no change there even though a `--dist-root`-less form
  remains the documented pre-page command — that is the intended new behavior.
- `verification-gates.json` architecture-compliance gate already passes
  `--strict --dist-root`; post-build gate behavior is unchanged by construction.
- Merge-order only: `bfcache-window-events` edits other lines of prohibitions.md;
  `layer-import-check` edits `lib/architecture/css-checks.js` and owns Check 19.
