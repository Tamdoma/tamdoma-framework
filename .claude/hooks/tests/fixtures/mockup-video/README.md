# mockup-video recording

- captured: 2026-10-09T20:05:07.250Z
- source revision: 8a9b4ceecec2ea5835720442edf940ed2eef3e6d
- parent model pin (claude -p launcher): claude-sonnet-5-5 (effort medium)
- child tier: each dispatched skill's declared SKILL.md frontmatter model/effort (claude-opus-5-5/medium for design-create-mockup and design-variant-batch), verified by checkChildTier at capture and replay
- capture command: bun .claude/workflow/scripts/record-mockup-video.ts
- claude: 2.1.295 (Claude Code)
- fixture media: bg-loop.mp4 + intro-clip.mp4 + silent-tour.mp4 encoded by ffmpeg-static (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/mockup-video-delivery-u13/node_modules/ffmpeg-static/ffmpeg); intro-clip carries a 440Hz sine audio track and a companion English .vtt, silent-tour is audio-free and declares a text_alternative
- quality judge: the recorded verdict at .claude/hooks/tests/fixtures/video-intake/recordings/quality-acceptable/verdict.json replayed through the runVideoIntake judge seam

Stages: mockups-prep (variant-planner), mockups-b1/b2 (design-variant-batch),
mockups-finalize (variant-finalize). Each stage dir holds session.json and a
stripped transcript.jsonl (envelope fields only); batch-lane evidence,
hook-capture payloads and copied artifacts were dropped in the lean-tests trim
as nothing reads them — a re-record restores them.

evidence/mockup-video/walk.json is the walk contract the stage-5 replay and
the U6 spec consume (MOCKUP_VIDEO_PROOF_DIR + MOCKUP_VIDEO_WALK_JSON).

delivery/: the recorded delivery the stage-5 replay consumes — media/ is a
verbatim copy of the recorded consumer .spec/shared/business/media tree
(seeded photo + video sources, final video-uses.json, managed web pool with
photo-map.json + video-map.json), assets/ the recorded staged assets tree
(recorded provenance kept as assets/provenance.recorded.json so a live
re-stage never collides), pages/ the recorded per-folder variant HTML.
Contents are self-authenticating: every provenance-covered file under
assets/ hashes to its recorded derivative_hash and every video_groups
member is hash-bound. A re-record overwrites it.
