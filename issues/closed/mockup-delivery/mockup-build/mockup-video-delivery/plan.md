# Plan: mockup-video-delivery

Mode: direct synthesis (`debate: "no"`; no positions or rebuttals exist).
Brief and design agree; no conflict to record.

All three `blocked-by` leaves are merged into this worktree and verified live:
`integrations/lens/mockup-types.ts` (`.mp4` `video/mp4`, `.webm`, `.vtt`
`text/vtt`, `LENS_MOCKUP_MAX_FILE_BYTES = 26214400`),
`.claude/skills/_shared/scripts/video-intake-optimizer.ts`
(`runVideoIntake`, `VideoMap`, `MANAGED_VIDEOS_REL`, `VIDEO_MAP_REL`,
`VIDEO_USES_REL`), `.claude/skills/_shared/scripts/mockup-bundle.ts`
(`stageMockupBundle`, `resolveReviewedBundle`, `BundleFileEntry.kind: string`),
`.claude/hooks/validation/validate-video-intake.ts`, and spine stages 1-4 real
in `.claude/hooks/tests/media-intake-spine.test.ts` with
`stage-5-video-group.standin.json` owned by this leaf.

Credentials: `akrogon status mockup-video-delivery` prints no `Missing:`
lines; `LENS_MOCKUP_TYPES_REVISION`, `LENS_PROJECT_API_KEY_PROD` and
`LENS_PROJECT_ID_PROD` are satisfied in the holder `.env`. No human-only
blocker. Criterion 6's live run executes under the recorded grant
(readiness.yaml `grants[0]`): list-empty preflight, upload, served GETs
including Range, and per-path DELETE on the retained Lens Upload Verification
project only; credential values stay inside the run process.

## Read-first paths

- `.claude/skills/_shared/scripts/mockup-bundle.ts` (staging + adapter this
  leaf extends; provenance shape, currency bar, `MOCKUP_BUNDLE_DERIVATIVE_MISSING`)
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (`VideoMap`,
  use entries: `output_path`, `poster`, `captions[]`, `text_alternative`, `role`)
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (`MANAGED_*_REL`
  conventions) and `.claude/hooks/validation/validate-video-intake.ts`
  (video-map staleness fields to mirror)
- `.claude/skills/_shared/scripts/mockup-dependencies.ts` +
  `active-set.ts:167` (`selectedArtifactDeps`: `src|href|poster|action` +
  `srcset` already cover `<video src>`, `<source src>`, `<track src>`,
  `poster=` — the inventory needs tests, not a new scanner)
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`
  (Step 10.5 staging, `media_context`), `prep/page-planner.md` (Step 5.5),
  `phases/whole-skill-page-mockups.md` (Step 5.5, media rules)
- `.claude/skills/design-create-mockup/subroutines/build/{variant-builder.md,
  page-builder.md}` (asset markup rules, reduced-motion rule) and
  `finalize/{variant-assembler.md,page-assembler.md}` (photo path-correctness
  checks to mirror for video)
- `.claude/skills/design-create-compositions/kit/contracts.md` (`images[]`
  rule :80,:348) + `subroutines/finalize/composition-validator.md`
  (Gate 3/4 rules :135-136)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs`
  (probe pattern), `kit/scripts/review-variants.mjs:204-217` (probe wiring),
  `kit/scripts/check-review-summary.ts` (optional `probe` field pattern),
  `subroutines/phases/rendered-variant-review.md` (Step 1.5)
- `.claude/skills/_shared/libraries/{static-http.mjs,page-measure.mjs}`
  (`serveStatic` request log, `emulate_media` reduced-motion)
- `.claude/workflow/scripts/record-mockup-bundle.ts` + `lib/session-trace.ts`
  + `lib/context-acceptance-consumer.ts` (recording idiom, consumer)
- `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs` (Playwright idiom,
  env contract, request capture)
- `.claude/hooks/tests/media-intake-spine.test.ts` (stage-4 real chain to
  mirror; STANDINS :82-85)
- `integrations/lens/commands/upload.ts` + `integrations/lens/shared.ts`
  (`lensProvisioningRequestJson`, `lensRequestMultipart`,
  `lensProjectRoute`) for the live proof
- `learnings/LESSONS.md`: 2026-10-05 leaf-worktree-needs-bun-install,
  2026-09-13 bun-test-path-needs-dot-slash, 2026-10-08
  manifest-determinism-rewrites-checksums, 2026-10-08
  bun-test-isolate-zombie-stall, 2026-09-18 playwright-test-shim-package

## Decisions

- D1 typed group shape. `assets/provenance.json` gains `video_groups[]`:
  `{use_id, role, video: {delivered_path, source_path, hash}, poster:
  {delivered_path, source_path, hash}, captions: [{delivered_path,
  source_path, hash, srclang, label}], text_alternative?}`. Every group
  member also appears in `files[]` with `kind` `video` | `video-poster` |
  `video-caption`, so the file inventory stays complete and hash-bound.
  `resolveReviewedBundle` returns `{files, video_groups}`; group members are
  verified by the same hash check and raise `MOCKUP_BUNDLE_DERIVATIVE_MISSING`
  naming the delivered_path. `kind` stays `string` (bundle leaf D3); this
  leaf introduces the three new kind values.
- D2 staging. `stageMockupBundle` stages `video-map.json` `uses[]` after the
  photo pass: each use's `output_path`, `poster` and `captions[].path` copy
  into `assets/videos/` preserving the managed-tree subfolder shape (same
  rule as `assets/photos/`). Video-map currency mirrors
  `validate-video-intake.ts` staleness fields (recipe_version, use
  membership, source/output/caption hashes, unlisted files); a stale map
  triggers one `runVideoIntake` CLI rerun (same mechanism as the photo
  optimizer), and a still-stale result fails staging. `holds[]` produce no
  staged bytes — the info-gathering approval gate (D11 of the intake leaf)
  already refuses mockup work on unresolved holds. Absent `video-map.json`
  means a photo-only project: `video_groups: []`, no optimizer run.
- D3 composition key `videos[]`. `design-create-compositions` contract and
  `composition-validator.md` Gate 4 gain: `videos` is an array of `{slot:
  string, use_id: string}`, unique slots per section, `use_id` a declared
  video-uses identifier (identifier, not a path — no Gate-3 rule). Video
  never enters `images[]`. `image-slot-assignment.ts` is untouched: it reads
  `images[]` only and video binding is by `use_id`, not pool pick. The
  selected-artifact inventory is covered by the existing dependency scanner
  (D6 tests).
- D4 playback markup contract. New
  `.claude/skills/design-create-mockup/kit/video-playback.md` is the single
  contract builders emit and checkers/probes assert. Every use carries
  `data-video-role="background|content"` and `data-use-id`.
  - background: `<video muted playsinline loop preload="none"
    poster="assets/videos/...">` with deferred source (`data-src`, bound only
    after IntersectionObserver reports the element on screen AND
    `matchMedia('(prefers-reduced-motion: reduce)')` does not match), a
    persistent visitor pause surviving scroll re-entry, and autoplay denial
    keeping the poster plus a play control. Reduced motion never binds the
    source, so no video request fires.
  - content: `<video controls preload="metadata" poster>` plus one
    `<track kind="captions" srclang label>` per group caption; user-started
    with sound; never autoplays.
  - `uncertain` role renders as content (never the sound-removing markup).
  - silent meaningful content video (`text_alternative` present and
    `audio_tracks === 0`) renders the alternative inline or a visible link.
  `variant-builder.md`, `page-builder.md` and `whole-skill-page-mockups.md`
  gain the emission rules; `variant-assembler.md`, `page-assembler.md` gain
  checklist rows mirroring the photo path-correctness rows: every
  `video/source/track/poster` reference resolves inside the folder and
  matches a `video_groups` member, role markup matches D4, no video is
  declared through `images[]`.
- D5 playback probe. New
  `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs`
  mirrors `motion-probe.mjs` (blepsis `page-measure` helpers + `serveStatic`
  request log; statuses only, no verdicts). Map `playback-probe-map-v1`:
  `{artifact, items: [{use_id, role, selector}]}`. Record
  `playback-probe-v1` per use: background — `muted`, `inline`,
  `autoplayed_on_screen`, `paused_persists_after_scroll`,
  `reduced_motion: {video_requests, poster_visible}` (recorded via a second
  `emulate_media reduced-motion` pass over the server request log),
  `autoplay_denied` vs `decode_failure` distinguished by the `play()`
  rejection name (`NotAllowedError`) versus `video.error`/`MediaError`;
  content — `no_autoplay`, `plays_with_sound` (`muted === false` and
  `currentTime` advances after a user start), `seeked`, `caption_cues`
  (loaded cue count and one active cue observed). Unknown stays `unknown`.
  A corrupted-MP4 item records `decode_failure`, proving the split.
