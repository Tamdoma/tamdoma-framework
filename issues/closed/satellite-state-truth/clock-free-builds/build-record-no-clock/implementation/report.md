# Implementation report: build-record-no-clock

Serial-solo (plan: one wave, one unit). Base `09f2d80419` (origin/main at implement); committed head `870fb05087`. Refresh at implement start: no-op, branch already on current `origin/main`; post-commit refresh: no-op.

## Changed files (product commit `870fb05087`)

- `.claude/skills/_shared/libraries/build-record.ts` — dropped `built_at` from `BuildRecord` and from the named-key copy in `parseBuildRecord`. Records on disk carrying it still parse (D2; `writeRecord`-written legacy shape proves it). `writeBuildRecord` unchanged.
- `.claude/skills/_shared/libraries/build-record.schema.json` — dropped `built_at` from `required` and `properties`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — dropped `built_at` from the record literal; removed the then-unused `now` plumbing (`renderSiteRecorded` input field + `now: options.frozen_time_iso` call argument, D7). `frozen_time_iso` still stamps ledger entries and `recordPrepassFailure`.
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — dropped `built_at: now`; `now` still feeds `deployed_at` and the synthetic ledger update.
- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` — dropped `built_at: now`; `now` still feeds `deployed_at` and the phase log.

Test commit `b26f6884c` (34 files, plan-time): `built_at` literal drops across all satellite `BuildRecord` test literals + `--second-frozen` machinery and the two criterion tests. `.build-published.json`/`.build-origin.json` `built_at` untouched per the locked exclusion; verified by grep (remaining hits are website build-identity surfaces only).

## Proofs

### Criterion 1 — identical rebuild keeps records byte-identical and reviews fresh

- Command: `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "a rebuild at a later clock"`
- Red at planning: `check c1-clock-rerender: 1 …/check-c1-clock-rerender-1795473651738-175135.log` (removal-path red); deliberate break: `check c1-clock-rerender-break: 1 …/check-c1-clock-rerender-break-1795473691471-212388.log` — only record byte that moved was `built_at` (12:00 → 13:00); freshness `stale` ×4. Break reverted before commits.
- Green: `check c1-clock-rerender-green: 0 …/check-c1-clock-rerender-green-1795473883204-912013.log` on head `870fb05087` — 1 pass, 4 expects (byte-identical records + `fresh` ×4). Wall time ~4s for the test body after seed reuse; minutes on a cold seed (beforeAll `--prepare-seed`).

### Criterion 2 — a record still carrying `built_at` parses

- Command: `bun test --timeout=30000 ./.claude/skills/_shared/libraries/build-record.test.ts`
- Red at planning: `check c2-legacy-parse: 1 …/check-c2-legacy-parse-1795473641503-135831.log` — `(fail) parseBuildRecord accepts a record that still carries built_at` (+6 sibling fails on the same removal path).
- Green: `check c2-legacy-parse-green: 0 …/check-c2-legacy-parse-green-1795473876562-907842.log` on head `870fb05087` — 17 pass, 0 fail. Wall time <1s.

### Criterion 3 — no committed build record, review record or recording changes (B observes)

- `git diff --name-only origin/main...HEAD` contains zero paths matching `07-build/build-record.json`, `08-review/site-review.json`, or `recording/`; the leaf's two commits touch 34 test files and 5 product files only.

## Checks

- `akrogon verify` on head `870fb05087`: **green** (`verify leaf 870fb05087bc1725f721d3642551f8ea4c2889fd: green`) — includes `bun install --frozen-lockfile`, `akrogon guard own-modules`, `framework:verify:cheap` (typechecks, lint, scans, `test:satellite-fixture-network`, etc.).
- `bun run skills:typecheck`: exit 0. `bun run hooks:typecheck`: exit 0.
- No merge_checks run (land run owns them). No paid sessions used. No env names declared; none missing.

## Known limitations / unverified

- None. All three done-criteria proven above.
- Docs: none affected (plan §docs; `.build-published` doc mentions are the excluded website surface, `RERECORD.md` is a historical note).
