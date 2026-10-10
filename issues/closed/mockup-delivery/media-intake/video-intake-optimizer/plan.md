# Plan: video-intake-optimizer

Mode: direct synthesis (`debate: "no"` in state.yaml; no positions or rebuttals
exist). All three blocked-by leaves are merged and live in this worktree:
photo-intake-optimizer (`.claude/skills/_shared/scripts/photo-intake-optimizer.ts`,
`evaluatePhotoIntakeGate`, media spine test), mockup-type-authority
(`LENS_MOCKUP_MAX_FILE_BYTES = 26214400`, `.mp4`/`.webm`/`.vtt` in
`LENS_MOCKUP_CONTENT_TYPES` at `integrations/lens/mockup-types.ts`),
residue-triage (`buildTriageProblems`, `residueDisposition`, `recordAnswer`).

Credentials: `akrogon status video-intake-optimizer` prints no `Missing:` lines;
the readiness input `LENS_MOCKUP_TYPES_REVISION` is satisfied in the root .env.
No human-only blocker.

## Read-first paths

- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (the entire pattern
  this leaf mirrors: module + CLI, stage-then-swap, map format)
- `.claude/hooks/validation/validate-photo-intake.ts` and
  `.claude/hooks/validation/business-write-gate.ts:282-322` (gate + narrow entry)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts:306-309` (gate call site)
- `.claude/hooks/infrastructure/residue-triage.ts` (triage API)
- `.claude/hooks/tests/media-intake-spine.test.ts` + `fixtures/media-intake/`
  (spine test and the stage-2 stand-in this leaf deletes)
- `.claude/hooks/tests/fixtures/motion-probe-judgment/` and
  `.claude/hooks/tests/motion-probe-judgment.test.ts` (recording layout, capture
  driver, replay-test shape to copy)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`,
  `SkillLaunch`) and `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`
  (`acceptConsumerTrust`)
- `integrations/lens/mockup-types.ts` (the 25 MiB constant and admitted types)
- `learnings/LESSONS.md`: 2026-10-05 leaf-worktree-needs-bun-install,
  2026-09-26 shared-process ordering (`--isolate` authoritative),
  2026-09-28 repo-root cache reset for temp spec roots,
  2026-10-07 recording-helper-checksum-refresh,
  2026-10-08 bun-test-isolate-zombie-stall (check `ps` before blaming the leaf).

## Decisions

