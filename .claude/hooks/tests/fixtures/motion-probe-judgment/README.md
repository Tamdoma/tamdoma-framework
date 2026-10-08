# motion-probe-judgment recordings

Criterion 10 of the motion-coverage-probes leaf (plan D9): real recorded
judgment runs of a Sonnet 5.5 forked child over `motion-probe-v1` records.
Captured by `scripts/record.ts`, which launches two `claude -p` sessions via
`launchSkillSession` (.claude/workflow/scripts/lib/session-trace.ts) with
`skipPermissions: false`, parent model claude-sonnet-5-5, effort medium,
`--allowedTools Skill`. Each session dispatches the temporary positional fork
skill `proof-motion-judge` (staged from `skill/` into the consumer's
`.claude/skills/` for the run only — it is never shipped in the repo) with
args `<record.json> <verdict.json>`; the child reads the record, writes
verdict.json, replies the verdict word.

## Consumer

Sessions ran with cwd at a lane-dedicated copy of the trusted proof-34b
consumer: `.temp/proof-34b/consumer-motion-judge` (copied wholesale from
`.temp/proof-34b/consumer`, trust re-accepted via acceptConsumerTrust, this
worktree's `.claude/` rsynced in before launch). Records and the verdict
target live under the consumer-root `motion-judge.lane/` dir (not `.temp`,
which concurrent proof lanes wipe).

## Layout

- `records/` — the two hand-written motion-probe-v1 inputs. The acceptable
  record has every item `visible`, its one control `effect: true`, and both
  fresh-load blocks (`reduced_motion`, `js_off`) `visible` on every item. The
  unacceptable record has `pricing-table` `not_visible` in its declared
  controlled state and under all three load blocks: a required item never
  reachable.
- `recordings/acceptable/`, `recordings/unacceptable/` — one session each:
  `handoff.json` (prompt record: skill, args, verbatim prompt, expected
  verdict), `session.json` (argv, session id, dispatch),
  `child-transcript.jsonl` (forked skill transcript, verbatim),
  `verdict.json` (what the child wrote), `meta.json` (model, child models,
  argv, captured_at, leaf_revision, consumer path), `README.md`.

## Caveats

- `meta.json leaf_revision` records the worktree HEAD at capture time and
  predates the containing commit.
- `session.json dispatches[].child_transcript_path` names the live capture
  path inside the consumer lane, not the committed copy.
- Re-record wholesale on review-instruction or record-shape change; never
  hand-patch recordings.

## Recapture

    bun .claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts
