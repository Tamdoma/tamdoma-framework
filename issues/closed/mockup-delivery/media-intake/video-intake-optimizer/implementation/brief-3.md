# Sub-brief U3: model-stage recordings for video intake

## 1. Goal

Record three real `launchSkillSession` runs proving the leaf's two model
stages (plan D15, brief C10), under
`.claude/hooks/tests/fixtures/video-intake/`:

- `recordings/role-run/` — an orchestrator-side role recording: a child reads
  a fixture brief declaring three video uses and writes `role-record.json`
  `{uses: [{use_id, role}]}`; exactly one use must come back `uncertain`
  (the brief leaves its role unresolved), the others `background`/`content`.
- `recordings/quality-acceptable/` — a child judges a recipe-quality output
  against its source and writes `verdict.json` `{verdict: 'acceptable',
  reasons: [...]}`.
- `recordings/quality-degraded/` — same source re-encoded at a much higher
  CRF (deliberately degraded) judged `unacceptable`.

## 2. Numbered acceptance criteria

- AC1: each recording dir contains `meta.json`, `session.json`,
  `child-transcript.jsonl`, `handoff.json`, the stage artifact
  (`role-record.json` or `verdict.json` + a `judgment-record.json` describing
  what was compared), and `README.md`.
- AC2: `session.json` shows exactly one dispatch of the staged proof skill;
  `meta.json` carries `model: 'claude-sonnet-5-5'`, `effort: 'medium'`,
  `child_models`, `argv` (== session argv, contains `claude` and
  `--allowedTools`), `session_id`, `captured_at`, `leaf_revision`, `consumer`,
  `expected_verdict`/expected outcome.
- AC3: `role-run` output: the fixture brief's background-labeled use is
  `background`, the sound-carrying use is `content`, the ambiguous use is
  `uncertain` — the recorded output proves uncertain keeps audio eligibility.
- AC4: `quality-acceptable` verdict `acceptable`; `quality-degraded` verdict
  `unacceptable`; both `judgment-record.json` bind source path+sha256, output
  path+sha256, and the compared frames/method the child used.
- AC5: launch uses `{model: 'claude-sonnet-5-5', effort: 'medium',
  skipPermissions: false}` against a lane-dedicated trusted consumer copy at
  `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-video-intake`
  (copied wholesale from `.temp/proof-34b/consumer`, then `acceptConsumerTrust`;
  a root-level `video-intake.lane` dir inside the consumer, never `.temp`).
- AC6: recordings are captured by `scripts/record.ts`, never hand-patched; the
  script is rerunnable (deletes and recaptures its recording dirs).

## 3. Read-first list

- `.claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts` —
  copy this driver wholesale and adapt (syncConsumer, stageLane,
  clearCaptures, launchSkillSession call, meta writing).
- `.claude/hooks/tests/fixtures/motion-probe-judgment/skill/proof-motion-judge/SKILL.md`
  — staged-skill shape (frontmatter `model: claude-sonnet-5-5`,
  `effort: medium`).
- `.claude/workflow/scripts/lib/session-trace.ts` (`SkillLaunch`,
  `SessionRecord`), `lib/satellite-replay-consumer.ts` (`acceptConsumerTrust`).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns ONLY: `.claude/hooks/tests/fixtures/video-intake/` —
`scripts/record.ts`, `skill/proof-video-role/SKILL.md`,
`skill/proof-video-judge/SKILL.md`, `briefs/fixture-brief.md`, `recordings/**`.

Interfaces:
- `launchSkillSession({consumer, prompt, model, effort, skipPermissions,
  allowedTools})` → `SessionRecord{argv, cwd, session_id, dispatches}`;
  dispatches carry `skill` and `child_transcript_path`.
- The lane HEAD you start on already has `ffmpeg-static`/`ffprobe-static` in
  package.json — after `syncConsumer` + `bun install --frozen-lockfile` the
  consumer's `node_modules/ffmpeg-static` binary exists; `record.ts` uses it
  to generate the source clip and the two judged outputs at record time
  (lavfi `testsrc2`/`sine`, ~2s, e.g. CRF 20 vs CRF 45 same preset). Do not
  commit generated video bytes — bind them by sha256 in meta/judgment-record.
- Skill args pass consumer-relative paths; the judgment skill needs Bash+Read
  so the child can run the consumer's ffmpeg to extract frames and compare —
  pass `allowedTools: ['Skill']` on the launch (the skill's own frontmatter
  declares its tools; mirror the motion-judge approach exactly).
- Strip env like the motion driver (`ANTHROPIC_API_KEY`, `CLAUDE_PROJECT_DIR`,
  `TAMDOMA_TEST_SPEC_ROOT`, `CLAUDE_CODE_EFFORT_LEVEL`).

## 5. Do-not, reasons and exceptions

- Do NOT edit anything outside the fixture dir — optimizer, gate, spine and
  docs are other units.
- Do NOT hand-write or patch a recording — locked design forbids it; if a
  child misbehaves, fix the skill instructions or inputs and recapture.
- Do NOT overwrite the consumer's settings.json — trust is consumer-owned.
- Do NOT record against the shared `.temp/proof-34b/consumer` directly —
  concurrent lanes evict it; always the lane-dedicated copy.
- Restating: conflicts are a mismatch return with evidence; the exception is
  a revised brief from A.

## 6. Ordered steps

1. `cp -a` the trusted consumer to the lane consumer, `acceptConsumerTrust`,
   sync this worktree's `.claude/` surfaces + package.json/bun.lock into it,
   `bun install --frozen-lockfile` (driver does this; verify ffmpeg-static
   resolves there first).
2. Author the two proof skills' SKILL.md (role rules: background only for
   decorative/muted visual loop; content when video carries meaning or
   sound; uncertain otherwise — these are the leaf's role instructions.
   Judge rules: extract frames from output and original with the lane
   ffmpeg, compare visible quality, verdict acceptable/unacceptable with
   reasons, write verdict.json + judgment-record.json).
3. Author `briefs/fixture-brief.md` (three uses: "hero background loop,
   muted, decorative", "owner interview clip with spoken audio", one
   ambiguous "promo video" with no role signal).
4. Write `scripts/record.ts`, run it to capture all three recordings, inspect
   `role-record.json`/`verdict.json` against expected outcomes, recapture if
   a stage misjudged (the driver should fail on a wrong verdict).
5. Run section 7.

Advisory size: ~6 files plus recordings, under ~50 turns. Child sessions are
slow (minutes each) — launch them serially inside the driver.

## 7. Commands

```bash
bun .claude/hooks/tests/fixtures/video-intake/scripts/record.ts && \
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && \
sh -c 'bun run hooks:parity && bun run contracts:verify'
```

Run from the worktree root. `AKROGON_BASE` is not needed (no changed-test
runner applies — this is a capture artifact). Report the capture command's
exit and each recording's verdict.

## 8. Done-when, evidence and report

All ACs met, recordings committed in your worktree, then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
