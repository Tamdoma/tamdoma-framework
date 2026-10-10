# Design: mockup-video-delivery

## Binding decisions, verbatim

### mockup-delivery/forks/video.md (Video as a supported asset)

#### Taken
Operator 2026-10-06: Round 7 "1a - ... in general videos should be allowed, not just the videos without sound | 2 - ... really good automated process. Same as like images ... | 3 - This depends on what type of video. | 4a |", Round 7b "02 | q2 2a | q3 a |".

Reason (operator): video is a normal site asset, shrunk automatically at intake like photos, with quality kept good for viewing.

- Scope: background and content video, role declared per use by the orchestrator from the brief. Uncertain role never gets the sound-removing recipe.
- Intake step inside info-gathering, same approval rule as photos. Originals untouched. Managed pool media/web/videos/ with map binding use id, source hash, role, audio tracks, recipe version, output hash, poster, captions and text alternative. Project-local ffmpeg/ffprobe declared in package.json and proven, no system fallback.
- Recipes (starting policies, quality decided by an agent-judged rendered comparison with the original): H.264 MP4 yuv420p +faststart, orientation first, max 1920 px wide, never enlarged, never trimmed or cropped, lower source frame rates kept. Background: no audio, max 30 fps, CRF 23 medium. Content: audio AAC 128 kb/s (compatible AAC stream-copied), source fps up to 60, CRF 20 slow. Poster generated if missing with the photo recipe. HDR, high bit depth, alpha and unusual audio hold approval with a named remedy.
- Size (O2): 25 MiB per mockup file (all admitted types, inclusive) end to end.
  - Lens: MOCKUP_MAX_UPLOAD_BYTES 26214400 in workers/api/wrangler.toml:29,63, DEFAULT_MOCKUP_MAX_UPLOAD_BYTES (handlers/mockups.ts:17), stale 10MB comments, docs/api.md:108-110, docs/operations.md:33, openapi.json:1717 (also lists .vtt), tests/unit/v1-mockups.test.ts:43-47 and mockups-roundtrip.test.ts:54.
  - Framework: LENS_MOCKUP_MAX_FILE_BYTES (integrations/lens/shared.ts:579), integrations/lens/README.md:141, design-create-mockup kit/contracts.md:44,75, build/variant-builder.md:84, prep/variant-planner.md:207 allowlist.
  - Tests: accept at 26,214,400 bytes, reject one byte above (framework rejects before network), two max files plus a companion split across batches. Batch bounds 200 files and 50 MiB unchanged. deploy-core.ts:2366 gzip cap untouched.
  - Lens limit deployed and proven before the framework limit rises. Output over 25 MiB holds approval with triage (shorter source or changed requirement). Never re-squeezed to fit.
- Captions (2a): companion WebVTT per content use with language, label, video revision and hash, staged with its video, native `<track kind="captions">`. `.vtt` text/vtt admitted by Lens MOCKUP_CONTENT_TYPES, framework lists, static-http.mjs, selected-artifact inventory and site copier. `.mp4`/`.webm` admitted by framework lists. The single authority is extension-authority.
- Embedded subtitles: text tracks of the explicitly selected language convert to WebVTT. Image-based tracks hold with a request for a companion WebVTT. No OCR.
- Missing captions (3a): no speech-to-text tool. A content video with sound holds approval until a named operator or client listening review, tied to the audio track and video revision, records whether speech or meaningful sound occurs and that supplied captions cover the whole track, including speakers and relevant sounds. The agent checks cue structure, timing and rendered track behavior only. Unknown meaning invokes the ask path.
- Silent meaningful content video: its text alternative is rendered or linked on the page through composition and build, not only recorded.
- A later caption or alternative creates a new intake revision. Existing reviewed bundles stay unchanged, and affected review evidence is invalidated.
- Playback (Q3 by role): background is muted inline loop, autoplay only with motion allowed and on screen, persistent pause, reduced motion shows poster with no automatic video requests, denial keeps poster plus play. Content is poster plus native controls, user-started, sound allowed, preload metadata as a measured hint.
- Proof (4a): automated playback probe per use in local rendered review, role-specific states, denial separate from decode failure, unknowns recorded. No Lens simulation suite.
- Pending pre-handoff proof: real-identity upload of a disposable ~20 MiB MP4 and a .vtt to a disposable Lens project, read-back of bytes, MIME and range response, delete and absence read-back. Proves transport only. Pending proof: ffmpeg provisioning in a project environment.

