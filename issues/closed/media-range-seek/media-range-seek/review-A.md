# Review A: media-range-seek

Base `a8c067be5`, reviewed head `48a9f940b`. Diff: `kit/media-range.mjs` (pull loop), `scripts/deploy-core.ts` (checkMediaRange), `kit/quickref.md` (one line), plus the three test-file commits.

## Evidence

- `check-media-range-1792448012105-1870808.log`: 22 pass / 0 fail on head — covers criteria 1 (late bounded/open/suffix on 3MiB asset, all three boots), 2 (socket-backed late window with chunk-48 hold, cancelled + sent<64), 3 (18 pre-existing cases).
- `check-media-checker-1792448014339-1871548.log`: 8 pass / 0 fail — covers criteria 4 (4 rows/2 files, exact range+content_range) and 5 (bad-suffix halt, full-vs-commit divergence outside both windows).
- `check-deploy-core-media-1792448015163-1871671.log`: 20 pass / 0 fail — stub consumers and schema validation.
- `check-cheap-1792448045261-1872199.log`: `verify cheap: 0`; `verify leaf 48a9f940b: green`.
- Red-first logs: `check-media-range-1792447261445-1327094.log`, `check-media-checker-1792447256058-1318301.log` (plus re-red on base `5ee9b5236`).

## Findings

- `windowStream.pull` loops until enqueue-or-close per plan D1; every path either enqueues a non-empty overlap slice or terminates — matches the lock (no buffering) and the charting measurement fix.
- `checkMediaRange` per plan D2: full GET byte-compared to `git show` before ranges; `bytes=S-E` then `bytes=-min(1024,N)` rows; contracts and schema literal; no `bytes=1-` remains; zero-byte file falls through the malformed-range halt as designed.
- Test corrections in `6c2e89b54` match the worker mismatches with real output; the chunk-48 hold makes criterion 2's cancellation deterministic rather than buffer-timing.
- Docs: `quickref.md:10` updated; no other doc names `bytes=1-` (verified by grep over the skill). No AREA.md in the diff.

No Fixes, no Nits.

## Verdict

`ready`
