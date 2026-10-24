# Implementation report: undersized-photo-hold

Serial-solo run (one unit in plan W1). Base `89cec7291`, head `3205c36a8`.

## Changed files and reasons

- `.claude/hooks/validation/validate-photo-intake.ts` (commit `cd43d34f7`):
  - `PHOTO_MIN_LONGEST_SIDE_PX = 1920` exported (plan D1).
  - `MapEntry`/`isMapEntry` now require numeric `width`, `height` and `kind` in `'photo'|'logo'`; a map entry lacking them is the existing failed-result refusal naming the optimizer rerun (D2, criterion 4).
  - `sizeLeftoversFor(map, root)` builds one `LeftoverInput` per photo-kind entry whose longest side is under the floor: location = `source_path`, `obligation 'photo-intake-size'`, effect names photo + `WxH` + asks for the full-size original, `uncertainty ''` keeps the fix recommendation, `evidence_revision` = live source-bytes sha256 so replaced bytes open a new problem and unchanged bytes keep the recorded answer (D3, criteria 1–3).
  - Size leftovers append to the excluded leftovers after every stale/membership check passes, flowing through the unchanged `buildTriageProblems`/`applyTriageProblems`/`residueDisposition` loop (D4).
- `.claude/hooks/tests/validate-photo-intake.test.ts`:
  - `e70724108` test-first commit: DC1–DC4 tests plus `largePng` reseed of C4-approves and both C5 tests (D5).
  - `a4262cb17` assertion correction (wrong expectation): DC2 asserted the superseded problem id leaves `readTriageProblems`; `applyTriageProblems` upserts and never deletes, so the test now asserts the rerun opens a new problem id (observed red output: received list still contained `0aa970e26ebf957c`).
  - `3205c36a8` F4 reseed missed at plan time: its `a.png` was 20×20 so the rerun-held approve expected `resolved` but got `invalid-gate`; seeded `largePng` (D5 applied to the missed case).

## Commands run (kept through akrogon run-check / verify)

- `check dc1-blueprints: 1` `check-dc1-blueprints-1792844246405-97903.log` — planned red: `resolved`, no hold existed
- `check dc2-fix-replace: 1` `check-dc2-fix-replace-1792844249916-98526.log` — planned red
- `check dc3-floor: 1` `check-dc3-floor-1792844252879-99130.log` — planned red
- `check dc4-mapshape: 1` `check-dc4-mapshape-1792844258339-100758.log` — planned red
- `check existing-suite: 1` `check-existing-suite-1792844261631-101352.log` — pre-implementation: 10 pass, 5 fail = exactly DC1–DC4
- `check criterion-proofs: 1` `check-criterion-proofs-1792844339519-128489.log` — mid-implementation: DC1, DC2(unchanged), DC3, DC4 green; DC2-replace red on the upsert assertion above
- `check criterion-proofs: 0` `check-criterion-proofs-1792844358323-148976.log` — all 5 DC tests green
- `check photo-gate-suite: 1` `check-photo-gate-suite-1792844377723-166324.log` — whole file red once on F4 (missed reseed), then
- `check photo-gate-suite: 0` `check-photo-gate-suite-1792844410499-212836.log` — 15 pass, 0 fail on head `a4262cb17`+F4 commit content
- `bun run hooks:typecheck` — clean (tsc exit 0, no output)
- `akrogon verify` → `verify cheap: 0` `check-cheap-1792844464369-230088.log`, `verify leaf 3205c36a8...: green`

## Criterion proofs

- C1 (four blueprints hold under 1920, message names photo/dims/original, proceed releases, entry kept): `bun test -t 'DC1'` on `a4262cb17` — green.
- C2 (fix keeps hold; replaced asks again; unchanged keeps answer): `bun test -t 'DC2'` on `a4262cb17` — green.
- C3 (no hold at ≥1920 portrait/landscape/at-floor; logos exempt): `bun test -t 'DC3'` on `a4262cb17` — green.
- C4 (map missing width/height/kind refuses as failed result with rerun message): `bun test -t 'DC4'` on `a4262cb17` — green.
- Suite plus configured `checks.cheap`: `akrogon verify` green receipt on `3205c36a8`.

## Known limitations

- Design Q3 limit stands: the reported consumer's intake usage is unverified; the gate guards projects that run the info-gathering checkpoint.
- A replaced source is first refused as a stale source-hash mismatch until the optimizer reruns; DC2 records that refusal as the correct intermediate state.

## Human-only blockers

None.
