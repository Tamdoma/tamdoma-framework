# Plan: video-fixtures

Debate: off (`debate: "no"`). Synthesized directly from brief.md and design.md (slot A).

## Decisions

- D1 — Skip encode on existing output. In `video-intake-optimizer.ts`, before the ffmpeg encode block, reuse `outAbs` when `fs.existsSync(outAbs)`: skip the `runBin(ffmpeg, …)` encode and read the existing bytes. The post-encode byte-compare/rename stays in the encode branch as the collision check for the remaining race (outAbs appearing mid-encode). No new option or flag.
- D2 — Sentinel proof for "no encode". The F2 test (committed, currently red) overwrites the first intake's `outAbs` with different valid MP4 bytes between runs. A re-encode produces encoder bytes ≠ sentinel → filename-collision hold (red). A skipped encode adopts the sentinel → `output_hash`/`judge` input hash equal `sha256(sentinel)` and the file stays byte-identical (green). No timing, no binary interception, no ffmpeg instrumentation.
- D3 — Committed input media. All lavfi/ffmpeg fixture generation is deleted from the test file. Inputs are committed clips under `.claude/hooks/tests/fixtures/video-intake-optimizer/` (already contains `silent-24.mp4`, `h264-aac-25.mp4` from the plan commit). `.vtt`/`.srt`/judgment JSON stay inline text — they are not media.
- D4 — Fixture set (≤ 5 MB total, ~1.5 MB expected):

  | file | covers |
  |---|---|
  | silent-24.mp4 (160x120 h264 silent, committed) | C3 silent, C5 big, B-F3, C7, C9, B-F4 rej, undeclared, C8, B-F5, F7, C9-CLI, F2 |
  | silent-25.mp4 (h264 silent 25fps) | B-F3 replacement source |
  | h264-aac-25.mp4 (committed) | C2 talk, C6 reviewed, B-F1 speech, F2 sentinel |
  | h264-aac-50.mp4 (320x240 50fps h264+aac) | C1 bg/loop |
  | hevc-4k60.mp4 (3840x2160 hvc1+aac, ≤0.3 s) | C1 hero |
  | hdr-hevc.mp4 (yuv420p10le + bt2020/smpte2084) | C5 hdr |
  | deep10-hevc.mp4 (yuv420p10le, no HDR tags) | C5 deep10 |
  | alpha.mov (qtrle argb) | C5 alpha |
  | sixch-51.mp4 (5.1 aac h264) | C5 sixch |
  | rgb48.mov, rgba64.mov (png codec, 0.2 s) | A-F1 |
  | subtitled.mp4 (h264 + mov_text eng) | C4 |
  | poster.png (small sharp-written PNG) | C3 declared poster |

  Capture commands recorded in the implementation report. 4K60 HEVC at 0.5 s measured 1.37 MB / ~10 CPU-s encode — acceptable one-time cost, not per-run.
- D5 — Test-file rewrite is input-swap only. Every existing test keeps its assertions; `gen*` calls become `fixtureBytes('<name>')`. Deleted: `genH264Aac`, `genSilentH264`, `genHevc4k`, `genHdr`, `gen10Bit`, `genAlpha`, `gen6ch`, `genSubtitled`, `tmpOut`, `ffmpeg`, `lavfi`, `FFMPEG`, and the `spawnSync`-ffmpeg usage. `FFPROBE`/`ffprobe()` stay (criterion 3).
- D6 — A-F1 keeps a runtime pix_fmt assertion on the committed clips (`ffprobe(fixture).pix_fmt === 'rgb48be'|'rgba64be'`) so a wrong committed file fails, replacing the generate-then-verify step.
- D7 — Timings file. `hooks:selftest` rewrites `.claude/hooks/selftest-timings.json`; if it changes after this leaf's speedup, the regenerated file is committed.
- D8 — Doc impact: none. No agent or human doc references the test's generation helpers; `fixtures/video-intake/` (recordings fixture) is unrelated and untouched.

## Read-first

- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — encode block (per-use loop, `runBin(ffmpeg…)` → `outTmp` → exists-check/rename), `removeCandidate`, `keepFiles`, retire pass.
- `.claude/hooks/tests/video-intake-optimizer.test.ts` — all 24 cases; `fixtureBytes` helper and F2 test already landed.
- `issues/config.yaml` + `akrogon config` — leaf runs `cheap` plus `hooks:selftest` (hooks tests changed); merge runs `verify`.
- `package.json` — `hooks:selftest` = `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests`.
- `.claude/hooks/tests/fixtures/` — committed-fixture convention.

## Interfaces used (existing)