Foreclosed: decorative-only video; system ffmpeg fallback; trimming or quality reduction to fit limits; 10 MiB bound (O1); external media origin (O3); burned-in captions (2b); speech-to-text drafts (3b); agent judging sound meaning without an audio input route.

Door proofs (A,B): ffmpeg-local passed 2026-10-06 (ffmpeg-static 5.3.0 and ffprobe-static 3.1.0). Lens transport passed 2026-10-07 on the retained Lens Upload Verification project with a 7,733,855-byte MP4 (bytes, video/mp4, 206 Range, delete and absence read back) under the current 10 MiB production limit. The ~20 MiB MP4 and .vtt part runs as Lens leaf mockup-limits-and-types criterion 5 after its deploy, and LENS_MOCKUP_TYPES_REVISION is set only after it passes.

### mockup-delivery/forks/bundle.md (Mockup asset bundle)

#### Taken
Operator 2026-10-06: "1a | 2a | 3 -  These need to be shrunk automatically by a process. Turn to webp, max reduce to acceptable quality level (whatever the standard is), reduce to max 1920px width if bigger. In fact, this needs to be done as a subphase of the info gathering phase, not in this phase. |"

Reason (operator): photo shrinking is automatic and belongs to intake, not to mockups.

Final shape: slots/bundle-final-shape.md, revised as slots/bundle-final-shape-r2.md after B checks slots/bundle-final-check-B.md (F1-F10) and slots/bundle-final-check-r2-B.md (F11-F13), all accepted as binding.

- Q1-1a: each mockup delivery folder is self-contained (photos under its own assets/, prefix-safe relative URLs), with a source-to-delivery provenance map. Review, refine and publish use the delivery copy. Both assemblers, the inline page flow and SKILL.md:206 drop the "src resolves under media_path" rule.
- Q2-2a: mockup prep stages the declared photo pool before parallel builds (blueprint and Direct mode); workers write delivery paths and never write binaries.
- Q3 photo optimization in intake: an automatic step inside `info-gathering` before its checkpoint approval, in the four blueprints with that phase. Approval refuses without a current complete optimization result. One optimizer script with a narrow write entry in business-write-gate.ts (output tree and map only).
  - Originals stay untouched in media/photos/. Managed output tree `.spec/shared/business/media/web/photos/` holds exactly the current eligible set (retired derivatives removed) plus logos copied byte-for-byte; downstream media_path points there. Map at media/web/photo-map.json (source path/hash, recipe version, output path/hash, oriented dimensions, bytes). Deterministic unique output names per source path. README mappings and filename references resolve through the map. Generated files are never read as originals.
  - Current = exact source membership + source hash + recipe version + verified output hash. Outputs and map publish as one completed revision; failed work never satisfies approval.
  - Recipe: EXIF orientation first; cap width 1920 px after orientation, never upscale; WebP quality 80 (sharp default, index.d.ts:1421), alphaQuality 100, sRGB, metadata stripped. sharp added to package.json. Leaf tests cover transparency, CMYK and 16-bit inputs.
  - Inputs jpg, jpeg, png, tif, tiff, webp, avif. HEIC, animated images and multipage TIFF are not converted. Unsupported uploads hold approval and go through accepted-residue triage: the orchestrator names each file and the fix (export as JPEG), the operator answers fix or proceed without it. A pool of only unsupported files is never an empty-intake success.