- D6 rendered review wiring. `review-variants.mjs` gains a playback-probe
  stage beside the motion probe (`playback-probe-map-<stem>.json` authored in
  `--out` → `runPlaybackProbe` → `variant-NN-playback.json`), field
  `playback_probe` in the result JSON. `check-review-summary.ts` gains
  `playback_probe?: string | null` (same optional rule as `probe`).
  `rendered-variant-review.md` gains a Step 1.6 (author the map when markup
  carries `data-video-role`; a present video with no map is treated like
  `PLAN_REQUIREMENTS_MISSING`, never vacuous pass) and P1 rows for failed
  required role states; probe `unknown` items are judged, named in findings.
- D7 real-run recording (criterion 8). New
  `.claude/workflow/scripts/record-mockup-video.ts` mirrors
  `record-mockup-bundle.ts`: rebuild the trusted consumer from HEAD
  (`--no-rebuild` supported), generate fixture MP4s with the project ffmpeg
  (one content with a sine audio track plus a `.vtt`, one background silent),
  declare `video-uses.json` (roles background and content, the content use
  carrying a bound listening review), run `runVideoIntake` real, then
  dispatch `design-create-mockup` prep/build/finalize via `launchSkillSession`
  (`skipPermissions: false`, Sonnet 5.5 parent pin, per-skill frontmatter
  child pin via `skillPin`). Property asserted per dispatch: role-correct D4
  markup in the produced HTML, `<track>` srcs resolving to staged
  `video_groups` paths, video uses absent from `images[]`, zero binary
  Write/Edit in worker lanes. Committed under
  `.claude/hooks/tests/fixtures/mockup-video/`: session.json + transcripts,
  the produced delivery folder(s), the seeded pool/map snapshot, walk.json
  and a README carrying model, date, source revision and capture command.
  Recordings are never hand-patched; an instruction change re-records.
- D8 Playwright acceptance (criteria 2-4). New
  `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` serves the
  committed recorded delivery via `serveStatic` under consumer-local
  Playwright (`trace: 'on'`, `video: 'off'`, request capture via
  `page.on('response')` + the server log). Asserts: background autoplays
  muted inline on screen; a user pause persists across scroll; under
  `page.emulateMedia({reducedMotion: 'reduce'})` the poster shows and zero
  video requests fire; autoplay denial (chromium context with
  `--autoplay-policy=user-gesture-required`) keeps poster plus play control;
  content video does not autoplay, plays with sound after user start, seeks,
  exposes non-empty `textTracks[0].cues`; the text-alternative use renders
  its alternative or a visible link. Env contract mirrors the bundle spec
  (`MOCKUP_VIDEO_PROOF_DIR`, `MOCKUP_VIDEO_WALK_JSON`).
- D9 Lens live proof (criterion 6). New
  `integrations/lens/scripts/prove-mockup-video.ts` run as
  `bun --env-file=<framework-root>/.env integrations/lens/scripts/prove-mockup-video.ts <bundle-dir>`:
  preflight `GET /v1/projects/<id>/mockups` must list 0 files (non-empty →
  stop, name the leftover); multipart-upload the staged fixture bundle via
  `lensRequestMultipart`; GET the served MP4 under
  `https://mockups.tamdoma.ai/lens-upload-verification/` asserting
  `video/mp4` and a byte-identical body, then `Range: bytes=0-1023`
  asserting 206; GET the `.vtt` asserting `text/vtt`; DELETE every recorded
  written path; re-list asserting 0 and GET each served URL asserting 404.
  Prints paths, statuses and hashes only, never env values. A failed run
  still deletes recorded paths before reporting (grant cleanup rule).
- D10 spine stage 5 (criterion 9). `media-intake-spine.test.ts` deletes the
  stage-5 STANDINS entry and the stand-in fixture, and gains the real stage:
  replay the committed D7 builder session (dispatch id, `checkChildTier`,
  markup assertions, no worker binary writes), then run the real chain —
  committed video-map snapshot feeds `stageMockupBundle` over a temp
  spec root, `resolveReviewedBundle` returns `video_groups` with verified
  hashes, and the recorded pages' video references resolve to staged
  `delivered_path`s (reusing the stage-4 `pageAssetRefs` check).
