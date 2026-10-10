# Worker brief u5 — recorded real builder/assembler run (plan U5, D7)

Leaf: mockup-video-delivery. Plan: `issues/open/mockup-delivery/mockup-build/mockup-video-delivery/plan.md` (D7 verbatim). Lane HEAD carries U1 (staging + `video_groups[]` adapter) and U3 (`kit/video-playback.md` contract + builder/assembler/prep instructions). Brief done-criterion 8.

## 1. Goal

Record one real `design-create-mockup` builder+assembler walk on a fixture project with one background and one content video use, committed under `.claude/hooks/tests/fixtures/mockup-video/` for spine stage-5 replay — the recording keeps model, date, source revision and capture command.

## 2. Numbered acceptance criteria

1. New `.claude/workflow/scripts/record-mockup-video.ts` mirrors `record-mockup-bundle.ts`: `createAcceptanceConsumer` rebuild at `CONSUMER_ROOT` from HEAD (clean worktree required; `--no-rebuild` supported), seeds a `local-business-website` workspace, then dispatches the real skills via `launchSkillSession` with `skipPermissions: false`, Sonnet 5.5 medium parent pin, per-skill frontmatter child pin via the `skillPin` idiom.
2. Seeded media: generate real MP4s with the project ffmpeg (`ffmpeg-static` via `createRequire`, never PATH) — one content video with a sine audio track + a companion `.vtt`, one background video (silent) — under `.spec/shared/business/media/videos/`; write `video-uses.json` declaring `use_id`s `bg-loop` (role `background`) and `intro-clip` (role `content`, `captions: [{path, language: 'en', label: 'English'}]`, `text_alternative` for a second content use if convenient — at minimum the two roles). Run `runVideoIntake` real (the judge seam: this leaf's intake map entries need `quality_judgment` — use the committed recording pattern from `media-intake-spine.test.ts` stage 2, which feeds a `verdict.json` from `fixtures/video-intake/recordings/quality-acceptable/verdict.json`; listening review for the content use bound to the produced revisions, mirroring the spine test's `REVIEW_RE` capture at ~:146-156).
3. Walk: dispatch `design-create-mockup` prep (route variant-planner), `design-variant-batch` create for the emitted handoffs, `design-create-mockup` finalize — the same shape as `record-mockup-bundle.ts` stages. The seeded brief must ask for a hero/background video and a content video so builders actually emit video markup; if the seeded brief lacks video intent the run is invalid — fix the seed, never the transcript.
4. Per-dispatch assertions (fail the recording on violation, same idiom as the bundle script): declared-skill tier pin via `skillPin` + `checkChildTier`; zero binary Write/Edit under declared output windows in worker lanes (reuse the `BINARY_WRITE_EXTS` scan); produced HTML carries `data-video-role="background"` + `data-use-id="bg-loop"` and `data-video-role="content"` + `data-use-id="intro-clip"`; `<track kind="captions">` present on the content video; `assets/videos/…` references resolve to `provenance.json` `video_groups[]` `delivered_path`s; no video `use_id` appears through `images[]`.
5. Committed under `.claude/hooks/tests/fixtures/mockup-video/`: per-stage `session.json` + `transcript.jsonl` (same layout as `fixtures/mockup-bundle/recordings/`), the produced delivery folder(s) (HTML + staged `assets/` incl. `provenance.json`), the seeded `video-map.json` + `video-uses.json` snapshot and managed video bytes needed to replay staging in a temp spec root, `walk.json`, and `README.md` recording model, effort, date, source revision (`git rev-parse HEAD` of the leaf worktree) and the exact capture command. Recordings are never hand-patched.
6. The recording script runs end-to-end once against this lane and the evidence is committed.

## 3. Read-first list

- `.claude/workflow/scripts/record-mockup-bundle.ts` — copy this structure wholesale (consumer rebuild, seeding, dispatch loop, assertions, commit layout).
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`, `SessionRecord`) and `lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`).
- `.claude/hooks/tests/media-intake-spine.test.ts` :113-195 (video intake seeding + judgment replay + `REVIEW_RE`) and :636-910 (stage-4 walk assertions + `pageAssetRefs`).
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (`runVideoIntake` judge seam, `VIDEO_USES_REL`, `VIDEO_MAP_REL`).
- `.claude/skills/design-create-mockup/kit/video-playback.md` (landed contract the HTML must satisfy).
- `bun.lock`/`package.json`: `ffmpeg-static` present.
- `<skill-folder>/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/record-mockup-video.ts` (new), `.claude/hooks/tests/fixtures/mockup-video/**` (new). Nothing else.

Interfaces: `launchSkillSession(opts)` — copy exact usage from `record-mockup-bundle.ts`; `runVideoIntake(specRoot, {judge})` from the landed module; provenance `video_groups[]` shape per plan D1 (landed).

## 5. Do-not, reasons and exceptions

- Do not hand-patch any recording or HTML after capture — a failed property means re-record with a corrected seed. Exception: revised brief.
- Do not widen the fixture beyond what the assertions need (two uses minimum; a third silent-meaningful content use is welcome only if the brief seed naturally produces it). Exception: revised brief.
- Do not commit the `.temp/` consumer or rebuild artifacts — only `fixtures/mockup-video/` evidence. Exception: none.
- Do not relax a dispatch's declared tier pin or `skipPermissions: false` — the recording binds them. Exception: none.
- Do not use system ffmpeg. Exception: none.
- If the trusted consumer root is missing, rebuild it via `createAcceptanceConsumer` exactly as `record-mockup-bundle.ts` does; if rebuild fails for environment reasons outside the code, report the error verbatim as a mismatch/blocker — never fake evidence.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Read `record-mockup-bundle.ts` fully + spine-test stage-2 seeding.
2. Write `record-mockup-video.ts` (seed → video intake → dispatch walk → assertions → evidence layout).
3. `bun install --frozen-lockfile` first; run the script (expect it to take many minutes — run it to completion, not a timeout abort; if the agent harness shells it, run detached with a log and poll).
4. Verify committed evidence (assertions + README fields); run changed-tests command; commit code + fixtures.

Advisory size: 1 script + fixture tree, under 60 turns. This is the leaf's slow run — wall time is expected in tens of minutes.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
```
Recording: `bun .claude/workflow/scripts/record-mockup-video.ts` (log output to a file; the run is the evidence source).

## 8. Done-when, evidence and report

Recording committed with all AC assertions passing; changed-tests green. Fixture files under `fixtures/` need no `Test-Change:` trailer (new files); the script itself is not a test path.

Changed files and reasons: <paths and why>
Tests run: <commands and results; recording duration and outcome>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
