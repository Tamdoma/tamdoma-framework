# Brief 2 — U2: commit video intake fixture media

Worktree: /home/ivan/.akrogon/worktrees/framework/video-fixtures-u2 (detached at leaf HEAD; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Plan D3/D4: author the committed input clips the rewritten test file will consume. The two already-committed fixtures `silent-24.mp4` and `h264-aac-25.mp4` exist; you add the remaining ones under `.claude/hooks/tests/fixtures/video-intake-optimizer/`.

## 2. Numbered acceptance criteria

1. These files exist, committed, under `.claude/hooks/tests/fixtures/video-intake-optimizer/`, each verified with ffprobe to carry the listed property:

   | file | required property |
   |---|---|
   | silent-25.mp4 | h264 yuv420p, silent, 25 fps, ~160x120 |
   | h264-aac-50.mp4 | h264 + aac, 50 fps, 320x240 |
   | hevc-4k60.mp4 | hevc (hvc1 tag) + aac, 3840x2160, 60 fps, ≤ 0.3 s |
   | hdr-hevc.mp4 | hevc yuv420p10le, color_transfer smpte2084, color_primaries bt2020 |
   | deep10-hevc.mp4 | hevc yuv420p10le, SDR color tags (no smpte2084/bt2020) |
   | alpha.mov | qtrle, argb pixel format |
   | sixch-51.mp4 | h264 + aac 5.1 (6 channels) |
   | rgb48.mov | png codec, rgb48be pix_fmt |
   | rgba64.mov | png codec, rgba64be pix_fmt |
   | subtitled.mp4 | h264 + mov_text subtitle tagged `eng`, two cues ending at 0.4 s and 0.9 s |
   | poster.png | any small PNG (~60x40) |

2. Total size of `.claude/hooks/tests/fixtures/video-intake-optimizer/` (including the two existing files) ≤ 5 MB.
3. A `README.md` in the same directory records the exact ffmpeg/sharp capture command for each file (the design requires capture commands in the report; this file is where they live).
4. Every commit touching these paths carries `Test-Change: <exact path> <source and reason>` trailers — one line per added fixture file — because `fixtures/` segments match the repo's test-file rule and these paths are new since the plan.synthesis record. Trailer reason: `new committed input clip for the fixture-swap rewrite; no existing expectation changed`.

## 3. Read-first list

- `.claude/hooks/tests/video-intake-optimizer.test.ts` — the `gen*` helpers (lines ~90-200) show the exact lavfi recipes each clip replaces.
- `.claude/hooks/tests/fixtures/` — committed-fixture convention; `video-intake/README.md` is the recording-README pattern.
- Binaries: `./node_modules/ffmpeg-static/ffmpeg` and `./node_modules/ffprobe-static/bin/linux/x64/ffprobe` (resolve via `bun -e "console.log(require('ffmpeg-static'))"` / `require('ffprobe-static').path` if paths differ).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/fixtures/video-intake-optimizer/` (new files only). Shared test resource: none. Lands first for: U3.

Known-good recipes (from the test file's `gen*` helpers, durations shortened per plan D4):

- silent-25.mp4: `-f lavfi -i testsrc2=size=160x120:rate=25:duration=0.4 -c:v libx264 -pix_fmt yuv420p -an`
- h264-aac-50.mp4: `-f lavfi -i testsrc2=size=320x240:rate=50:duration=0.5 -f lavfi -i sine=frequency=440:duration=0.5 -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest`
- hevc-4k60.mp4: `-f lavfi -i testsrc2=size=3840x2160:rate=60:duration=0.3 -f lavfi -i sine=frequency=440:duration=0.3 -c:v libx265 -tag:v hvc1 -pix_fmt yuv420p -c:a aac -shortest`
- hdr-hevc.mp4: `-f lavfi -i testsrc2=size=160x120:rate=30:duration=0.5 -c:v libx265 -tag:v hvc1 -pix_fmt yuv420p10le -color_trc smpte2084 -color_primaries bt2020 -colorspace bt2020nc`
- deep10-hevc.mp4: same minus the `-color_*` flags (SDR tags; verify with ffprobe that color_transfer is not smpte2084 and primaries not bt2020)
- alpha.mov: `-f lavfi -i "testsrc2=size=160x120:rate=30:duration=0.5,format=yuva420p" -c:v qtrle -pix_fmt argb`
- sixch-51.mp4: `testsrc2` video + six `sine` inputs merged `-filter_complex '[1:a][2:a][3:a][4:a][5:a][6:a]amerge=inputs=6,channelmap=channel_layout=5.1[a]' -map 0:v -map '[a]' -c:v libx264 -c:a aac -shortest`
- rgb48.mov / rgba64.mov: `-f lavfi -i testsrc2=size=160x120:rate=24:duration=0.2 -c:v png -pix_fmt rgb48be|rgba64be`
- subtitled.mp4: write a temp `.srt` with two cues ending 0.400 and 0.900 (`1\n00:00:00,000 --> 00:00:00,400\n…\n\n2\n00:00:00,500 --> 00:00:00,900\n…`), then `testsrc2 160x120 30fps 1s` + `-i cap.srt -c:v libx264 -pix_fmt yuv420p -c:s mov_text -metadata:s:s:0 language=eng`. Verify the two cue end times by running the optimizer's `parseVttCues` equivalent or ffprobe on the stream.
- poster.png: small flat PNG; `sharp` or ffmpeg `-frames:v 1` both fine.

## 5. Do-not, reasons and exceptions

- Do not edit the test file, the optimizer, or any existing fixture: those belong to other units.
- Do not commit generation scripts as machinery: README prose commands only (no new runner).
- Do not exceed 5 MB total: regenerate a clip shorter if needed rather than raising the budget.
- Exception: a revised brief from A; otherwise return a mismatch with evidence.

## 6. Ordered steps

1. Install deps in the worktree.
2. Generate each clip into `.claude/hooks/tests/fixtures/video-intake-optimizer/`.
3. ffprobe-verify each required property (criterion 1) and the total size (criterion 2).
4. Write README.md capture commands (criterion 3).
5. Commit with per-file `Test-Change:` trailers (criterion 4).

Advisory size: ~12 files, under 20 turns.

## 7. Commands

No test-file command exists for this unit (no consumer lands until U3). Verification is the ffprobe checks above plus `du -sb .claude/hooks/tests/fixtures/video-intake-optimizer`.

## 8. Done-when, evidence and report

All 11 new files committed, properties verified with pasted ffprobe excerpts, size ≤ 5 MB pasted, README.md committed, trailers present (`git log -1 --format='%(trailers)'`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