- D11 dependency order only where real: recording (U5) needs the landed
  staging extension (U1) and markup instructions (U3); the spec (U6) and
  spine stage (U7) need the committed recording; the Lens proof (U8) needs
  U1's staging only.

## Units and waves

### Wave 1 (disjoint owned paths, no shared resource, no prerequisites)

- U1 staging + adapter + inventory. Owns
  `.claude/skills/_shared/scripts/mockup-bundle.ts` (D1/D2 hunks only),
  `.claude/hooks/tests/mockup-bundle.test.ts` (video cases), and a
  `selectedArtifactDeps` video-members case in its existing test
  (`.claude/hooks/tests/` file verified at write time; own the exact file
  only). Proves C1. Shared test resource: none.
- U2 composition video key. Owns
  `.claude/skills/design-create-compositions/kit/contracts.md` and
  `subroutines/finalize/composition-validator.md` (D3 rules) plus the
  canonical-coherence fixtures it adds (positive `videos[]`, negative
  duplicate-slot, negative `use_id`-in-`images[]` drift covered by asserting
  video absent from `images` fixtures). Proves the composition leg of C1.
  Shared test resource: none.
- U3 markup contract + builder/assembler instructions. Owns
  `kit/video-playback.md` (new, D4), `kit/contracts.md`,
  `subroutines/build/{variant-builder.md,page-builder.md}`,
  `subroutines/finalize/{variant-assembler.md,page-assembler.md}`,
  `subroutines/prep/{variant-planner.md,page-planner.md}` (Step text noting
  video staging through the same call),
  `subroutines/phases/whole-skill-page-mockups.md`, and the matching
  `dev-build-astro` pointer line (`media-asset-integration.md` names the
  adapter `video_groups` + D4 contract for component markup). Proves the
  markup leg of C2-C4 (asserted live by U5/U6). Shared test resource: none.

### Wave 2 (each needs U1 and/or U3 landed; mutually disjoint)

- U4 playback probe + review wiring. Owns `playback-probe.mjs` (new),
  `review-variants.mjs` (D6 stage), `check-review-summary.ts` (D6 field),
  `rendered-variant-review.md` (Step 1.6 + P1 rows), the review kit
  self-test cases in `review-variants.mjs --self-test`, and
  `.claude/hooks/tests/fixtures/` or the kit's
  `test/variant-review-fixtures/` additions (generated MP4/WebVTT + the
  deliberately corrupted MP4). Proves C5 and the probe leg of C2-C4. Shared
  test resource: none (own loopback server per run). Needs: U3 (markup
  contract the probe asserts).
- U5 recording capture. Owns `record-mockup-bundle.ts`-sibling
  `.claude/workflow/scripts/record-mockup-video.ts` (new) and
  `.claude/hooks/tests/fixtures/mockup-video/` (new: sessions, delivery,
  pool snapshot, README). Proves C8 capture. Needs: U1 (staging), U3
  (instructions). Shared test resource: the trusted consumer
  `.temp/proof-34b/consumer` (mutex in `createAcceptanceConsumer`; rebuild
  from HEAD requires the W1 changes committed).
- U8 Lens live proof. Owns
  `integrations/lens/scripts/prove-mockup-video.ts` (new) and its one live
  run evidence note appended to `readiness.yaml` `proofs`. Proves C6.
  Needs: U1 (a staged bundle containing .mp4/.webp/.vtt). Shared test
  resource: Lens Upload Verification project — one live run at a time;
  preflight 0-files check enforces it.

### Wave 3 (needs U5's committed recording)

- U6 Playwright acceptance. Owns
  `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` (new) and
  evidence output under `.claude/hooks/tests/fixtures/mockup-video/e2e/`.
  Proves C2-C4 (browser acceptance leg) and C7. Needs: U5.
- U7 spine stage 5. Owns `.claude/hooks/tests/media-intake-spine.test.ts`
  (D10 edits), deletes
  `.claude/hooks/tests/fixtures/media-intake/stage-5-video-group.standin.json`.
  Proves C9 and replays C8. Needs: U1, U5.

## Docs affected

- `.claude/skills/design-create-mockup/kit/video-playback.md` — new role
  markup contract (D4).
- `.claude/skills/design-create-mockup/kit/contracts.md` — video group row
  beside the photo rules.
- `.claude/skills/design-create-mockup/subroutines/prep/{variant-planner,
  page-planner}.md` — staging step text names staged video files +
  `video_groups`.
