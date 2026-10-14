# video-intake-optimizer input clips

Committed input clips consumed by `.claude/hooks/tests/video-intake-optimizer.test.ts`
(plan D3/D4): the fixture-swap rewrite reads these files instead of generating
bytes in test. Each clip was produced by the repo-pinned ffmpeg
(`./node_modules/ffmpeg-static/ffmpeg`; ffprobe verification via
`./node_modules/ffprobe-static/bin/linux/x64/ffprobe`). Total directory size
is kept under 5 MB; durations are shortened per plan D4.

## Capture commands

All commands run from the repo root with `FF=./node_modules/ffmpeg-static/ffmpeg`.

```sh
# silent-24.mp4 — h264 yuv420p, silent, 24 fps, 160x120, 0.5 s
# (0.5 s floor: shorter sources encode under the 0.400 s VTT cue length)
$FF -f lavfi -i testsrc2=size=160x120:rate=24:duration=0.5 \
  -c:v libx264 -pix_fmt yuv420p -an silent-24.mp4

# h264-aac-25.mp4 — h264 + aac, 25 fps, 320x240, 0.25 s (F2 sentinel +
# audio-track inputs; shortened at the criterion-5 pass)
$FF -f lavfi -i testsrc2=size=320x240:rate=25:duration=0.4 \
  -f lavfi -i sine=frequency=440:duration=0.4 \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest h264-aac-25.mp4

# silent-25.mp4 — h264 yuv420p, silent, 25 fps, 160x120, 0.5 s
$FF -f lavfi -i testsrc2=size=160x120:rate=25:duration=0.5 \
  -c:v libx264 -pix_fmt yuv420p -an silent-25.mp4

# h264-aac-50.mp4 — h264 + aac, 50 fps, 320x240, 0.4 s
$FF -f lavfi -i testsrc2=size=320x240:rate=50:duration=0.4 \
  -f lavfi -i sine=frequency=440:duration=0.4 \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest h264-aac-50.mp4

# hevc-4k60.mp4 — hevc hvc1 + aac, 3840x2160, 60 fps, 0.05 s
$FF -f lavfi -i testsrc2=size=3840x2160:rate=60:duration=0.05 \
  -f lavfi -i sine=frequency=440:duration=0.05 \
  -c:v libx265 -tag:v hvc1 -pix_fmt yuv420p -c:a aac -shortest hevc-4k60.mp4

# hdr-hevc.mp4 — hevc yuv420p10le, smpte2084 transfer, bt2020 primaries
$FF -f lavfi -i testsrc2=size=160x120:rate=30:duration=0.5 \
  -c:v libx265 -tag:v hvc1 -pix_fmt yuv420p10le \
  -color_trc smpte2084 -color_primaries bt2020 -colorspace bt2020nc hdr-hevc.mp4

# deep10-hevc.mp4 — hevc yuv420p10le, no HDR color tags (SDR)
$FF -f lavfi -i testsrc2=size=160x120:rate=30:duration=0.5 \
  -c:v libx265 -tag:v hvc1 -pix_fmt yuv420p10le deep10-hevc.mp4

# alpha.mov — qtrle with alpha (encoded argb; this ffmpeg build's decoder
# reports pix_fmt bgra)
$FF -f lavfi -i "testsrc2=size=160x120:rate=30:duration=0.5,format=yuva420p" \
  -c:v qtrle -pix_fmt argb alpha.mov

# sixch-51.mp4 — h264 + aac 5.1 (6 channels)
$FF -f lavfi -i testsrc2=size=160x120:rate=30:duration=0.4 \
  -f lavfi -i sine=frequency=440:duration=0.4 \
  -f lavfi -i sine=frequency=450:duration=0.4 \
  -f lavfi -i sine=frequency=460:duration=0.4 \
  -f lavfi -i sine=frequency=470:duration=0.4 \
  -f lavfi -i sine=frequency=480:duration=0.4 \
  -f lavfi -i sine=frequency=490:duration=0.4 \
  -filter_complex '[1:a][2:a][3:a][4:a][5:a][6:a]amerge=inputs=6,channelmap=channel_layout=5.1[a]' \
  -map 0:v -map '[a]' -c:v libx264 -c:a aac -shortest sixch-51.mp4

# rgb48.mov — png codec, rgb48be
$FF -f lavfi -i testsrc2=size=160x120:rate=24:duration=0.2 \
  -c:v png -pix_fmt rgb48be rgb48.mov

# rgba64.mov — png codec, rgba64be
$FF -f lavfi -i testsrc2=size=160x120:rate=24:duration=0.2 \
  -c:v png -pix_fmt rgba64be rgba64.mov

# subtitled.mp4 — h264 + mov_text subtitle tagged eng, cues ending 0.400/0.900
printf '1\n00:00:00,000 --> 00:00:00,400\ncue one\n\n2\n00:00:00,500 --> 00:00:00,900\ncue two\n' > cap.srt
$FF -f lavfi -i testsrc2=size=160x120:rate=30:duration=1 -i cap.srt \
  -c:v libx264 -pix_fmt yuv420p -c:s mov_text \
  -metadata:s:s:0 language=eng subtitled.mp4

# poster.png — small flat PNG, 60x40
$FF -f lavfi -i testsrc2=size=60x40:rate=1:duration=0.1 \
  -frames:v 1 poster.png
```

## Caveats

- `alpha.mov`: encoded `-pix_fmt argb`, but ffprobe reports `bgra` for
  every 32-bit qtrle decode from this build. The optimizer's alpha detection
  (`ALPHA_PIX_FMT` in `.claude/skills/_shared/scripts/video-intake-optimizer.ts`)
  matches `bgra`, so the alpha hold still triggers.
- `deep10-hevc.mp4` intentionally carries no `-color_*` flags so its probe
  reports unspecified color tags; do not add HDR flags when recapturing.
- Regenerate a shorter clip rather than raising the 5 MB budget if a file
  grows on recapture.
