# Brief 8: verify-variant-parity.ts + package script

## 1. Goal

Implement plan D10 (script half): new `verify-variant-parity.ts` Playwright parity check plus the `test:variant-parity` package script. Fixtures come in brief-9; this brief ships the script with one smoke fixture proving the harness runs.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` implements `--variant <html> --dist <dir> --code <manifest.json> --record <json> --out <dir>` and `--self-test`. Headless Chromium, trace on, no video. Compares layout boxes of every `data-section` at 360 and 1440 wide. Runs each automated scenario (actions then start/end compare within tolerance). Runs twice: native, and with `CSS.supports` forced false for `animation-timeline` and `view-timeline`. Checks visible content under reduced motion and with JS off. Untested scenarios listed as untested, never passed. Non-zero exit on any failure with a JSON report + log in `--out`.
2. `package.json` gains `test:variant-parity` running `--self-test` over `.claude/skills/dev-build-astro/test/variant-parity-fixtures/`.
3. One smoke fixture pair proves the harness runs green end-to-end in real Chromium (brief-9 replaces/extends the fixture set; the smoke pair may remain as the plain-CSS case).
4. Script is directly runnable via bun (`bun <script> --self-test`); no build step.

## 3. Read-first list

- Plan D10 + design Interfaces (CLI shape) in the leaf folder (read plan.md there).
- `.claude/skills/dev-build-astro/test/mpa-navigation/playwright.config.ts` + `e2e/` spec style (copy launch/context options pattern).
- Brief-6's browser-runner helper (reuse launch helper if compatible).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New script (single file; keep under ~400 lines). Scenario action types: scroll|hover|click|focus|touch|wait with args; observe: [{property, start, end}]; tolerance numeric; status automated|reviewer-approved|untested. Reviewer-approved counts as pass with a note; untested reported separately, never passed.
- Layout box compare: boundingBox per `[data-section]` at both widths; tolerance: exact match within 1px (document the choice in --help output or header comment).
- package.json: one script line.
- Smoke fixture dir with variant.html, dist/, manifest.json, record.json.

## 5. Do-not, reasons and exceptions

- Do not build the full 13-fixture set: brief-9 owns fixtures. Exception: none.
- Do not run Firefox/Safari/Edge: Chromium only per plan limitation. Exception: none.
- Do not record video. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: one smoke fixture only (fixtures owned elsewhere); Chromium only (plan limitation); no video (cost); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Write the script (criterion 1, 4).
2. Add package script (criterion 2).
3. Write smoke fixture, run `--self-test` green; break the smoke dist box and show red, then restore (criterion 3).
4. Run section 7.
Advisory size: 3 files, under 16 turns.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Paste red/green self-test output + section 7 output + out-dir artifact paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
