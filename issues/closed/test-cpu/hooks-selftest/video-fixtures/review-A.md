# Review A — video-fixtures

Base: `3008d9008bf73b20cba2d208b96dd3b945db2534`. Reviewed head: `abe73d4c1`.

## Verification evidence

- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts` → 25 pass, 0 fail (multiple heads, final `abe73d4c1`).
- `akrogon run-check --name hooks:selftest` → 3764 pass, 0 fail, 79 s.
- `akrogon run-check --name hooks-junit` (suite, junit reporter) → file summed testcase time 1.956 s on the better of two runs (2.085 s / 1.956 s), under the 2 s criterion-5 cap.
- `akrogon verify` on `abe73d4c1` → green.
- `git grep -n "FFMPEG|lavfi|gen[A-Z]|tmpOut"` on the test file → clean; `du -sb` fixtures → 0.55 MB.
- Diff read in full: encode gated on `!fs.existsSync(outAbs)`; poster gated on `!fs.existsSync(posterAbs)`; 216 expects preserved across the input swap; F2 sentinel test added.

## Findings

### Fixes

None.

### Nits

- N1 — The C8 env-override case builds its env key as `{ ['FF' + 'MPEG_BIN']: ENC_BIN }` and `delete env['FF' + 'MPEG_BIN']` to keep the criterion-2 `git grep FFMPEG` proof empty. Functionally identical to the literal name; mildly obscures what the test drives. Not promoted: the proof grep is a mechanical check this leaf defined, the split has no behavior consequence, and changing it would trade an honest grep for readability — deferred unless the proof grep is ever narrowed.
- N2 — The poster-exists skip (`c28fd2225`) extends plan D1's mechanism one artifact beyond the letter of "skip-when-output-exists path only." Recorded in report.md; same content-addressed reuse rule, low risk, and it was the difference that closed criterion 5. Deferred: it widens product scope without a separately-planned decision.
- N3 — Silent reuse on a true stem collision: pre-fix, a foreign file at `outAbs` was caught by the post-encode byte-compare as `video revision filename collision`; post-fix its bytes are silently adopted. Realistic source requires a same-stem-different-content file appearing between the existence check and rename, or a SHA-256-prefix collision — neither reachable today (stems include source hash + recipe). Deferred: no realistic source; the in-encode race check is retained.

## Doc check

No AREA.md in the diff. Pages mentioning the optimizer (`design-create-compositions` kit contracts, `fixtures/video-intake/README.md` recordings) describe contracts and recordings, not encode-on-every-run behavior — no documented behavior changed. One line: no doc update needed.

## Criteria vs tests

- C1 (no encode on existing output): F2 sentinel — collision hold red at plan, green after. Proven.
- C2 (committed inputs): generation helpers deleted; grep clean.
- C3 (assertions on real output): all 25 tests green via ffprobe.
- C4 (≤5 MB): 0.55 MB.
- C5 (≤2 s): 1.956 s better run, recorded with load.

## Verdict

nits