- `runVideoIntake(specRoot, { judge, maxFileBytes })` — unchanged signature.
- `MANAGED_VIDEOS_REL`, `SOURCE_VIDEOS_REL`, `VIDEO_USES_REL`, `VIDEO_MAP_REL`, `VIDEO_JUDGMENTS_REL` — unchanged.
- `fixtureBytes(name)` — new test helper (exists in the committed test commit).
- ffmpeg-static / ffprobe-static binaries — already the test file's; new use is authoring fixtures once at leaf time, not per run.

## Checklist

Wave 1 (two units, disjoint paths, ≤3 per wave):
- U1 — Product skip. `.claude/skills/_shared/scripts/video-intake-optimizer.ts`: D1 only. Owns the script file.
- U2 — Fixture authoring. Commit the remaining 11 fixture files (D4) under `.claude/hooks/tests/fixtures/video-intake-optimizer/`; record capture commands. Owns only new fixture files.

Wave 2 (one unit):
- U3 — Test rewrite + timings. `.claude/hooks/tests/video-intake-optimizer.test.ts` (D5, D6) and `.claude/hooks/selftest-timings.json` if regenerated. Needs U2's committed files and U1's skip for F2 green. Owns the test file and timings file.

## Verification (criterion → proof → failure caught → size → rerun)

1. Second intake runs no encode, output byte-identical (test red before fix, green after)
   → `akrogon run-check --name 'video-f2' -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t "F2: a second intake"`
   → Catches: encode still running when outAbs exists (collision hold or stale hash).
   → seconds. Rerun on any change to the encode block or F2 test.
   → Red recorded at plan time: `expect(second.holds.find(...)).toBeUndefined()` failed with `encode failed: video revision filename collision: .spec/…/skip-0676d99c.mp4`.
2. Input media are committed; a test run generates no fixture media
   → `git grep -n "lavfi\|gen.*=\s*(\|tmpOut" -- .claude/hooks/tests/video-intake-optimizer.test.ts` returns no generation calls, and `git status --porcelain` clean after the test file's run (no new files written into the repo by tests).
   → Catches: a surviving `gen*` path or a test still writing media.
   → seconds. Rerun when the test file changes.
3. Every codec/resolution/fps/audio/faststart/hold/review assertion still runs on real output via ffprobe
   → `akrogon run-check --name 'video-test' -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts` (all 24 tests green; F2 adds one more).
   → Catches: assertion loss during the input swap, wrong fixture substitutions.
   → seconds–minutes (drives real encodes once per spec root). Rerun on any test or product change.
4. Committed fixture media ≤ 5 MB
   → `du -sb .claude/hooks/tests/fixtures/video-intake-optimizer` ≤ 5·1024·1024.
   → Catches: oversized committed clips.
   → seconds. Rerun when fixtures change.
5. File takes ≤ 2 s in a selftest timings run (baseline 6.2 s)
   → `akrogon run-check --name 'hooks:selftest' -- sh -c "bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=<tmp>.xml ./.claude/hooks/tests"` then sum the `time=` of `testcase` elements whose `file` is the test file; assert < 2 s under design.md's cost-proof rule.
   → Catches: per-run fixture generation, leftover heavy work.
   → minutes (whole hooks suite). Rerun when the file's runtime cost is in doubt.
6. Leaf-wide regression
   → `akrogon run-check --name 'cheap'` and `akrogon run-check --name 'hooks:selftest'` per standing design ("leaf changing hooks tests also runs hooks:selftest").
   → Catches: typecheck/guard breakage, other-lane regressions.
   → minutes. Rerun before implement completes.

Not a slow-run leaf (no restart boundaries). No new proof machinery — all proof commands use `bun test`, `git`, `du`, `ffprobe`.

## Open limitation

Poster generation (`makePoster`) still runs on every intake pass even when the output was reused — one frame decode + sharp, hundreds of ms, not an encode. Left as-is: out of leaf scope.

## Plan-pass state

Done this pass: fixtures `silent-24.mp4` + `h264-aac-25.mp4`, `fixtureBytes` helper, F2 test committed red (`17151238a`). Remaining: U1, U2, U3.

## Implementation notes

- 2026-10-14, criterion-5 budget: the binary-boundary refusal tests (`C8` missing/FFMPEG_BIN/outside-symlink cases) copy 77 MB ffmpeg + 62 MB ffprobe per `copyBinaryPkg` call yet never spawn them — the product refuses at realpath time before `binaryPath` returns. Refining D5's "input-swap only": `copyBinaryPkg` gains a `stub` variant writing a 2-byte executable placeholder for refusal-only cases; the boundary assertions (resolved path naming, markers) are unchanged. Success-path C8 cases keep real binaries. This changes fixture material, no assertion.
