# Brief: video-fixtures

## What
Video intake skips an encode when its content-addressed output already exists. Its tests stop manufacturing 4K60 HEVC, HDR and 10-bit inputs with libx265 every run.

- Product: `video-intake-optimizer.ts:621-635,768` encodes to a temp output and then deletes it when the content-addressed output already exists (E load F2 counted 21 such discarded `-preset slow` encodes per selftest run).
- Tests: `.claude/hooks/tests/video-intake-optimizer.test.ts:90-141` generates its input media with ffmpeg on every run.

## Why
This file takes 6.2 s in the selftest timings on an idle host, and each wasted encode is a multi-core ffmpeg run.

## Done-criteria
1. A second intake of an input whose content-addressed output exists runs no encode and leaves that output byte-identical. The test for this fails before the fix and passes after.
2. Input media are committed files. A test run generates no fixture media.
3. Every assertion on codec, resolution, frame rate, audio, faststart, hold and review binding still runs against real optimizer output, checked with ffprobe.
4. Committed fixture media total at most 5 MB.
5. The file takes at most 2 s in a selftest timings run (baseline 6.2 s).
