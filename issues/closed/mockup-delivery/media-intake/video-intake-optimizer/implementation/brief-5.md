# Sub-brief U5: media spine stage 2

## 1. Goal

Make stage 2 of `.claude/hooks/tests/media-intake-spine.test.ts` real (plan
D14, brief C11): run `runVideoIntake` for real (project ffmpeg, real encode)
and delete the `stage-2-video-intake.standin.json` stand-in.

## 2. Numbered acceptance criteria

- AC1: the test file has a real stage-2 case — a temp spec root gets a
  generated video (project ffmpeg lavfi `testsrc2`+`sine`, ~1s), a
  `video-uses.json` declaring one use with role `uncertain`, then
  `runVideoIntake(specRoot, {judge: () => ({verdict: 'acceptable',
  reasons: ['spine fixture'], recording: 'fixture:quality-acceptable'})})`
  runs and the assertions hold: output is mp4 h264 yuv420p with an audio
  stream kept (uncertain keeps audio), `video-map.json` entry fields all
  present, `quality_judgment.verdict === 'acceptable'`.
- AC2: `STANDINS` loses the stage-2 entry; the committed file
  `.claude/hooks/tests/fixtures/media-intake/stage-2-video-intake.standin.json`
  is deleted; the remaining stand-ins (3-6) keep their owner assertions.
- AC3: the stage-1 photo test is untouched and still passes; spine test runs
  green under `bun test --isolate`.

Extend the existing test file — no new test file.

## 3. Read-first list

- `.claude/hooks/tests/media-intake-spine.test.ts` — the file to edit.
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — exports:
  `runVideoIntake(specRoot, opts)`, `opts.judge(outputPath, probeInfo) =>
  {verdict, reasons, recording?}`, `VIDEO_USES_REL`, `SOURCE_VIDEOS_REL`,
  `VIDEO_MAP_REL`, `MANAGED_VIDEOS_REL`, `RECIPE_VERSION`, `VideoMap`.
  Binary resolution: `node_modules/ffmpeg-static` / `ffprobe-static` from the
  spec root — the test must run the optimizer with the worktree root as
  module context; check how the module resolves node_modules (import.meta or
  require from its own dir) and stage sources under a mkdtemp spec root.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns ONLY:
- `.claude/hooks/tests/media-intake-spine.test.ts` (stage-2 case + STANDINS
  list edit)
- deletion of
  `.claude/hooks/tests/fixtures/media-intake/stage-2-video-intake.standin.json`

Interfaces: `runVideoIntake` returns `{map, produced, held}`; map at
`<specRoot>/.spec/shared/business/media/web/video-map.json`. Assert output
bytes via a direct `ffprobe-static` call (path from the package's `path`
export) — independent verification, not the optimizer's parse.

## 5. Do-not, reasons and exceptions

- Do NOT touch stages 3-6 stand-ins or their assertions — owned by siblings.
- Do NOT gate on U3's recording fixture — the judge seam takes an inline
  verdict here (U6 owns the recording replay assertions).
- Do NOT edit the optimizer to make this pass — mismatch return instead.
- Restating: conflicts are a mismatch return with evidence; the exception is
  a revised brief from A.

## 6. Ordered steps

1. Read the existing spine test and the optimizer's exports/binary
   resolution; confirm `runVideoIntake` finds ffmpeg when the test spec root
   is a temp dir (module resolves from its own location — verify).
2. Write the stage-2 case and drop the stand-in entry + file.
3. `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` green.
4. Run section 7.

Advisory size: 2 files, under ~20 turns.

## 7. Commands

```bash
AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5 \
bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts && \
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && \
sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run from the worktree root. If `bun run` fails under system bun 1.4.2, use
`node_modules/.bin/bun`. Report non-diffs reds with output, do not fix them.

## 8. Done-when, evidence and report

ACs green, commit lands in your worktree with trailer
`Test-Change: .claude/hooks/tests/media-intake-spine.test.ts added stage-2 real video intake case and removed its stand-in entry; no existing expectation changed`,
then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
