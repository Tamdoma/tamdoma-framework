# Review A: recorded-pin-tests

Base `34b0efd19`. Reviewed head `8ad9b4a6dcf7b389d254225b6e0c014e0c19342d`. Diff: 9 files, +54 −258.

Verdict: **fix**

## Fixes

### F1. `backlink-audit-spine.test.ts:195-213` still checks a recording against the live `SKILL.md` pin

- Defect: the test `the recorded session dispatched the audit skill once under its pinned tier` reads `extractFrontmatter(.claude/skills/test-audit-backlink-portfolio/SKILL.md)` and passes that live pin to `checkChildTier` for the committed recording. The recording's `meta.json` already records `expected_child`, and the test checks it at :186-187.
- Missed because: the plan's open-question sweep (D4) grepped only the names `skillPin` and `declaredPin`. This site reads the pin inline.
- Realistic source: a real pin change to `test-audit-backlink-portfolio` in its `SKILL.md`, the same kind of oracle-backed edit review-pin-test makes for `write-review-copy`.
- Consequence today: that pin change turns the test red although the recording is still valid at the pin it was made at. That is the failure class this leaf removes.
- Evidence:
  - With `effort: medium -> high` in that `SKILL.md`: `check a-review-backlink-live-break: 1 .../implementation/check-a-review-backlink-live-break-1795100542133-2345828.log`, 1 fail, `backlink-audit-spine recording provenance > the recorded session dispatched the audit skill once under its pinned tier`.
  - After revert: `check a-review-backlink-green: 0 .../implementation/check-a-review-backlink-green-1795100547216-2349428.log`, 50 pass.
- Criterion hit: brief criterion 2, "Each recorded session is checked against the pin in its own `meta.json`: with one recorded skill's live pin changed in the worktree, the checks on its recordings still pass". Also the design's "Open for the plan" line, which says to handle any other recording-vs-live-pin test the same way.
- Repair: check the tier against the recording's `meta.json` `expected_child` and drop the live `SKILL.md` read and its now-unused import. Then rerun the live break (green) and a `meta.json` `expected_child` break (red).
- Sweep for other instances: every `*.ts` under `.claude` calling `checkChildTier`/`tierOf` was listed. The only remaining `SKILL.md` readers are:
  - capture, record and `run-*-proof` scripts, which make new runs at the live pin (design: Kept)
  - `check-shape-inline-trace.ts`, the checker for live inline traces
  - the two fixture-skill tests D5 excludes

  No other replayed-recording test reads a live pin.

## Nits

- N1. `composition-spine.test.ts:1880` uses `meta.sessions.find(...)!.expected_child`. A recording missing a label fails with a `TypeError` instead of naming the label. Deferred because every committed label exists today. It would become a Fix if a re-capture renamed a label and the failure message misled the repair.
- N2. `e4b70ed41` carries a `Test-Change:` trailer for `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, which may not match the test-file path rule. It does no harm. Deferred because `akrogon phase` accepted the move.
- N3. The D4 constants (`STAGE2_PIN` and the others) are hand-written pins for recordings whose `meta.json` holds only the parent pin. Locked by D4 and the declared-surfaces pattern. Nothing compares them with a live pin. Recording the child pin in those `meta.json` files would need re-capture, which is out of scope.

## Checked and holding

- C1: `contracts:verify` names `write-review-copy/SKILL.md: effort-mismatch` on the head with that pin changed, and passes when reverted (`check c1-break: 1`, `check c1-revert: 0` in report.md). `collectEffortOracleFindings` checks effort only for `context: fork` skills. `write-review-copy` is forked, so the break is valid.
- C2 for the brief files and the D4 files: live and meta breaks are recorded in report.md. The U3 live-break correction is sound: changing only effort on a batch worker leaves it with no slot group, which `batch-lane` and `contracts:verify` both refuse, so that state is not a valid pin change.
- C3: apart from F1, no test compares a live pin with a hand-copied pin or list.
- D1 deletion batch: `contracts:verify` with `contracts-verify.test.ts` covers model and effort mismatch, slot and worker groups and the template pin. One removed case has no direct replacement: `scan ignores nested SKILL.md files`. `collectEffortOracleFindings` reads only `<skillsDir>/<entry>/SKILL.md`, so nested library `SKILL.md` files are never scanned, by construction.
- D2: `test:satellite-network-blueprint` is green with no `v2-skill-pins` line.
- Tests: `check final-tests: 0`, 444 pass. The baseline 448 minus the 4 deleted duplicates is 444. `akrogon verify` is green on the head.
- Docs: no documented behavior changed. A grep of `.claude/guides`, `AREA.md` files, `.claude/README.md` and `docs/` for pin-test claims finds nothing. No `AREA.md` is in the diff.
- No grant, paid launch or count lines.
