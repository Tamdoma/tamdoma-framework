# Implementation report: video-intake-optimizer

Base: 9722632da1f732838e7a627376ec23a97ad38ad5
Head: 33ddb2499 (video-intake-optimizer branch)
Units: 6, delegated in 3 waves (subagents). Briefs: implementation/brief-1..6.md.

## Changed files and reasons

- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (new, U1):
  module + CLI. Project-local ffmpeg-static/ffprobe-static resolution only
  (no PATH fallback); ffprobe probe-then-classify with holds for HDR, high
  bit depth, alpha, >2-channel audio, image subtitles, >25 MiB outputs,
  missing judgments, missing/stale listening reviews; role recipes
  (background silent 30fps CRF23-medium; content/uncertain keep audio AAC
  copy-or-128k, 60fps CRF20-slow; +faststart, yuv420p, max 1920px, never
  upscale/trim); photo-recipe WebP poster; WebVTT parse (cues past duration
  refused) and mov_text-family conversion for the declared language;
  `opts.judge` seam recording `quality_judgment` per entry;
  prepare-then-switch publish of `video-map.json`.
- `package.json`, `bun.lock` (U1): `ffmpeg-static@^5.3.0`,
  `ffprobe-static@^3.1.0`, both in `trustedDependencies`.
- `.claude/hooks/tests/video-intake-optimizer.test.ts` (new, U1): 11 tests
  on real lavfi-generated sources; independent ffprobe assertions.
- `.claude/hooks/validation/business-write-gate.ts` (U2): video lane
  (`VIDEO_INTAKE_TREE_ROOT`, `VIDEO_INTAKE_MAP_PATH`, uses path) mirroring
  the photo lane.
- `.claude/hooks/tests/business-write-process.test.ts` (U2): video lane
  cases (allowed tree/map/uses, refused outside, unattributed unchanged).
- `.claude/hooks/tests/fixtures/video-intake/**` (new, U3): record.ts
  driver, two staged proof skills, fixture brief, three committed
  recordings (`role-run`, `quality-acceptable`, `quality-degraded`) captured
  with `launchSkillSession` (claude-sonnet-5-5, medium,
  skipPermissions:false) against lane consumer
  `.temp/proof-34b/consumer-video-intake`.
- `.claude/hooks/validation/validate-video-intake.ts` (new, U4):
  `evaluateVideoIntakeGate` mirroring the photo gate (missing/invalid/stale
  map, use-membership drift, caption/source/output hash checks, unlisted
  managed files, holds→triage leftovers `video-intake-convert`).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (U4): video gate
  call beside the photo gate at :306.
- `.claude/hooks/tests/validate-video-intake.test.ts` (new, U4): 8 tests
  through real `resolveCheckpointGate({action:'approve'})`.
- Four blueprints (U4): info-gathering step gains the video-uses declaration
  + optimizer step with holds→triage and listening-review flow.
- `.claude/hooks/tests/media-intake-spine.test.ts` (U5): stage 2 runs real
  `runVideoIntake`; stage-2 stand-in deleted
  (`fixtures/media-intake/stage-2-video-intake.standin.json` removed).
- `.claude/hooks/tests/video-intake-recordings.test.ts` (new, U6): replays
  the three recordings (artifacts, one dispatch, meta bindings, role map,
  verdicts, sha256 bindings) and drives `runVideoIntake`'s judge seam from
  both recorded verdicts.
- `.claude/workflow/orchestrator/input-resolution.md`,
  `_shared/subroutines/media/resolve-assets.md`,
  `_shared/subroutines/prep/media-asset-preparation.md`,
  `_shared/business-data-discovery.md` (U6): managed video pool + map rows.
- `.claude/hooks/tests/validate-photo-intake.test.ts` (A, lane fix): seeds
  an empty `video-map.json` in `beforeEach` — the video gate runs beside
  the photo gate, so approve-path fixtures need the empty result.

## Commands run (wall time / result)

- `bun test --isolate` on the five touched test files: 56 pass, 0 fail,
  5.5s (seconds).
- `bun run hooks:selftest`: 3073 pass, 5 todo, 0 fail, 135s (minutes).
  First run red 6/3078 on `validate-photo-intake` — photo fixtures lacked
  the now-required empty video map; fixed by 33ddb2499, rerun green.