- `.claude/skills/design-create-mockup/subroutines/build/{variant-builder,
  page-builder}.md`, `subroutines/phases/whole-skill-page-mockups.md` —
  video emission rules by role.
- `.claude/skills/design-create-mockup/subroutines/finalize/{variant-
  assembler,page-assembler}.md` — video path-correctness and role-markup
  checklist rows.
- `.claude/skills/design-create-mockup/SKILL.md` — one rule row pointing at
  `kit/video-playback.md`.
- `.claude/skills/design-create-compositions/kit/contracts.md` +
  `subroutines/finalize/composition-validator.md` — `videos[]` structure
  rule (D3).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/
  rendered-variant-review.md` — Step 1.6 playback probe + P1 rows (D6).
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
  — pointer: video groups consume the adapter `video_groups` with D4 markup.
- Human docs: none affected.

## Acceptance criteria (brief order; each maps to its proof)

- C1 staging + group typing (U1, U2). Proof: `bun test --isolate
  ./.claude/hooks/tests/mockup-bundle.test.ts`. Catches: video/poster/vtt
  not staged or hashed, group absent from adapter, video filed as image.
  Size: seconds. Rerun when staging, provenance or the adapter changes.
- C2 background behavior (U4, U6). Proof: `npx playwright test
  .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` +
  `review-variants.mjs --self-test` playback cases. Catches: eager video
  request under reduced motion, autoplay without on-screen/motion, pause
  not persisting, denial dropping the poster. Size: minutes. Rerun when D4
  markup or the probe changes.
- C3 content behavior (U4, U6). Proof: same spec. Catches: autoplay, muted
  playback, no controls, seek failure, missing `<track>` cues. Size:
  minutes. Rerun as C2.
- C4 text alternative (U6). Proof: same spec (alternative rendered or
  visible link). Catches: alternative dropped. Size: minutes. Rerun as C2.
- C5 probe records + denial/decode split (U4). Proof:
  `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs
  --self-test` playback cases. Catches: decode failure reported as denial,
  unknown silently passed. Size: minutes. Rerun when the probe changes.
- C6 Lens live (U8). Proof: `bun --env-file=<root>/.env
  integrations/lens/scripts/prove-mockup-video.ts <bundle-dir>` output +
  `readiness.yaml` proof record. Catches: wrong MIME, Range unsupported,
  path left behind. Size: minutes. Rerun before merge or when the adapter
  output changes.
- C7 Playwright acceptance (U6). Proof: the spec run with trace evidence.
  Catches: any C2-C4 regression in a real browser. Size: minutes. Rerun
  when markup or fixtures change.
- C8 recorded real run (U5, replayed by U7). Proof: `bun test --isolate
  ./.claude/hooks/tests/media-intake-spine.test.ts` stage-5 assertions +
  fixture README. Catches: missing model/date/revision/command, hand-
  patched evidence, `images[]` carry. Size: minutes. Rerun when builder
  instructions change (re-record first).
- C9 spine stage 5 real, stand-in deleted (U7). Proof: `bun run
  hooks:selftest`. Catches: stand-in left behind, stubbed stage. Size:
  minutes. Rerun when the spine or stage 5 changes.

Not a slow-run leaf; `bun run hooks:selftest` is the longest command
(minutes) and the brief names it for C8/C9. Restart boundary: the D7
recording script is resumable via `--no-rebuild` (consumer rebuild is the
long step); the D9 live run is idempotent after a 0-files preflight.

## Verification (leaf scope only)

1. `bun install` first (2026-10-05 lesson; ffmpeg-static resolution depends on it).
2. `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts`
3. `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts`
4. `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test`
5. `bun .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
6. `npx playwright test .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs --trace=on` (C2-C4, C7)
7. `bun --env-file=<root>/.env integrations/lens/scripts/prove-mockup-video.ts <staged fixture dir>` (C6, once, recorded in readiness proofs)
8. `bun run hooks:selftest` (C8/C9 authoritative)
9. `bun run hooks:typecheck`, `bun run skills:typecheck`, `bun run contracts:verify` (new files and doc edits clean)

## Open limitations (preserved)

- Browser acceptance runs live at proof time; the selftest replays
  committed recordings and markup assertions, not a browser (same
  limitation the bundle leaf recorded).
- "Sound allowed" is `muted === false` plus playback progress; audible
  output is not measured in headless Chromium.
- The probe records statuses; required-state failures are judged P1 in the
  rendered review, and `unknown` stays unknown.
