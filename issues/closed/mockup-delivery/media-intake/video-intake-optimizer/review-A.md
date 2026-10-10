# Review A: video-intake-optimizer

Base: 9722632da1f732838e7a627376ec23a97ad38ad5
Reviewed head: 47c2ddaf9
Scope: full leaf diff (46 files), plan D1-D15, brief C1-C11, design exclusions.

## Verification evidence

- `bun test --isolate` touched files: 56 pass 0 fail (selftest observed earlier at 3073/0-fail, 135s).
- `bun run hooks:selftest` green at head (A ran at implement end).
- `bun run hooks:parity` 23 pass; `contracts:verify` ok (pre-existing warnings).
- Inspected: optimizer module end to end, gate + checkpoint hunk, write-gate
  hunk, spine test, both new test files, recordings fixture + replay test,
  all doc diffs. No AREA.md in the diff. Regex behavior verified by direct
  evaluation (`rgb48be`/`rgba64le`/`yuv420p9le` miss; `pal8` false-matches
  ALPHA_PIX_FMT).

## Fixes

- F1 — `HIGH_BIT_DEPTH_PIX_FMT` (video-intake-optimizer.ts:37) misses real
  high-bit-depth pix_fmts: `rgb48be/le`, `rgba64be/le`, `bgr48`, `yuv*9le`,
  `gbrp9`, `xyz12` — and `rgba64*` also escapes the anchored `ALPHA_PIX_FMT`,
  so a 16-bit RGBA source passes both checks. Meanwhile `pal8` is listed in
  ALPHA_PIX_FMT though palette alpha is not the alpha-channel case the design
  holds. Realistic source: an operator-supplied PNG-sequence/ProRes export
  (`rgb48be`, `rgba64le`) under `media/videos/`. Consequence today: the source
  is silently crushed to 8-bit yuv420p instead of holding — the exact "HDR,
  high bit depth, alpha ... hold approval" behavior the design requires.
  Hits: design recipe sentence "HDR, high bit depth, alpha and unusual audio
  hold approval with a named remedy"; C5's class of holds. Fix: classify by
  allowlisting expected 8-bit formats (hold anything else) or extend the
  pattern to cover 9/14/48/64-bit forms; drop `pal8` from the alpha set or
  keep intentionally with a comment.
- F2 — no shipped doc tells the orchestrator how the required quality
  judgment is produced. The optimizer's live path needs `--judgments <dir>`
  or `VIDEO_INTAKE_JUDGMENTS` (verdict JSON per use_id); absent one, every
  use holds with `quality judgment 'missing'` and approval blocks at triage.
  Neither the new blueprint step nor input-resolution.md names the flag, the
  dir, or who writes verdicts — the judgment instructions exist only inside
  the unshipped fixture skill. Realistic source: a real blueprint run after
  this leaf merges. Consequence today: first video use deterministically
  deadlocks into holds despite the "automatic, like photos" brief intent.
  Hits: C9/C10 wiring (a model stage with no producer-side instructions is
  unproven end to end) and the brief's "automatic ... intake" outcome. Fix:
  extend the blueprint step + discovery doc with the judgment convention
  (dir location, verdict file shape, `--judgments` flag), or give
  `directoryJudge` a conventional default dir the step names.

## Nits

- N1 — `encodeArgs` maps only `0:a:0?`: a second audio track is silently
  dropped while `audio_tracks` counts source streams and the review binds
  "the audio track". Reproduction: source with two stereo AAC tracks →
  output keeps one. Deferred: design names "the audio track" singular and
  multi-track sources are rare in this pool; promotes if a multi-track
  source shows the map overstates covered tracks.
- N2 — `listening_review.audio_track` is never validated against the probed
  stream indexes; a review naming `0:a:9` still binds. Attestation shape
  only; a check would be cheap but nothing reads the field mechanically.
- N3 — spine test extracts `video_revision`/`caption_revision` from the hold
  reason via `REVIEW_RE`; a reworded reason crashes the test. Test-only
  brittleness.
- N4 — `directoryJudge` derives `use_id` by stripping `-<8hex>.mp4` from the
  basename and records the judgment-file path as `recording`; both brittle
  if naming changes. Cosmetic today.
- N5 — `source_path`, `captions[].path` and `poster` in video-uses.json are
  joined under root without a `..` escape check; a declared `../../` path
  reads outside the media tree (output still lands inside the managed tree
  and non-WebVTT bytes fail parse). Operator-authored input; a path check
  like media-asset-preparation's boundary rule would close it.

## Verdict

fix — F1 and F2 are defects with concrete realistic sources and
consequences; N1-N5 are deferred per the Nit rules.