- Mockups receive optimized bytes; no mockup-time resizing. The Lens per-file size check stays a mechanical pre-review check.
- A later pool rerun never changes an existing mockup bundle. The site build carries the reviewed derivative through a bundle-to-build adapter keyed by derivative path/hash, never re-resolving to the current pool file. Satellite keeps its own photo contract and is out of scope.

Foreclosed: outside media root with mount maps (1b); post-build path rewriting (2b); stop-and-ask for oversize photos (3a); mockup-time resizing; in-place replacement of originals.

### mockup-delivery/forks/extension-authority.md (One allowed-extension list)

#### Taken
Operator 2026-10-06: "1a | 2a | 3a |"

Reason (operator): one real list owned by Lens, offline design that always behaves the same, and no half-uploaded mockups.

- Lens MOCKUP_CONTENT_TYPES owns mockup extension-to-MIME admission. Framework holds one .ts copy recording its Lens source revision. Upload pre-validation (integrations/lens/shared.ts:576-581), mockup MIME maps (static-http.mjs:12-19, verify-variant-parity.ts:37-42), review-variants.mjs generic admission and producer prose (contracts.md:44,75, variant-planner.md:207, variant-builder.md:84, integrations/lens/README.md:141) read it or point to it. The review-variants .ttf/.otf/.eot ban (review-variants.mjs:46) is replaced by the shared rule. Font gate (check-font-delivery.ts:35, .otf refusal variant-planner.md:209) and photo copier (media-asset-preparation.md:142-149) keep their domain rules.
- Release check compares the copy's extension/MIME content with Lens at its recorded revision, fetched explicitly (never a neighboring checkout). Comparison is semantic, not order or prose.
- Lens /v1/schema adds the type map and effective limits (per-file from env exactly as upload resolves it, batch constants), keeping existing fields. Doctor and the upload command check the live Lens supports the copy's types and limits before any upload or prune. Extra Lens types or larger limits are compatible and never widen framework production. Insufficient support names the missing item and says deploy Lens first. A failed, denied or malformed discovery names URL, status and response, leaves support unknown and asks to repair access. No stale fallback. Lens validator stays final and a failed upload never prunes.
- Lens openapi prose enumeration (openapi.json:1717, docs/api.md) points to the generated set.
- Pending pre-handoff proofs: discovery access with the real consumer identity (production /v1/schema returned 403 on 2026-10-06); release-check source fetch with the release identity.

Foreclosed: framework-owned list (1b); per-list patching (1c); shared package (2b); live fetch for local work (2c); upload-and-let-Lens-reject (3b).

Door proofs (A,B): schema-discovery passed 2026-10-06 through bun run integration lens doctor with LENS_PROJECT_API_KEY_PROD. The earlier 403 came from an unauthenticated call. release-fetch passed 2026-10-06 with the operator gh identity at Lens 84f6433a3.