- D1: optimizer lives at
  `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — importable module
  (`runVideoIntake(specRoot, opts)`) plus one CLI entry
  (`bun <script> --spec-root <project>`), mirroring the photo script. Invoked
  from the info-gathering step after the photo optimizer in the same four
  blueprints.
- D2: source tree `.spec/shared/business/media/videos/` (video binaries and
  companion `.vtt` files). Use declarations live at
  `.spec/shared/business/media/video-uses.json`:
  `{uses: [{use_id, source_path, role, captions: [{path, language, label}], text_alternative, listening_review?}]}`.
  `role` is `background | content | uncertain`; the orchestrator writes this
  file from the brief before the optimizer runs (its recorded model stage), and
  a file lacking a use declaration produces a hold, not silent intake.
  `listening_review` fields: `{reviewer, audio_track, video_revision,
  caption_revision, speech_or_meaningful_sound, captions_cover_whole_track,
  date}`; the optimizer copies it into the map entry only when
  `video_revision`/`caption_revision` bind the just-produced revisions, else
  drops it and the entry holds (which is what invalidates stale reviews).
- D3: managed tree `.spec/shared/business/media/web/videos/`, map
  `.spec/shared/business/media/web/video-map.json` verbatim per design:
  `{revision, recipe_version, uses: [{use_id, role, source_path, source_hash,
  audio_tracks, output_path, output_hash, bytes, poster, captions: [{path,
  hash, language, label}], text_alternative, quality_judgment,
  listening_review?}], holds: [{use_id, reason, remedy}]}`.
  `RECIPE_VERSION = '1'`; `revision` = sha256 over the canonical uses array.
  Output name `<stem>-<first 8 hex of sha256(use_id + source rel path)>.mp4`
  in the mirrored subfolder; companion `.vtt`/poster `.webp` on the same stem.
  Publish is prepare-then-switch (the B-F1 mechanism the photo leaf landed):
  full new tree plus map, single atomic map rename, retire unlisted
  derivatives; originals never touched.
- D4: binary resolution. `ffmpeg` resolves to `node_modules/ffmpeg-static`
  (the package's own binary export), `ffprobe` to
  `node_modules/.bin/ffprobe` via `ffprobe-static`'s `path` export. Both are
  new `dependencies` (`ffmpeg-static@^5.3.0`, `ffprobe-static@^3.1.0` per the
  recorded door proof) plus `trustedDependencies: ["ffmpeg-static",
  "ffprobe-static"]` so postinstall fetches run. Missing package or missing
  binary fails the run naming the dependency; no PATH lookup ever runs.
- D5: probe-then-classify with ffprobe before any encode:
  - HDR (smpte2084/arib-std-b67 transfer or bt2020 primaries), high bit depth
    (`pix_fmt` 10/12/16-bit), alpha (`yuva*`/`argb`/`rgba` pix_fmt), unusual
    audio (channels > 2 or non-mono/stereo layout), non-video container:
    each is a `holds[]` entry naming the remedy and produces no output.
  - Output bytes > `LENS_MOCKUP_MAX_FILE_BYTES` (26214400, imported, not
    duplicated): hold naming file, size and the choices (shorter source or
    changed requirement); never re-encoded smaller.
  - Embedded subtitle tracks: text codecs (`subrip`, `mov_text`,
    `webvtt`, `ass`, `ssa`) whose language tag matches the use's declared
    caption language are converted to companion WebVTT; image codecs
    (`dvd_subtitle`, `hdmv_pgs_subtitle`, `dvb_subtitle`, `xsub`) hold with
    remedy "supply a companion WebVTT". No OCR.
- D6: recipes as starting policies, orientation metadata first,
  `-movflags +faststart`, never upscale, never trim/crop:
  - background: `-an`, `fps = min(source, 30)`, `libx264 -crf 23 -preset
    medium -pix_fmt yuv420p`, width `min(source, 1920)`.
  - content and uncertain (uncertain gets the sound-keeping recipe): audio
    stream-copied when the source stream is already AAC else
    `aac -b:a 128k`; `fps = min(source, 60)`; `libx264 -crf 20 -preset slow
    -pix_fmt yuv420p`, width `min(source, 1920)`.
  - Output validity is mechanical (ffprobe round-trip: h264, yuv420p, moov
    before mdat, audio stream present/absent per role, fps/width bounds);
    quality is the recorded model judgment (D10).
- D7: poster. When the use has no declared poster, extract a frame with the
  project ffmpeg, then run it through the photo recipe
  (`sharp.rotate().resize({width:1920, withoutEnlargement:true}).webp({quality:
  80, alphaQuality: 100}).toColorspace('srgb')`, importing `RECIPE_VERSION`
  semantics — the poster path is recorded in the map entry. A declared poster
  file is resolved through `photo-map.json` like every other README photo.
- D8: supplied WebVTT intake. A minimal cue parser validates each declared
  caption file: parseable cues; every cue `end <=` output duration (cues past
  duration refuse the file, which surfaces as a hold, not a warning); a
  well-formed file is copied beside the output and listed in
  `captions[]` with hash, language, label. Coverage judgement is never the
  agent's — the listening review owns that.
- D9: listening review. A content or uncertain use whose probe finds any audio
  track needs a map `listening_review` bound to the current `video_revision`
  (`output_hash`) and `caption_revision` (caption hash or `none`); anything
  missing or stale binds a hold with remedy "record a listening review naming
  reviewer, audio track, video revision and caption revision". Supplied full
  or partial captions never substitute. A new caption or re-encoded output
  changes the revisions, which invalidates the prior review automatically (D2).
- D10: model stages and their injection seam. Two stages are model work: role
  recording (orchestrator writes `role` per use) and the rendered
  output-vs-original quality judgment. `runVideoIntake` takes
  `opts.judge(outputPath, probe, recordings)` returning `{verdict,
  reasons}`; the CLI's real path obtains verdicts from the agent run, and
  tests drive it from replayed recordings. Each map entry records
  `quality_judgment: {verdict, reasons, recording}`; a non-`acceptable`
  verdict produces a hold. Recordings carry model, effort, argv, session_id,
  captured_at, leaf_revision, consumer, expected_verdict — the
  motion-probe-judgment meta.json shape.
- D11: approval gate. New `.claude/hooks/validation/validate-video-intake.ts`
  exporting `evaluateVideoIntakeGate(state)` mirroring the photo gate:
  missing/invalid/stale map refuses (stale = recipe_version, use membership,
  source hash, output hash, caption hash, or unlisted file in the managed
  tree); each unresolved `holds[]` becomes one triage problem (leftover kind,
  location `use_id`, evidence reason+remedy, evidence_revision the source
  hash) synced via `buildTriageProblems`/`applyTriageProblems` and resolved via
  `residueDisposition`; open/fix dispositions block approval. Wired beside the
  photo call at `hook-state-checkpoint.ts:306` under the same
  `PHOTO_INTAKE_BLUEPRINTS`/`info-gathering` condition. Obligation id:
  `video-intake-convert`.
- D12: write gate. `business-write-gate.ts` gains a video lane mirroring the
  photo lane: `VIDEO_INTAKE_TREE_ROOT`, `VIDEO_INTAKE_MAP_PATH`, declared-
  output-context check covering tree, map and `video-uses.json`; writes
  outside the pool/map refuse.
- D13: orchestrator docs. The four blueprints' info-gathering step gains the
  video step: declare `video-uses.json` (role from the brief, `uncertain`
  allowed), run the video optimizer after the photo one, holds go through
  residue triage with their named remedies, listening reviews are recorded in
  `video-uses.json` before a re-run. `input-resolution.md`, `media/resolve-
  assets.md`, `prep/media-asset-preparation.md`, `business-data-discovery.md`
  each gain their video row pointing at the managed tree and `video-map.json`.
- D14: media spine stage 2. `media-intake-spine.test.ts` drops the
  `stage-2-video-intake.standin.json` entry and gains a real stage: generate a
  tiny mp4 with the project ffmpeg (lavfi `testsrc` + `sine`), declare a use
  with `uncertain` role, run `runVideoIntake` with the replayed judgment, and
  assert the mp4/map/judgment. The committed stand-in file is deleted.
- D15: recording fixture. `.claude/hooks/tests/fixtures/video-intake/`
  carries `scripts/record.ts` (pattern copied from
  `motion-probe-judgment/scripts/record.ts`), the staged proof skill(s)
  under `skill/`, fixture brief and degraded-output inputs, and
  `recordings/` with three capture dirs: `role-run/` (orchestrator role
  recording over a fixture brief, one use left `uncertain`),
  `quality-acceptable/` and `quality-degraded/` (same source re-encoded at
  much higher CRF judged unacceptable). Capture uses `launchSkillSession`
  with `model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions:
  false` against a lane-dedicated copy of the trusted `.temp/proof-34b/
  consumer` (root-level lane dir, per the motion-judge driver), never
  hand-patched; an instruction change re-records.

## Needed interfaces (all live)

- `runPhotoIntake`-equivalent module shape from `photo-intake-optimizer.ts`
  (`outputRelPath` naming pattern, prepare-then-switch block at :280-290).
- `sharp` (`rotate`, `resize`, `webp`, `toColorspace`) for posters — D7.
- `ffmpeg-static` / `ffprobe-static` package exports — verified by the
  recorded door proof (readiness.yaml `proofs`, 2026-10-06).
- `evaluatePhotoIntakeGate` shape, `approveCheckpoint` call site
  (`hook-state-checkpoint.ts:306`), `PHOTO_INTAKE_BLUEPRINTS`.
- `buildTriageProblems`, `applyTriageProblems`, `triageProblemId`,
  `residueDisposition`, `readResidueFreshness` (`residue-triage.ts`,
  `hook-state-core.ts`).
- `matchDeclaredBusinessOutput`, `decideBusinessWrite` lane structure.
- `LENS_MOCKUP_MAX_FILE_BYTES` from `integrations/lens/mockup-types.ts`.
- `launchSkillSession`, `SessionRecord`, `acceptConsumerTrust`.
- ffprobe fields used: `codec_name`, `codec_type`, `pix_fmt`,
  `color_transfer`, `color_primaries`, `width`, `r_frame_rate`, `duration`,
  `channels`, `channel_layout`, subtitle `tags.language`.

## Units and waves

Wave 1 (mutually disjoint owned paths, no shared test resource, no
prerequisites inside the leaf):

- U1 optimizer core. Owns
  `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (new),
  `.claude/hooks/tests/video-intake-optimizer.test.ts` (new),
  `package.json` + `bun.lock` (D4 deps only). Implements D1-D10 mechanics:
  binary resolution, probe/classify, both recipes, poster, WebVTT parse and
  convert, holds, review binding, map, prepare-then-switch, `opts.judge`
  seam. Fixtures generated in-test with the project ffmpeg (lavfi: 4K60
  HEVC+AAC, 50fps+audio, HDR-tagged, alpha pix_fmt, 6-channel audio,
  embedded mov_text subtitle, image-subtitle stub); expected codec/fps/
  dimensions/moov-position asserted via an independent ffprobe read.
  Proves C1, C2, C3, C4-convert, C5-detect, C6-mechanics, C7, C8, C9-field.
  Shared test resource: none.
