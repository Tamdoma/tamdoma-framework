# Sub-brief U1: video intake optimizer core

## 1. Goal

Build `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (new) — an
importable module plus CLI entry mirroring `photo-intake-optimizer.ts` — plus
its test `.claude/hooks/tests/video-intake-optimizer.test.ts` (new) and the two
new package deps. Plan decisions D1-D10 mechanics.

## 2. Numbered acceptance criteria

- AC1 (brief C1): a `content` use with a 4K 60fps H.265+AAC source produces an
  H.264 MP4, yuv420p, width 1920, fps <= 60, audio stream copied (aac, not
  re-encoded loss of stream), moov before mdat; the map entry holds every
  design field. A `background` use of a 50fps+audio source produces a silent
  mp4 (no audio stream) at <= 30 fps.
- AC2 (C2): a use with role `uncertain` keeps its audio track (content recipe).
- AC3 (C3): a use with no poster gets a WebP poster made with the photo recipe
  (rotate, resize width<=1920 withoutEnlargement, webp q80/alphaQ100, srgb);
  the map entry's `poster` names it.
- AC4 (C4): an embedded text subtitle track (mov_text/subrip/webvtt/ass/ssa)
  in the declared language yields a companion .vtt whose cue count and timing
  match; an image subtitle codec (hdmv_pgs_subtitle etc.) yields a `holds[]`
  entry with remedy requesting a companion WebVTT and no subtitle conversion.
- AC5 (C5): HDR (smpte2084/arib-std-b67 transfer or bt2020 primaries), high bit
  depth (10/12/16-bit pix_fmt), alpha pix_fmt (yuva*/argb/rgba), and audio with
  >2 channels or non-mono/stereo layout each produce a `holds[]` entry naming
  the remedy and produce no output file. An output > 26214400 bytes
  (import `LENS_MOCKUP_MAX_FILE_BYTES` from
  `integrations/lens/mockup-types.ts`, never duplicate the number) holds with
  file+size+choices; never re-encode smaller.
- AC6 (C6 mechanics): a use entry's `listening_review` is copied into the map
  only when its `video_revision` equals the produced `output_hash` and its
  `caption_revision` equals the produced caption hash (or `none` when no
  captions); a stale review is dropped and the use lands in `holds[]` with
  remedy "record a listening review naming reviewer, audio track, video
  revision and caption revision". Any content/uncertain use with an audio
  track and no bound review holds the same way.
- AC7 (C7): adding a caption to `video-uses.json` and rerunning produces a new
  map `revision` while the previous revision's output file stays on disk until
  the next successful publish retires it; a supplied `.vtt` with any cue end
  past the probed duration is refused (holds, not silently accepted).
- AC8 (C8): ffmpeg resolves to `node_modules/ffmpeg-static`'s binary and
  ffprobe to `ffprobe-static`'s exported path only. Renaming the package dir
  away makes the run fail naming `ffmpeg-static`/`ffprobe-static`; no PATH
  spawn ever happens.
- AC9 (C9 plumbing): `runVideoIntake(specRoot, opts)` accepts
  `opts.judge(outputPath, probeInfo)` returning `{verdict, reasons}`; each map
  entry records `quality_judgment: {verdict, reasons, recording}`; a
  non-`acceptable` verdict produces a hold. The CLI uses a default judge that
  reads a verdict JSON path from `--judgments <dir>` or env
  `VIDEO_INTAKE_JUDGMENTS` (one file per use_id); absent judgment = hold.

Smallest test set: generated-in-test lavfi sources via the project ffmpeg
(testsrc2/sine; hevc for the 4K source, `-tag:v hvc1`; pix_fmt yuva420p for
alpha; `-filter_complex channelmap` or `aresample` for 6-channel;
`-color_transfer smpte2084 -color_primaries bt2020` for HDR; mov_text subtitle
stream; a too-small WebVTT with a cue past duration). Assert outputs via an
independent ffprobe call, not the optimizer's own parse. One deliberate-break
check per new behavior is enough inside this one test file.

## 3. Read-first list

- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — copy this module
  shape, naming, prepare-then-switch publish block verbatim-style.
- `integrations/lens/mockup-types.ts` — import the constant.
- `learnings/LESSONS.md` lines 2026-09-28 repo-root-cache (reset
  `repoRoot` cache or keep the module pure of it — prefer pure `specRoot`
  args like the photo script), 2026-10-03 bun-hidden-test-path (`./` prefix).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns ONLY:
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (new)
- `.claude/hooks/tests/video-intake-optimizer.test.ts` (new)
- `package.json` (`dependencies`: `ffmpeg-static@^5.3.0`,
  `ffprobe-static@^3.1.0`; `trustedDependencies` add both names — check the
  file's existing style), `bun.lock` (regenerate with `bun install`).

Shared interfaces (stable, do not change):
- Input file `.spec/shared/business/media/video-uses.json`:
  `{uses: [{use_id, source_path, role: 'background'|'content'|'uncertain',
  captions: [{path, language, label}], text_alternative,
  listening_review?}]}`, review fields `{reviewer, audio_track,
  video_revision, caption_revision, speech_or_meaningful_sound,
  captions_cover_whole_track, date}`.
- Sources under `.spec/shared/business/media/videos/`; a source file with no
  declared use is a hold entry `reason: undeclared source, remedy: add a
  video-uses.json entry or remove the file`. `use_id` may also reference a
  caption `.vtt` under `media/videos/`.
- Output tree `.spec/shared/business/media/web/videos/`; map
  `.spec/shared/business/media/web/video-map.json` with
  `{revision, recipe_version, uses[], holds[]}` per plan D3.
  `RECIPE_VERSION='1'`, `revision` = sha256 of canonical `uses` array.
- Export also: `VIDEO_USES_REL`, `SOURCE_VIDEOS_REL`, `MANAGED_VIDEOS_REL`,
  `VIDEO_MAP_REL`, `runVideoIntake`, `RECIPE_VERSION`, and the map TS types —
  downstream gate/spine units import these names.
- CLI: `bun .claude/skills/_shared/scripts/video-intake-optimizer.ts
  --spec-root <dir> [--judgments <dir>]`.
- ffprobe fields: codec_name, codec_type, pix_fmt, color_transfer,
  color_primaries, width, r_frame_rate, duration, channels, channel_layout,
  stream `tags.language`. NOTE: ffprobe-static ships ffprobe 4.0.2 — verify
  field presence at runtime and treat absent fields as unknown (a needed but
  unreadable signal is a named hold, never a guessed pass).
- ffmpeg encode args: `-movflags +faststart`, map `-map 0:v:0` plus audio per
  recipe, `-vf scale='min(1920,iw)':-2` (never upscale; keep odd widths safe
  with -2), fps cap via `-r` or fps filter, `-pix_fmt yuv420p`,
  `-c:v libx264 -crf <23|20> -preset <medium|slow>`; background `-an`;
  content: `-c:a copy` when the audio stream's codec_name is `aac`, else
  `-c:a aac -b:a 128k`. Orientation first: autorotate is ffmpeg default; if
  rotate/side_data exists rely on default autorotation before scaling.

## 5. Do-not, reasons and exceptions

- Do NOT edit any other file (no gate, no blueprints, no spine test, no
  business-write-gate) — owned by other units; return mismatch instead.
- Do NOT add a system-PATH ffmpeg fallback — foreclosed by locked design.
- Do NOT re-encode a >25 MiB output smaller — foreclosed.
- Do NOT trim, crop, or upscale — foreclosed.
- Do NOT hand-write the poster with ffmpeg's `-vcodec mjpeg`; the photo recipe
  via `sharp` is required (sharp is already a dep).
- Do NOT write `video-uses.json` from the optimizer — orchestrator owns it.
- Restating: any conflict between these rules and the code you find is a
  mismatch return with evidence, not a silent scope change; the exception is
  a revised brief from A.

## 6. Ordered steps

1. Add deps, `bun install` (this updates `bun.lock`; verify `bun install
   --frozen-lockfile` then passes so `test_changed` works). AC8.
2. Write the module (probe/classify/encode/poster/vtt/holds/map/publish/judge
   seam) against ACs.
3. Write the test file — fixtures generated with the same node_modules
   ffmpeg into a `mkdtempSync` spec root; reset any cached repo root per the
   lesson if the module imports `infrastructure/paths` (prefer not to).
4. Run the file's tests to green: `bun test --isolate
   ./.claude/hooks/tests/video-intake-optimizer.test.ts`.
5. Run the changed-tests command from section 7.

Advisory size: ~3 files, under ~60 turns. Encodes are real; keep fixtures
tiny (<=2s, small frames) except the deliberate 4K probe case (use lavfi
`testsrc2=size=3840x2160:rate=60:duration=1` — fast enough).

## 7. Commands

```bash
AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5 \
bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts && \
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && \
sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run from the worktree root. `hooks:parity`+`contracts:verify` is the resolved
test_changed check; if it reds on something your diff cannot touch, capture
the output and report it — do not fix it.

## 8. Done-when, evidence and report

All ACs green under section 7, commit lands in your worktree (commit only your
chunk; if you changed an existing file matched by `src/test-files.ts` the
commit ends with `Test-Change: <path> <source and reason>` — new files need no
trailer), then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