Exclusions from these decisions:
- video: intake (role recording, recipes, holds, captions intake, listening review) belongs to video-intake-optimizer. Lens limits and types belong to mockup-limits-and-types. Framework type list and size constant belong to mockup-type-authority. This leaf owns the typed group, playback by role, native captions, rendered text alternative and the playback probe.
- bundle: photo staging and the adapter itself belong to mockup-asset-bundle. This leaf adds the video group to them.
- extension-authority: this leaf only reads the type copy through mockup-type-authority's module.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Playback is browser behavior. Criteria 2-4 are accepted in consumer-local Playwright (headless Chromium, trace on, no video) with real small MP4 and WebVTT fixtures generated by the project-local ffmpeg (A,B). The Taken's playback probe (criterion 5) stays the product probe in the local rendered review on blepsis page-measure, recorded as its own stage. Smaller checks would miss autoplay, reduced-motion and caption rendering.
- Never mock auth: criterion 6 runs with the real project key `LENS_PROJECT_API_KEY_PROD` from the framework .env on the retained Lens Upload Verification project, after an empty-list preflight. It deletes each recorded written path by exact path and reads back absence (A,B).
- Model-judged parts: none. The probe records states, and unknowns stay unknown.
- Model stage (A,B): this leaf changes the mockup builder and assembler playback instructions. It records one real builder and assembler run with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Property: the builder writes role-correct playback markup and a video group, never `images[]`. Replay: the recording is replayed in the blocking selftest through the real staging, inventory and adapter. A later change to the builder or assembler instructions triggers re-recording. Recordings are never hand-patched.
- Negative cases kept: corrupted MP4 (consequence: decode failure reported as autoplay denial), reduced motion (consequence: unwanted data and motion for users who asked for none).
- Chain: the adapter's video group is site-media-publisher's input. This leaf owns the group shape and the video group stage of the media spine (the media chain spine below) (A,B).
- Cross-repo gate: readiness input LENS_MOCKUP_TYPES_REVISION keeps this leaf from dispatch until Lens serves .vtt and accepts 25 MiB.

## Leaf architecture
Owned surfaces:
- Video group type `{use_id, role, video: {path, hash}, poster: {path, hash}, captions: [{path, hash, srclang, label}], text_alternative?}` in the selected-artifact inventory, composition schema and adapter.
- Mockup builder and assembler playback markup per role (design-create-mockup build subroutines) and the matching Astro component markup in the build adapter path.
- Playback probe in the local rendered review (`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md`) through the existing blepsis page-measure helpers, separate from motion probes.
- Staging of video groups in mockup prep, extending mockup-asset-bundle's provenance map.

Exclusions: intake (video-intake-optimizer), public site copy (site-media-publisher), type list (mockup-type-authority), motion probes (motion-coverage-probes).

Dependencies: video-intake-optimizer, mockup-asset-bundle, mockup-type-authority. Readiness input LENS_MOCKUP_TYPES_REVISION.

## Media chain spine (A,B, G1 review F6)

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`. The first stage-owning leaf to merge creates it. Each later stage-owning leaf adds its stage and deletes the stand-in its stage replaces.

Model stages replay recorded real runs. Each recording is made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Each recording carries source, revision, date and capture command. A leaf that changes a model stage's instructions re-records that stage. Recordings are never hand-patched.

| Stage | Owner leaf | Runs as |
|---|---|---|
| 1. Photo intake: supplied originals to the managed pool and its map | photo-intake-optimizer | real |
| 2. Video intake: role per use, project-local ffmpeg encode, map entry, listening-review record | video-intake-optimizer | real ffmpeg. The quality judgment replays a recorded real run. |
| 3. Assignment: composition slot audit, then slot checker and assignment manifest | image-slot-assignment | Compose and audit replay recorded real runs. The slot checker and manifest run real. |
| 4. Mockup bundle: builder and assembler, then delivery folders and the build adapter | mockup-asset-bundle | Builder and assembler replay a recorded real walk. Prep staging, provenance map, bundle and adapter run real. |
| 5. Video group: builder output for video uses, then the typed video group through staging and the adapter | mockup-video-delivery | Builder replays a recorded real run. The extension of staging and the adapter runs real. |
| 6. Site publisher: assignment manifest and pool to `public/`, then a fixture Astro build that consumes the URLs | site-media-publisher | real |

Until a stage lands, a committed fixture in the owner's output format stands in and is labelled hand-written.

Rule owners:
- photo-intake-optimizer owns the photo recipe and the pool map format.
- video-intake-optimizer owns the video roles, recipes, map fields and the listening-review rule.
- image-slot-assignment owns the slot audit and the assignment manifest.
- mockup-asset-bundle owns the delivery folder layout and the build adapter interface.
- mockup-video-delivery owns the typed video group in staging and the adapter.
- site-media-publisher owns publishing to `public/`. A newer pool revision never substitutes for the manifest's.
