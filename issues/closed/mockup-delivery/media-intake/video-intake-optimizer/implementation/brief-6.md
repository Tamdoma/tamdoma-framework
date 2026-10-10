# Sub-brief U6: recordings replay test + discovery docs

## 1. Goal

`.claude/hooks/tests/video-intake-recordings.test.ts` (new) replaying the three
committed recordings under `.claude/hooks/tests/fixtures/video-intake/
recordings/` (plan D15, brief C10) plus the D13 doc rows in four consumer
docs.

## 2. Numbered acceptance criteria

- AC1 (C10): for each of `role-run`, `quality-acceptable`, `quality-degraded`:
  the dir carries `meta.json`, `session.json`, `child-transcript.jsonl`,
  `handoff.json`, `README.md` plus its stage artifact (`role-record.json` /
  `verdict.json` + `judgment-record.json`); `session.dispatches` is exactly
  one dispatch of the recording's own proof skill; `meta` binds model
  `claude-sonnet-5-5`, effort `medium`, `child_models`, `argv` == session
  argv containing `claude` and `--allowedTools`, `session_id`,
  `captured_at`, `leaf_revision`, `consumer`, expected outcome.
- AC2: `role-run`'s `role-record.json` maps `use-hero-loop`→`background`,
  `use-owner-interview`→`content`, `use-promo`→`uncertain` (the uncertain
  use is what keeps audio eligible).
- AC3 (C9+C10): `quality-acceptable.verdict.json.verdict === 'acceptable'`,
  `quality-degraded` === `'unacceptable'`; each `judgment-record.json` binds
  source and output sha256.
- AC4: the judge seam consumes a replayed verdict — drive
  `runVideoIntake(specRoot, {judge: () => JSON.parse(<the recorded
  verdict.json>)})` on a generated 1s source and assert the map entry's
  `quality_judgment.verdict` equals the recording's verdict, once with the
  acceptable recording (entry produced) and once with the degraded one (use
  holds, no output). This binds the recording to the optimizer path.
- AC5 (D13 docs):
  - `.claude/workflow/orchestrator/input-resolution.md`: add the managed
    video pool `/.spec/shared/business/media/web/videos/` and
    `video-map.json` beside the photo rows (same table/section style).
  - `.claude/skills/_shared/subroutines/media/resolve-assets.md` and
    `prep/media-asset-preparation.md`: video sources resolve from the
    managed tree, never intake originals.
  - `.claude/skills/_shared/business-data-discovery.md`: add a videos glob
    row (`<business_data_path>/media/web/videos/**/*`) and the
    `video-map.json` pointer beside the photo-map note.

## 3. Read-first list

- `.claude/hooks/tests/motion-probe-judgment.test.ts` — replay-test shape to
  copy.
- `.claude/hooks/tests/fixtures/video-intake/` — the fixture (recordings,
  `briefs/fixture-brief.md`, skill dirs).
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — `runVideoIntake`
  and `VideoJudge` signature (`(outputPath, probeInfo) => {verdict,
  reasons, recording?}`); note the map entry gets `quality_judgment` and a
  non-acceptable verdict holds the use.
- `.claude/workflow/orchestrator/input-resolution.md:140-160` — the photo
  rows to mirror.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns ONLY:
- `.claude/hooks/tests/video-intake-recordings.test.ts` (new)
- `.claude/workflow/orchestrator/input-resolution.md`
- `.claude/skills/_shared/subroutines/media/resolve-assets.md`
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`
- `.claude/skills/_shared/business-data-discovery.md`

Interfaces: `runVideoIntake(specRoot, {judge})` on a mkdtemp spec root;
generate the source with `node_modules/ffmpeg-static` (the package's default
export is the binary path) via `-f lavfi -i testsrc2=duration=1:size=320x240`
plus a `sine` audio track; assert via the returned `{map, produced, held}`.

## 5. Do-not, reasons and exceptions

- Do NOT assert prose wording in docs — add the video rows in the existing
  table style; discovery-prose lesson applies.
- Do NOT hand-edit any recording artifact — they are captured evidence; if
  one is malformed, mismatch-return it.
- Do NOT touch other blueprint or gate files — U4 owns those.
- Do NOT regenerate or recapture recordings.
- Restating: conflicts are a mismatch return with evidence; the exception is
  a revised brief from A.

## 6. Ordered steps

1. Write the replay test (AC1-AC4) against committed fixtures only; run
   `bun test --isolate ./.claude/hooks/tests/video-intake-recordings.test.ts`.
2. Edit the four docs (AC5); keep each edit one or two lines matching local
   style.
3. Run section 7.

Advisory size: ~5 files, under ~30 turns.

## 7. Commands

```bash
AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5 \
bun test --isolate ./.claude/hooks/tests/video-intake-recordings.test.ts && \
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && \
sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run from the worktree root. If `bun run` fails under system bun 1.4.2 use
`node_modules/.bin/bun`. Report non-diff reds with output, do not fix them.

## 8. Done-when, evidence and report

ACs green, commit lands in your worktree, then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
