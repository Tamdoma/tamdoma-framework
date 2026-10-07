# video merged round (A + B)

Sources: slots/video-A.md, slots/video-B.md. Framework HEAD 09f8b8047, Lens HEAD 84f6433a3, read 2026-10-06.

Evidence (A,B): Lens already accepts and serves .mp4/.webm with correct MIME and byte ranges (lens mockupPath.ts:18-19; mockups worker index.ts:245-263). Framework refuses: LENS_MOCKUP_EXTENSIONS (shared.ts:576-578), mockup contract lists (contracts.md:44, variant-planner.md:207, variant-builder.md:84), site copier images only (media-asset-preparation.md:142-149). 10 MiB per file. Review measures CSS motion and network, not video playback (page-measure.mjs:33-41, 92-107). Build image wiring defines images only (image-prop-wiring.md:45, 58-61, 132-140). ffmpeg/ffprobe n9.0.2 on this machine at /usr/bin, not a project dependency (B probe).

## Q1 · Support video?
- 1a (recommended, A,B) Support decorative, silent hero/background video end to end: intake, mockup bundle, review, Lens, site build. Poster required. Audio, editorial video, streaming and third-party embeds are refused explicitly (B scope).
- 1b (A,B) Refuse video at planning and admission with a clear message.

## Q2 · Optimize video automatically in intake like photos?
- 2a (recommended, A,B) Same info-gathering step, before approval: originals kept; one MP4 (H.264, yuv420p, no audio, width max 1920 never enlarged, max 30 fps, CRF 23 medium preset, +faststart); poster generated if missing and optimized with the photo recipe; orientation applied before width measurement, duration and aspect kept; HDR or alpha video reported, not silently changed; no automatic trimming, cropping or repeated degrading to fit; an over-limit result goes to triage where the operator may change the requirement or accept omission, but an oversized file never enters the upload (rebuttal F3). Toolchain held: A wants ffmpeg as an npm dependency recorded in package.json (operator dependency rule); B lists a declared ffmpeg/ffprobe prerequisite checked before processing. Merged (A proposal, B qualifies, rebuttal F1): project-local ffmpeg/ffprobe declared in package.json with named packages and versions, executables resolved locally, Bun lifecycle trust reconciled, codec/probe capability verified in the consumer before processing; never silently fall back to system binaries; provisioning proof pending.
- 2b (B) Accept supplied web-ready files unchanged after stream inspection; oversize or wrong codec stops for the operator.

## Q3 · Autoplay or click to play? (B; A's view matched 3a)
- 3a (recommended, A,B) Muted inline loop that starts automatically when motion is allowed and the hero is on screen; poster first; visible pause button; reduced motion shows the poster only; blocked autoplay keeps the poster and offers play. Basis: WebKit iOS video policy, WCAG 2.2 Pause Stop Hide (B).
- 3b (B) Poster with a play button; nothing loads until clicked.

## Q4 · How is "the video works" proven in review? (B)
- 4a (recommended, A,B) A small automatic probe in the existing local review records per declared video: file hashes, decoded size, errors, time actually advancing, pause, reduced-motion poster. The review agent still judges looks. Autoplay denial recorded apart from decode failure; decoding then proven with a permitted user gesture. Applies to 4a and 4b: preference change stops playback, no automatic source loading while motion is disallowed, a visitor's pause survives scrolling, failed JS shows the poster, browser identity recorded, staged site component reviewed too (rebuttal F4).
- 4b (B) The review agent drives each video by hand and records the same facts. Less repeatable.

Pitfalls avoided (A,B): video and poster carry provenance through bundle and build adapter like photos; every declared source and poster, including JS-assigned ones, enters the evidence and staging inventory and unresolved required files are reported (rebuttal F2); generated posters are owned by their video result so photo pruning cannot delete them; build gets a video-specific mapping (not SectionImage); content never depends on video frames; no Lens simulation suite; pending pre-handoff proof: upload a small clip and poster to a disposable Lens project, check bytes, MIME and range serving, delete and verify absence.
