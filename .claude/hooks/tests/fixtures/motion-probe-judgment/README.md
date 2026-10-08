# motion-probe-judgment recordings

Criterion 10 of the motion-coverage-probes leaf (plan D9): real recorded
judgment runs of a Sonnet 5.5 forked child over product probe evidence from
real pages. Captured by `scripts/record.ts`, which stages one committed page
plus its committed probe map per case, then launches two `claude -p` sessions
via `launchSkillSession` (.claude/workflow/scripts/lib/session-trace.ts) with
`skipPermissions: false`, parent model claude-sonnet-5-5, effort medium,
`--allowedTools Skill`. Each session dispatches the temporary positional fork
skill `proof-motion-judge` (staged from `skill/` into the consumer's
`.claude/skills/` for the run only — it is never shipped in the repo). The
child reads the shipped rendered-variant-review probe/judge instructions,
runs the product probe over the staged page, verifies artifact binding, and
judges per the shipped P1 bullets.

## Consumer

Sessions ran with cwd at a lane-dedicated copy of the trusted proof-34b
consumer: `.temp/proof-34b/consumer-motion-judge` (copied wholesale from
`.temp/proof-34b/consumer`, trust re-accepted via acceptConsumerTrust, this
worktree's `.claude/` rsynced in before launch). Pages, maps, records, and
the verdict target live under the consumer-root `motion-judge.lane/` dir
(not `.temp`, which concurrent proof lanes wipe).

## Layout

- `pages/` — the two real fixture pages at realistic variant scale:
  acceptable (every required item reachable, including a native details
  drawer) and unacceptable (required pricing table behind `display:none`
  with a disconnected control, never reachable).
- `maps/` — the committed `motion-probe-map-v1` input per page. The map's
  `artifact.sha256` is the sha256 of the committed page bytes: editing a
  page requires recomputing the map hash (`sha256sum pages/<page>`).
- `recordings/acceptable/`, `recordings/unacceptable/` — one session each:
  `handoff.json` (prompt record: skill, args, verbatim prompt, expected
  verdict), `session.json` (argv, session id, dispatch),
  `child-transcript.jsonl` (forked skill transcript, verbatim),
  `probe-record.json` (the child-generated product probe record),
  `verdict.json` (what the child wrote), `meta.json` (model, child models,
  argv, captured_at, leaf_revision, consumer path, page sha), `README.md`.

## Caveats

- `meta.json leaf_revision` records the worktree HEAD at capture time and
  predates the containing commit.
- `session.json dispatches[].child_transcript_path` names the live capture
  path inside the consumer lane, not the committed copy.
- Re-record wholesale on review-instruction, record-shape, or page change;
  never hand-patch recordings.

## Recapture

    bun .claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts
