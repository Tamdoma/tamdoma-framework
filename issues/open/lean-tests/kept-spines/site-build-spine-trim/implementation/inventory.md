# U1 inventory report — wave 1 output

Written 2026-12-04 by implement A. Inputs for units U2–U6. All scans over the clean leaf worktree at a68771f027cb807fdd90e9891556d4f9f59483f2.

## Baselines (T2 before-images)

Run through `akrogon run-check --name baseline-<file> -- bun test --isolate --reporter=junit --reporter-outfile <xml> ./<path>`, all exit 0, logs `check-baseline-<file>-*.log` beside this file, junit XML in `baseline/`:

| file | cases | wall | junit xml |
|---|---|---|---|
| composition-spine.test.ts | 106 | 2.44s | baseline/composition-spine.xml |
| family-membership-spine.test.ts | 24 | 0.51s | baseline/family-membership-spine.xml |
| schema-spine.test.ts | 38 | 4.08s | baseline/schema-spine.xml |
| csp-spine.test.ts | 20 | 1.18s | baseline/csp-spine.xml |
| media-intake-spine.test.ts | 20 | 5.22s | baseline/media-intake-spine.xml |
| thin-build.test.ts | 5 | 2.92s | baseline/thin-build.xml |
| extract-template-family-spine.test.ts | 3 | 0.53s | baseline/extract-template-family-spine.xml |

Design row-count drift: schema-spine has 38 describe-level cases, not 32; family-membership has 24, not 17. Plan targets recomputed: schema ~24 of 38, family-membership ~14 of 24. Counts are estimates; the ledger rules the trim.

## T4 frozen-path manifests

`baseline/t4-frozen-paths.txt` — sha256 per file, captured 2026-12-04 at a68771f:

