# video-intake recordings

Criterion 10 of the video-intake-optimizer leaf (plan D15): real recorded
runs of Sonnet 5.5 forked children proving the leaf's two model stages —
orchestrator role recording from a brief, and the rendered output-vs-source
quality judgment. Captured by `scripts/record.ts`, which stages the proof
skills and fixture inputs into a lane-dedicated trusted consumer, generates
the judged clips with the consumer's ffmpeg-static binary, then launches
three `claude -p` sessions via `launchSkillSession`
(.claude/workflow/scripts/lib/session-trace.ts) with
`skipPermissions: false`, parent model claude-sonnet-5-5, effort medium,
`--allowedTools Skill`.

## Consumer

Sessions ran with cwd at a lane-dedicated copy of the trusted proof-34b
consumer: `.temp/proof-34b/consumer-video-intake` (copied wholesale from
`.temp/proof-34b/consumer`, trust re-accepted via acceptConsumerTrust, this
worktree's `.claude/` rsynced in plus package.json/bun.lock and
`bun install --frozen-lockfile` so node_modules/ffmpeg-static resolves
there). Inputs and child outputs live under the consumer-root
`video-intake.lane/` dir (not .temp, which concurrent proof lanes wipe).

## Layout

- `skill/proof-video-role/`, `skill/proof-video-judge/` — the staged
  positional fork skills (never shipped under .claude/skills/): role rules
  (background = muted decorative loop; content = carries meaning or sound;
  uncertain = unresolved, keeps audio) and judge rules (extract frames with
  the project ffmpeg, compare, write verdict.json + judgment-record.json).
- `briefs/fixture-brief.md` — three uses: a muted decorative hero loop
  (background), an owner interview with spoken audio (content), and a promo
  video with no role signal (must come back uncertain).
- `recordings/role-run/` — one session: handoff.json, session.json,
  child-transcript.jsonl, role-record.json, meta.json, README.md.
- `recordings/quality-acceptable/`, `recordings/quality-degraded/` — one
  session each over generated clips (source lavfi testsrc2+sine; outputs at
  CRF 20/slow vs CRF 45/slow): handoff.json, session.json,
  child-transcript.jsonl, verdict.json, judgment-record.json, meta.json,
  README.md. Generated mp4 bytes are never committed; meta.json and
  judgment-record.json bind them by sha256 and meta carries the ffmpeg clip
  command.

## Caveats

- `meta.json leaf_revision` records the worktree HEAD at capture time and
  predates the containing commit.
- `session.json dispatches[].child_transcript_path` names the live capture
  path inside the consumer lane, not the committed copy.
- Re-record wholesale on role/judge instruction or input change; never
  hand-patch recordings.

## Recapture

    bun .claude/hooks/tests/fixtures/video-intake/scripts/record.ts
