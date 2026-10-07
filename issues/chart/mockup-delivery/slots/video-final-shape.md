# video: proposed final shape (A)

Operator 2026-10-06 verbatim: "1a - We also need to allow other types of videos if they will be used as a part of some feature like a gallery or something. So yes, in general videos should be allowed, not just the videos without sound | 2 - I'm leaning towards A, but this has to be done with a really good automated process. Same as like images. The uality needs to be still good for viewing, especially the background image videos, but for normal videos they should be shrunk optimally not to lose quality as much. Whatever the research says. | 3 - This depends on what type of video. | 4a |"

V1 Scope: video is allowed in general. Two roles, declared per video:
  - background: decorative, silent, loops behind content.
  - content: viewer-facing (gallery, feature, demo), sound allowed.
  Third-party embeds (YouTube/Vimeo) and live streaming stay out of this fork.
V2 Intake optimization inside info-gathering (same step and approval rule as photos, bundle Taken). Originals untouched; managed output pool media/web/videos/ with map, membership, recipe version, completed revision. Toolchain project-local ffmpeg/ffprobe, declared and proven (video-merged rebuttal F1).
  Recipes (H.264 MP4, yuv420p, +faststart, orientation applied before width cap, max 1920 px wide never enlarged, duration and aspect kept, never trimmed or cropped):
  - background: audio removed, max 30 fps, CRF 23 medium preset (x264 default; FFmpeg H.264 guide: 17-18 visually lossless, 23 default, 17-28 sane range).
  - content: audio kept as AAC 128 kb/s, source frame rate kept up to 60, CRF 20 slow preset (closer to visually lossless, higher size).
  Poster: generated if missing, optimized with the photo recipe, owned by its video result.
V3 Playback by role (operator Q3 "depends on type"):
  - background: muted inline loop, autoplay only when motion allowed and on screen, persistent pause control, reduced motion shows poster and loads nothing, autoplay denial keeps poster plus play action (B 3a).
  - content: poster plus native controls, user-started, sound allowed, preload metadata only.
V4 Review proof (4a): automated playback probe per declared video in local rendered review; role-specific states; denial vs decode failure separated; agent judges looks.
V5 Size limits:
  - Lens per-file 10 MiB (shared.ts:579; lens mockups.ts:17). Site host Cloudflare Workers static assets 25 MiB per file (developers.cloudflare.com/workers/platform/limits, read 2026-10-06). A 1080p content clip at CRF 20 runs roughly 4-6 Mb/s, so ~35-50 s fits 25 MiB and ~15-20 s fits 10 MiB.
  - Open for operator: (a) videos over the site limit, (b) Lens limit lower than the site limit, (c) captions for content videos with speech (WCAG 2.2 SC 1.2.2 Captions Prerecorded, Level A; .vtt not in Lens MOCKUP_CONTENT_TYPES, lens mockupPath.ts:5-23).

Questions for the check:
- Are the role recipes defensible from primary sources (FFmpeg/x264 docs, web.dev, MDN)? Correct any value with a cited source.
- What is the simplest honest answer for V5 (a)-(c) given HEAD framework and Lens repo, and what would each option need?
- Any missing mechanism for role declaration (who declares role, where it is stored, how mockup and build read it).
