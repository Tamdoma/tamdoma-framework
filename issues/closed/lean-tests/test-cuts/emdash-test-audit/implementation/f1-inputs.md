# F1 dispatch inputs (lane X finalized, written by A)

## Base and lane
- Base sha for size diffs: 2aa27fdba9ea400d3b237ce8c120acc5cb668f0d
- Lane head at dispatch: read it yourself with `git -C /home/ivan/.akrogon/worktrees/framework/emdash-test-audit rev-parse HEAD`

## Exact A6 size-scan command (positive control)
run on the lane worktree root:
`find . -type f -size +2M -not -path './.git/*' -not -path './node_modules/*' | sort`
The red probe was `find . -type f -size +10M ...` catching gallery-1.jpg (20,971,521 bytes) — after your replacement nothing above 10M may exist in that area and the 2M scan must not grow.

## Script-line verdicts (execute exactly)
- `test:emdash-conversion` — directory-scoped command `bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/` — directory picks up surviving tests automatically: NO edit.
- `test:emdash-kit` — directory-scoped: NO edit.
- `test:emdash-fleet` — directory-scoped: NO edit.
- `test:e2e:emdash-kit` — spec still exists all-keep: NO edit.
- `test:e2e:emdash-conversion` — spec still exists all-keep: NO edit.
- `spine:emdash` — PROTECTED: never touch.
- `test:cf-workers-deploy` — partial file tokens, check each: `access-gate.test.ts deploy-core.test.ts emdash-build-site.test.ts emdash-profile.test.ts media-checker.test.ts media-range.test.ts media-range-live-harness.test.ts upload-review-rejection.test.ts upload-worker.test.ts wrangler-replay.test.ts wrangler-spawn-scan.test.ts` — ALL survived the audit (edited but not deleted): expected NO edit; verify each path exists.
- Only `test/live/cache-proof-live.test.ts` was whole-file deleted — confirm no script references `test/live` (grep package.json; if a reference exists anywhere outside package.json scripts, grep the repo and report it).

## Fixture sweep rows the auditors recorded
- `.claude/skills/admin-emdash-fleet/test/fixtures/export-raw.sql` is NEVER deleted: `admin-factory-update/test/release-strays.fixtures.ts` outside the leaf imports it.
- Candidate orphans to evaluate: every fixture under the test dirs of files you can prove no surviving case reads (grep the surviving test sources for the fixture path before removing anything). `unnamed-my-offer` fixtures under build-seed belong to image generation and are NOT orphans.
- `.claude/skills/dev-build-emdash/test/negative/wpid-collection-mismatch/` and `wpid-ambiguity-loss/`: write-profile negative paths existed ONLY in T0's deferred list (never observed in first-boot reruns). grep surviving first-boot.test.ts / write-profile sources; if unreferenced, they are orphan candidates.

## verify-on-demand lines
- `.claude/hooks/tests/verify-on-demand.txt` — check for lines naming `cache-proof-live` or other deleted file paths; remove exactly those lines. If a line is an exact-token match for a surviving-but-edited file, leave it.

## gallery-1.jpg replacement target
- File: `.claude/skills/dev-build-emdash/test/negative/build-seed/IMAGE_TOO_LARGE/files/public/images/gallery-1.jpg` (20,971,521 bytes).
- The test: `.claude/skills/dev-build-emdash/test/build-seed.test.ts` case using IMAGE_TOO_LARGE fixture — read it and make it generate the oversized image into its own per-run fixture copy with sharp (already a dependency, used in `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`). The generated image must still exceed whatever threshold triggers IMAGE_TOO_LARGE — read `build-seed.ts`/`scripts/verify-emdash-seed.ts` for the exact trigger size and generate comfortably above it. git rm the committed jpg in the same commit.

## Trailer generator
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit/implementation/trailer-gen.py`