- `bun run hooks:parity`: 23 pass, 0 fail, 1.3s.
- `bun run contracts:verify`: ok; pre-existing warnings in
  `test-audit-backlink-portfolio` docs only (unrelated, present at base).
- `bun run hooks:typecheck`: clean. Targeted strict tsc on the two new
  non-hooks scripts: clean.
- U3 capture `bun fixtures/video-intake/scripts/record.ts`: exit 0; three
  recordings, all expected verdicts on first capture (minutes).

## Done-criterion → evidence

- C1/C2 recipes, faststart, full map: video-intake-optimizer.test.ts (11).
- C3 poster via photo recipe: same file.
- C4 subtitle convert + image-subtitle hold: same file +
  validate-video-intake.test.ts.
- C5 HDR/alpha/6ch/>25MiB holds with remedies, no output, no re-squeeze:
  same files.
- C6 listening-review binding/invalidation, partial captions hold,
  cues-past-duration refusal: same files.
- C7 caption revision = new intake revision, prior preserved: optimizer
  test.
- C8 project-local binaries only: optimizer test renames the package away —
  run fails naming the dep.
- C9 recorded rendered comparison per output: map `quality_judgment` field
  + recordings replay test.
- C10 three real runs recorded (`role-run` incl. one `uncertain`,
  `quality-acceptable`, `quality-degraded`) and replayed in selftest:
  video-intake-recordings.test.ts (19 pass).
- C11 spine stage 2 real, stand-in deleted: media-intake-spine.test.ts
  (3 pass) inside hooks:selftest.

## Known limitations

- Visual quality is model-judged and recorded, not test-proven (design).
- ffprobe-static ships ffprobe 4.0.2; unreadable probe fields become named
  holds rather than guessed passes.
- Image-subtitle hold proven via `classifyProbe` stub (lavfi cannot author
  PGS); mov_text→VTT proven on real files.
- Oversize hold proven through the `opts.maxFileBytes` seam;
  `LENS_MOCKUP_MAX_FILE_BYTES` is the production bound.
- Environment quirk (pre-existing at base, reproduced by U1 on a clean
  base): system bun 1.4.2 `bun run` fails when the pinned `bun` package's
  postinstall was skipped; fix locally with `node node_modules/bun/install.js`
  then use `node_modules/.bin/bun` (1.4.3). No committed change.

Unverified criteria: none.

## check.fix repair (B-F4 + A-F2, 2026-10-09)

B repaired its other findings (listening-review assessment validation,
declaration freshness, revision-bound naming, bound CLI judgments, spine
replay) and handed B-F4/A-F2 to A: reviewable holds deleted their produced
bytes, so the judgment/listening cycle had nothing reviewable, and no doc
named the judgment convention.

Reproduction commit 2484a5000 (failing): candidate-retention assertions in
video-intake-optimizer.test.ts (exit 1: candidate undefined), gate
listed-file/drift case in validate-video-intake.test.ts (exit 1: unlisted
stale), recordings degraded-verdict expectation updated for retention.

Fix commit a78d27777 (passing): `holds[].candidate` retains
output/captions/poster bytes for post-encode holds; the gate treats
candidate paths as listed and refuses hash drift; `VIDEO_JUDGMENTS_REL` is
the conventional verdict dir; the four blueprints spell out the
rendered-comparison → `video-judgments/<use_id>.json` → bound
listening-review → rerun cycle.

Proof after repair: touched-file tests 75 pass / 0 fail (6.8s);
`hooks:selftest` 3082 pass, 0 fail (127.8s); parity 23; contracts ok;
typecheck clean.

## check.fix merge repair (2026-10-09, attempt 6226c3b4)

Merge attempt 6226c3b4 restacked the leaf onto main 9b49ea69e; the new
`local-business-website` blueprint inserts `info-gathering-research` between
`info-gathering` and `information-architecture`, so the AC1 next-phase
assertion in validate-video-intake.test.ts failed (selftest 1 fail).

Fix commit 324238641: AC1 now expects `phase: info-gathering-research`,
matching the live blueprint phase list. Test-only change.

Proof: validate-video-intake.test.ts 11 pass / 0 fail; hooks:selftest
3263 pass, 0 fail (141s); parity 23; contracts ok; hooks:typecheck clean.