- composition-spine/live: 22 files hashed
- composition-spine/family/ia/architecture.md: hashed (the design's `fixtures/family/ia/architecture.md` path does not exist; the real file is inside composition-spine — plan correction recorded in inventory)
- mockup-video/delivery: 38 files hashed
- mockup-bundle/delivery: 13 files hashed

## Service-answer scan

`grep -iEr "service_answer|service-answer"` over all five owned folders: no hits. Nothing to cut.

## T5 stamp audit

`baseline/stamp-audit.txt` — 21 stamps audited, 10 incomplete:

- composition-spine/recordings/stage-10/meta.json — missing capture_command
- composition-spine/recordings/stage-2/meta.json — missing capture_command
- composition-spine/recordings/README.md — missing date, command
- csp-spine/recordings/stage-1/meta.json — missing capture_command
- csp-spine/recordings/README.md — missing command
- schema-spine/recordings/README.md — missing date, command
- mockup-video/delivery/assets/provenance.recorded.json — missing all four (provenance JSONs are file-hash maps, not recording stamps)
- mockup-video/delivery/media/photos/README.md — photo-pool doc, not a recording stamp
- mockup-bundle/delivery/assets/provenance.recorded.json — same as above
- mockup-bundle/delivery/sources/README.md — same kind of doc

Reading: `meta.json` files are the recording stamps the criterion targets; provenance.recorded.json and pool READMEs are not stamps. The three meta.json gaps (composition stage-2, stage-10, csp stage-1) are real stamp gaps. Per T5's no-patching rule these stay byte-frozen and are reported here, in the ledger and in the final report as known limitations; no repair is planned.

## Duplicate scan

`sha256` equality groups within mockup-video and mockup-bundle (beyond the one pair the design names):

mockup-video:
- `delivery/assets/videos/tour/intro-clip-f91f0815.mp4` == `delivery/media/web/videos/tour/intro-clip-f91f0815.mp4` (625KB, the design's named pair)
- `delivery/assets/videos/hero/bg-loop-0e4eb514.mp4` == `delivery/media/web/videos/hero/bg-loop-0e4eb514.mp4` (391KB)
- `delivery/assets/videos/tour/silent-tour-b0417c1c.mp4` == `delivery/media/web/videos/tour/silent-tour-b0417c1c.mp4` (33KB)
- poster webp pairs/triple, provenance.recorded.json duplicated into recordings/*/artifacts, video-map.json dup, handoff.json dups, logo 3-way dup, vtt 3-way dup, manifest.yaml dup, _batch-assignments.yaml dup

mockup-bundle:
- handoff.json dups (b1, b2), manifest.yaml dup, provenance 4-way dup, logo dup, _batch-assignments.yaml dup

Caveat: byte-identical does not imply unreferenced — every duplicate removal decision is resolved by the deletion run in U6. The recording-side copies of handoff/manifest/provenance files may be the replay materialization the spine consumes; the delivery-side copies may be what `media-intake-spine` and playback probes read. U6 determines this per file.

## Size inventory

`baseline/fixture-size-inventory.txt` — key numbers:

- composition-spine: 283 files, 7.1MB; transcripts 6.4MB (90%)
- schema-spine: 148 files, 3.5MB; transcripts 3.1MB (90%)
- csp-spine: 31 files, 0.7MB; transcripts 0.5MB (78%)
- mockup-video: 86 files, 5.1MB; transcripts 1.6MB (31%) — media and duplicates dominate here
- mockup-bundle: 62 files, 2.4MB; transcripts 1.5MB (62%)

`mockup-bundle/e2e/*/trace.zip` (367KB + 280KB) are playwright traces of past e2e runs, not recording inputs — candidates for deletion if nothing reads them.

## Exact reader scans (executable readers only)

Scanned `git ls-files` content for folder-name strings; dropped non-executable matches (fixture transcripts of other spines, learning histories, docs, report files). Incidental mentions are NOT readers — deletion proof only needs files that read folder content at runtime.

### composition-spine readers

Test lane:
- .claude/hooks/tests/composition-spine.test.ts (owner spine)
- .claude/hooks/tests/csp-spine.test.ts (reads composition-spine stage dirs for CSP input materialization)
- .claude/hooks/tests/family-membership-spine.test.ts, family-artifact.test.ts, family-resolver.test.ts, family-secondary-conflicts.test.ts, extracted-entries-regressions.test.ts, heading-only-ref.test.ts, page-data-guidance.test.ts, receiving-contract-draft.test.ts, removal-pins.test.ts, wireframe-readers-move.test.ts, finished-site-review.test.ts, conditional-consumer-ts-binding.test.ts, client-voice-spine.test.ts, batch-lane-fixtures.test.ts, extracted-entries tests (family test cluster reads family tree copies materialized under composition-spine/live)
- .claude/hooks/tests/recording-driver-inputs.test.ts, recording-driver-cleanup.test.ts (scan fixture trees generically)
- .claude/skills/dev-build-astro/test/section-reader.test.ts

Non-test readers:
- .claude/workflow/scripts/record-composition-spine.ts (record driver, reads live/; T4-frozen inputs, never run)
- .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts (reads live/design-system/tokens.yaml only; T4-frozen)
- tsconfig.hooks.json include-lines for composition-spine/stage11-site/** (typecheck surface — file deletions of .ts/.tsx under that tree change the typecheck input)

### schema-spine readers

- .claude/hooks/tests/schema-spine.test.ts (owner spine)
- .claude/hooks/tests/batch-lane-fixtures.test.ts, batch-library-map.test.ts, handoff-resolver.test.ts, ia-spine.test.ts, keyword-intent.test.ts, recording-driver-cleanup.test.ts, validate-handoff-schema.test.ts (wait-bucket, path-ignored in selftest — must still run)
- .claude/skills/dev-build-astro/test/section-reader.test.ts
- .claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts
- .claude/skills/test-verify/test/meta-content-coverage.test.ts
- tsconfig.hooks.json include-lines for schema-spine/fixture-site/** and schema-spine/recordings/**

### csp-spine readers

- .claude/hooks/tests/csp-spine.test.ts (owner spine)
- .claude/hooks/tests/prereq-fails.test.ts, recording-driver-cleanup.test.ts
- .claude/hooks/tests/harness/prereq.ts (references csp-spine in prereq text — verify whether it reads files or only names the path)

### mockup-video readers

- .claude/hooks/tests/media-intake-spine.test.ts (owner spine), driver-failure-mode.test.ts, scratch-writer-isolation.test.ts, recording-driver-cleanup.test.ts
- .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs + playback-probe.test.ts (run via `test:playback-probe` in package.json — part of verify lane)
- .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs (manual playwright spec driven by record-mockup-video.ts, never wired into verify — attempt once for T3 and ledger the outcome)
- .claude/workflow/scripts/record-mockup-video.ts (record driver; T4-frozen)
- integrations/lens/scripts/prove-mockup-video.ts (lens integration proof — check if wired or manual)
- .claude/skills/dev-cf-workers-deploy/test/live/media-range-live.ts (live test — paid/live lane, check wiring before counting as reader)
- .claude/hooks/infrastructure/default-browser-policy.ts (allowlists the spec paths as strings — not a content reader, no deletion impact)

### mockup-bundle readers

- .claude/hooks/tests/media-intake-spine.test.ts (owner spine), mockup-bundle.test.ts, driver-failure-mode.test.ts, recorder-proof-isolation.test.ts, scratch-writer-isolation.test.ts, recording-driver-cleanup.test.ts, context-acceptance-consumer-lock.test.ts, site-media-publisher.test.ts
- .claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts
- .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs (manual playwright spec, same treatment as video spec)
- .claude/workflow/scripts/record-mockup-bundle.ts (record driver; T4-frozen)
- .claude/workflow/scripts/lib/context-acceptance-consumer.ts (runtime library — check what it reads: real runtime or test-only path)
- .claude/skills/_shared/scripts/mockup-bundle.ts (skill script — check wiring)
- .claude/skills/dev-build-astro/scripts/site-media-publisher.ts (production script — references the fixture in docs or code? determine)

## Transcript consumer contract (exact)

Consumers of transcript jsonl entries found in spine tests and shared libs:

1. `checkChildTier` (.claude/workflow/scripts/lib/session-trace.ts) — reads per entry: `agentId`, `sessionId`, `type` (needs at least one `type==='assistant'` entry; every assistant entry needs `effort` and `message.model`). Entries must match the dispatch record's agent_id/session_id.
2. composition-spine finalize `recordedIaRead` — reads `message.content` blocks of finalize transcript: needs `type:'tool_use'` Bash entries with `id`, `name`, `input.command` and matching `type:'tool_result'` entries with `tool_use_id`, `is_error`, `content` for the IA-read call only.
3. Other spine tests read transcripts for specific tool-call evidence — U2/U4/U6 must grep their own test file for `transcriptEntries`/`transcript` usages and keep exactly the blocks those usages read.

Strip rule refined: keep every entry's envelope fields the consumers read (type, agentId, sessionId, effort, message.model); keep tool_use/tool_result content only for entries a test actually inspects; strip everything else (full prompts, file contents, thinking, results not asserted on). Target ≥70% byte reduction per transcript.

## tsconfig.hooks.json impact

Include-lines cover `composition-spine/stage11-site/**`, `schema-spine/fixture-site/**`, `schema-spine/recordings/**`. Deleting .ts/.tsx files inside those trees is legal as long as remaining files still typecheck; `test:typecheck` runs over them. No non-test .ts in those trees may lose an import target.
