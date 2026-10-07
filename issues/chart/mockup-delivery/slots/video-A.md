# video: A view (framework HEAD 09f8b8047, Lens repo, read 2026-10-06)

Evidence
- Lens server already serves video: MOCKUP_CONTENT_TYPES has .mp4 video/mp4 and .webm video/webm (lens packages/shared/src/mockupPath.ts:5-23), shared by API validation and Mockups Worker serving.
- Framework refuses it: LENS_MOCKUP_EXTENSIONS (integrations/lens/shared.ts:576-578) lacks mp4/webm; mockup contract lists (kit/contracts.md:44, variant-planner.md:207, variant-builder.md:84) lack it. #129 claim that the contract allows mp4 is false at HEAD.
- Per-file limit 10 MiB both sides (shared.ts:579; lens mockups.ts:17). Stopsol hero.mp4 was 1.7 MB with a poster jpg.
- Motion contract already requires content visible under prefers-reduced-motion (contracts.md:47).
- ffmpeg/ffprobe exist on this machine (/usr/bin) but not as a project dependency; photos use sharp per bundle Taken.

Q1 support
- 1a (recommended) Support video end to end: mp4 (H.264) as the delivered format, optional webm; poster image required; autoplay muted loop playsinline; under reduced motion no autoplay, poster shown. Review checks the video file loads and the poster renders; coverage treats a video slot as media with a poster image.
- 1b Refuse video at the producer with a clear message. Cost: normal hero videos impossible; Stopsol's chosen design needs one.
Q2 intake optimization (parallel to photos)
- 2a (recommended) Same info-gathering step converts videos: H.264 MP4, max 1920 px width, audio stripped for background use, web faststart, quality-based encoding sized under the Lens per-file limit, poster frame extracted to WebP via the photo recipe. Tool: ffmpeg as a declared project dependency (e.g. an npm static ffmpeg package) so it is recorded in package.json.
- 2b Accept videos as supplied, only check size and format; oversize stops for the operator.
Pitfalls: large originals; audio autoplay blocked by browsers; missing poster shows blank; reduced-motion users.