- U2 write gate. Owns `.claude/hooks/validation/business-write-gate.ts`
  (D12 hunk only) and its cases in
  `.claude/hooks/tests/business-write-process.test.ts`. Proves the video
  lane admits pool/map/uses writes and refuses elsewhere. Shared test
  resource: none.
- U3 recording capture. Owns
  `.claude/hooks/tests/fixtures/video-intake/` (`scripts/record.ts`,
  `skill/`, fixture brief and source inputs, produced `recordings/`).
  Targets the D2/D10 contracts directly; runs against the lane-dedicated
  consumer copy. Proves C10 capture. Shared test resource: the trusted
  consumer copy, lane-exclusive by directory
  (`.temp/proof-34b/consumer-video-intake`).

Wave 2 (each needs U1's landed module/map contract; mutually disjoint):

- U4 approval gate + blueprint steps. Owns
  `.claude/hooks/validation/validate-video-intake.ts` (new), the D11 hunk
  in `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, the D13 step
  text in the four blueprint files, and
  `.claude/hooks/tests/validate-video-intake.test.ts` (new; drives the real
  `resolveCheckpointGate({action:'approve'})` path). Proves C4-hold,
  C5-hold, C6-hold semantics (missing/stale review, partial captions not
  releasing, cues-past-duration refusal surfaced at approval). Needs U1.
  Shared test resource: none.
- U5 spine stage 2. Owns `.claude/hooks/tests/media-intake-spine.test.ts`
  (D14 edits) and deletes
  `.claude/hooks/tests/fixtures/media-intake/stage-2-video-intake.standin.json`.
  Needs U1 (`runVideoIntake`). Shared test resource: none (generates its
  own mp4 in a temp spec root).
- U6 replay test + discovery docs. Owns
  `.claude/hooks/tests/video-intake-recordings.test.ts` (new; asserts the
  three recordings' artifacts, one dispatch each, verdicts, meta bindings —
  the motion-probe-judgment replay shape — and drives `runVideoIntake`'s
  judge seam from `quality-acceptable`/`quality-degraded`) plus the D13
  non-blueprint docs (`input-resolution.md`, `resolve-assets.md`,
  `media-asset-preparation.md`, `business-data-discovery.md`). Needs U1
  (judge seam) and U3 (recordings). Shared test resource: none (reads the
  committed recordings).

Ordering rule applied: U2/U3 share no paths or resources with U1, so all
three share wave 1; U4/U5/U6 each import U1's contract, so they sit one
wave later; U6 also waits on U3's recordings.

## Docs affected

- `.claude/workspaces/website/blueprints/local-business-website.md`,
  `national-brand-website.md`, `ecommerce-website.md`,
  `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`:
  info-gathering gains the video-uses declaration + optimizer step (D13).
- `.claude/workflow/orchestrator/input-resolution.md`: managed video pool +
  `video-map.json` row beside the photo rows (D13).
- `.claude/skills/_shared/subroutines/media/resolve-assets.md` and
  `prep/media-asset-preparation.md`: video source boundary at the managed
  tree (D13).
- `.claude/skills/_shared/business-data-discovery.md`: `media/web/videos/`
  glob row and `video-map.json` pointer (D13).
- Human docs: none affected.

## Acceptance criteria (brief order; each maps to its proof)

- C1 role recipes + faststart + full map entry (U1). Proof: `bun test
  --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts`.
  Catches: wrong codec/pix_fmt/fps/width, missing audio copy, moov after
  mdat, map field dropped. Size: minutes (real encodes on generated
  sources). Rerun when the optimizer or recipes change.
- C2 uncertain role keeps audio (U1). Proof: same file. Catches:
  sound-removing recipe applied to `uncertain`. Size: minutes. Rerun when
  role dispatch changes.
- C3 photo-recipe poster (U1). Proof: same file. Catches: poster skipped,
  wrong format/dimensions, not listed in map. Size: seconds. Rerun when
  poster path changes.
- C4 subtitle handling (U1 convert, U4 hold). Proof: both test files.
  Catches: text track not converted or cue timing drifted, image track
  encoded or silently dropped, image-subtitle use approved without triage.
  Size: minutes. Rerun when subtitle classification or the gate changes.
- C5 holds (HDR, alpha, 6-channel, >25 MiB) with named remedies, no output,
  no re-squeeze (U1 detect, U4 gate). Proof: both test files. Catches:
  hold emitted as output, output over limit approved, remedy text absent.
  Size: minutes. Rerun when probe classification or the gate changes.
- C6 listening review (U1 binding, U4 hold semantics). Proof: both test
  files. Catches: review accepted for wrong revision, partial captions
  releasing the hold, cues past duration accepted. Size: seconds. Rerun
  when review binding or the gate changes.
- C7 caption revision creates new intake revision, prior untouched (U1).
  Proof: optimizer test (map revision change, prior artifacts still on
  disk until stage-swap retires them; the committed prior revision is
  historical). Size: minutes. Rerun when revision or publish logic
  changes.
- C8 project-local binaries, no system fallback (U1). Proof: optimizer
  test renaming the node_modules binary away — fails naming `ffmpeg-static`,
  never spawns a PATH ffmpeg. Size: seconds. Rerun when binary resolution
  changes.
- C9 recorded rendered comparison per output (U1 field, U6 replay).
  Proof: `bun test --isolate
  ./.claude/hooks/tests/video-intake-recordings.test.ts`. Catches:
  judgment missing or unbound to the output, verdict not consulted.
  Size: seconds. Rerun when judgment plumbing changes.
- C10 real runs recorded and replayed (U3 capture, U6 replay, U5 spine).
  Proof: recordings test plus `bun run hooks:selftest`. Catches:
  recording without model/date/revision/capture command, degraded output
  judged acceptable, uncertain role stripped of audio in the recording.
  Size: minutes. Rerun when a model stage's instructions change
  (re-record first) or the replay assertions change.
- C11 spine stage 2 real, stand-in deleted (U5). Proof: `bun run
  hooks:selftest`. Catches: stage 2 still hand-written, stand-in file
  left behind, spine regression. Size: minutes. Rerun when the spine or
  stage 2 changes.

Not a slow-run leaf: no restart boundaries needed. `bun run
hooks:selftest` is the leaf's longest single command (minutes) and the
brief names it for C10/C11.

## Verification (leaf scope only; no added merge checks)

1. `bun install` first — a missing `node_modules` poisons every compiled
   check (2026-10-05 lesson) and ffmpeg resolution is the feature.
2. `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts`
3. `bun test --isolate ./.claude/hooks/tests/validate-video-intake.test.ts`
4. `bun test --isolate ./.claude/hooks/tests/video-intake-recordings.test.ts`
5. `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts`
6. `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts`
7. `bun run hooks:selftest` (authoritative for C7-gate, C10, C11; `--isolate`)
8. `bun run hooks:typecheck`, `bun run skills:typecheck` (new files clean)
9. `bun run contracts:verify` (blueprint/discovery doc edits consistent)

## Implementation notes (2026-10-09)

- U3 moved from wave 1 to wave 2: its consumer needs U1's ffmpeg-static
  dep landed (`bun install --frozen-lockfile` in the consumer). U4/U5 joined
  it there on disjoint paths; U6 stayed last (needs U1 + U3). Wave rule
  preserved: prerequisites landed first.
- Mid-implementation lane fix (33ddb2499): `validate-photo-intake.test.ts`
  approve-path fixtures now seed an empty `video-map.json` — the new sibling
  gate shares the info-gathering condition and refuses without it. Cited
  source: the blueprint step this leaf adds (D13) makes the video optimizer
  run unconditionally, like photos.
- Env quirk observed by two workers: system bun 1.4.2 `bun run` fails when
  the pinned `bun` devDep postinstall was skipped; `node
  node_modules/bun/install.js` then `node_modules/.bin/bun` works. Verified
  pre-existing on base; no leaf change.

## Implementation notes (2026-10-09, check.fix — B-F4/A-F2 handoff)

- Reviewable holds (post-encode: quality judgment missing/unacceptable,
  missing/stale listening review, caption-failure with staged output) retain
  their produced files and record them in `holds[].candidate = {output_path,
  output_hash, captions: [{path, hash}], poster}` so the operator/agent can
  watch or listen to the exact bytes a review binds (refines D10/D3; holds
  keep `{use_id, reason, remedy}`; the gate treats candidate paths as listed
  files and refuses on a candidate hash drift). Pre-encode holds still
  produce no output, per design.
- Conventional judgments dir `.spec/shared/business/media/video-judgments/`
  (`VIDEO_JUDGMENTS_REL`) is the default for `--judgments`/`VIDEO_INTAKE_
  JUDGMENTS`; the orchestrator writes `<use_id>.json` there after the
  rendered comparison, binding `compared.source/output.sha256` (refines D10).
- Blueprints document the executable cycle: run optimizer → judge retained
  candidates → write verdict files → record bound listening reviews into
  `video-uses.json` → rerun (refines D13). Live captures of the changed
  production instructions: none needed — the recorded proof skills are the
  judgment/role instruction artifacts and their instructions are unchanged.

## Open limitations (preserved, not solved here)

- Visual quality itself is model-judged and recorded, not test-proven;
  tests pin recipe settings, mechanical output validity and that a bound
  judgment record exists (design interpretation, kept verbatim).
- ffprobe-static ships ffprobe 4.0.2 (readiness limit): subtitle
  `tags.language` and color fields must be probed from the pinned binary,
  not assumed from upstream docs; any field it cannot surface lands as a
  named hold rather than a guessed pass.
- `video-uses.json` is read but never written by the optimizer; its
  producer is the orchestrator step (recorded model work), so the
  optimizer treats a missing/malformed uses file as "zero declared uses"
  plus one hold per unlisted source — never a silent empty-intake success
  when sources exist.
