# Design: mockup-type-authority

## Binding decisions, verbatim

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

Exclusions from these decisions:
- extension-authority: the Lens `/v1/schema` additions and Lens openapi and docs belong to Lens leaf mockup-limits-and-types. Font gate and photo copier domain rules stay unchanged here.
- video: only the framework part of "Size (O2)" (the 25 MiB constant and its prose and tests) and the framework type admissions under "Captions (2a)" apply. Intake recipes belong to video-intake-optimizer, delivery and playback to mockup-video-delivery, Lens values to mockup-limits-and-types.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Never mock auth: live doctor (criterion 5) runs with the real project key `LENS_PROJECT_API_KEY_PROD` of Lens Upload Verification from the framework .env, consumed only inside the run process (A,B). The door proof of 2026-10-06 passed doctor with this key.
- Chain: Lens `/v1/schema` is an outside stage. Negative cases (criterion 6) replay recorded responses captured from one real call, with source, date and capture command recorded, never hand-patched. Criterion 5 is the one real call through the consumer.
- The release check's network fetch is an outside call. Its own test replays a recorded fetch result, and the real fetch is proven by the pre-handoff proof (passed 2026-10-06 with the operator gh identity) and one live run in this leaf.
- Writer and checker share one rule: every consumer imports the one copy. Prose points at it rather than listing types.
- Negative cases kept: refused file uploads nothing (consequence: half-uploaded mockup), denied discovery (consequence: stale support claimed).
- No Lens write (A,B): criterion 7 refuses before the network, so this leaf needs no write grant, retained project or partner key. Its live calls are doctor and the release fetch, both read-only.

## Leaf architecture
Owned surfaces:
- Type copy module under `integrations/lens/` exporting `LENS_MOCKUP_CONTENT_TYPES` (extension to MIME), `LENS_MOCKUP_TYPES_SOURCE_REVISION`, and `LENS_MOCKUP_MAX_FILE_BYTES = 26214400`.
- Consumers: `integrations/lens/shared.ts:576-581,659-666`, `.claude/skills/_shared/libraries/static-http.mjs:12-19`, `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:37-42`, `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (including :46), prose in `.claude/skills/design-create-mockup/kit/contracts.md:44,75`, `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md:207`, `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md:84`, `integrations/lens/README.md:141`.
- Release check script fetching `packages/shared/src/mockupPath.ts` from Tamdoma's Lens repo at the recorded revision through the GitHub API (`gh api repos/<lens repo>/contents/packages/shared/src/mockupPath.ts?ref=<sha>`), parsing the map and comparing pairs as a set. It runs at release, not in offline blocking checks.
- Live support check in `integrations/lens/commands/doctor.ts` and `upload.ts`, reading `/v1/schema` fields `mockupContentTypes` and `limits.mockupMaxFileBytes` as named by mockup-limits-and-types.

Exclusions: Lens server values and discovery (mockup-limits-and-types), font gate and photo copier rules, video delivery (mockup-video-delivery).

Dependencies: none in this repo. Cross-repo prerequisite through readiness input LENS_MOCKUP_TYPES_REVISION (Lens leaf mockup-limits-and-types deployed).
