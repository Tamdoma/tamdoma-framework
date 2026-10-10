# Worker brief u9 — re-record with a silent meaningful use (plan D7, criterion 4)

Leaf: mockup-video-delivery. Lane HEAD carries all landed units including your predecessor's `record-mockup-video.ts` and committed fixture at `.claude/hooks/tests/fixtures/mockup-video/`. This is a re-recording pass: the first recording lacked a `text_alternative` use, leaving brief criterion 4 (silent meaningful content video renders its text alternative) unproven.

## 1. Goal

Extend the recording to carry a third video use — a silent meaningful content video with a `text_alternative` — re-run the real recording, and re-commit the fixture evidence.

## 2. Numbered acceptance criteria

1. `record-mockup-video.ts` seeds a third source video (silent MP4, e.g. lavfi `testsrc` 1s, no audio) under `.spec/shared/business/media/videos/` and a third `video-uses.json` use, e.g. `use_id: 'silent-tour'`, `role: 'content'`, `captions: []`, `text_alternative: '<a short plain-text description>'`. The seeded brief must instruct the mockup to include this meaningful video — fix the seed text, never the transcript.
2. `runVideoIntake` produces its map entry real (`audio_tracks === 0`, `text_alternative` carried into the map entry); the recorded listening-review flow stays required only for uses with audio (verify `intro-clip` still gets its bound review; `silent-tour` has no audio track so no review needed — check `video-intake-optimizer.ts` hold rules for audio_tracks===0).
3. Per-dispatch assertion updates: instead of "every use on every page", assert each declared use appears with role-correct `data-video-role`/`data-use-id` markup on at least one recorded page, AND the `silent-tour` page renders the `text_alternative` string inline or in a visible link (assert the literal alternative text appears in that page's HTML). Keep all existing assertions (`bg-loop` background contract, `intro-clip` content contract + `<track>`, provenance `video_groups` resolution, zero binary writes).
4. Re-run `bun .claude/workflow/scripts/record-mockup-video.ts` (rebuild from HEAD; `--no-rebuild` only if the consumer was already rebuilt from this HEAD) to completion — tens of minutes expected, run detached with a log and poll. Commit the script change + the re-recorded `fixtures/mockup-video/` tree (sessions, delivery/, walk.json, README with new revision/date/command).
5. Verify `media-intake-spine.test.ts` stage-5 block still passes against the new fixture (it keys on seeded `video-uses.json`/`video-map.json`; a hard-coded two-use assertion would break — report if so, do not edit the test: u11 owns it; run it and report the actual result).

## 3. Read-first list

- `.claude/workflow/scripts/record-mockup-video.ts` (landed — extend, don't rewrite)
- `.claude/hooks/tests/fixtures/mockup-video/README.md` + `evidence/mockup-video/walk.json` + `delivery/` (what gets regenerated)
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (`text_alternative` field, hold rules for audio_tracks===0)
- `.claude/hooks/tests/media-intake-spine.test.ts` stage-5 block (what consumes the fixture)
- `<skill-folder>/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/record-mockup-video.ts`, `.claude/hooks/tests/fixtures/mockup-video/**` (regenerated). Nothing else — do not touch the spine test or the spec.

Interfaces: unchanged; `video_groups[]` gains the third use's members automatically through staging.

## 5. Do-not, reasons and exceptions

- Do not hand-patch recordings, HTML, provenance, or walk.json — re-record. Exception: none.
- Do not edit `media-intake-spine.test.ts` or `mockup-video-playback.spec.mjs` — sibling units own them. Exception: revised brief.
- Do not use system ffmpeg or PATH ffprobe — `createRequire` package exports only. Exception: none.
- Do not weaken the tier pin, `skipPermissions: false`, or binary-write scan. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Extend the script (third source, third use, seed brief text, assertions per AC3).
2. `bun install --frozen-lockfile`; run the recording to completion (detached + log + poll if needed).
3. Verify committed evidence, run the changed-tests command and the spine test (report result even if it fails — that failure is u11's input).
4. Commit.

Advisory size: 1 script edit + regenerated fixture tree, under 60 turns; recording wall time ~12+ min.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
bun .claude/workflow/scripts/record-mockup-video.ts   # full run
bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts   # report result; do not fix
```

## 8. Done-when, evidence and report

Re-recorded fixture committed with all assertions incl. `silent-tour`; pasted recording log tail; spine test result reported honestly (pass or fail).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
