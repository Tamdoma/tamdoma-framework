# Report: handoff-path-lines

Serial-solo run (plan holds one unit per wave; config `implement: subagents`, every wave single → A implemented inline per the serial-solo rule).

Base: `aa152acfca91d39e8a6784ca3b981d8bb5b141c5` (after refresh rebase; prior base `fe67110ec`, prior head `56d2e3086`). Head: `5f2b2a46410233fa1ac22ab540803fbbcf2578af`.

## Changed files and why

Producer and readers (D1, D2):

- `.claude/skills/_shared/scripts/batch-lane.ts` — `emitHandoffs` prints `join(handoffDirAbs, file) + '\n'` (no trailing count); `order` drops the `count` field; header comment now states one absolute handoff path per line. Covers `create`, `rewrite`, `repair`; `repair`'s `OPERATOR_DISPOSITION:` lines unchanged.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `handoffs` = trimmed non-empty lines ending `.json`; no space cut.
- `.claude/workflow/scripts/record-composition-spine.ts` (2 sites), `record-mockup-bundle.ts`, `record-mockup-video.ts`, `run-extract-worker-reads-proof.ts`, `run-lookup-tools-proof.ts`, `run-variant-count-proofs.ts`, `run-batch-lane-trace.ts` (create + repair sites), `run-satellite-live-replay.ts` (repair; `lastIndexOf` cut removed) — each now filters `line.endsWith('.json')` and keeps the whole line.

Fixture capture readers (D2, grep-only per design):

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts`, `client-voice-spine/scripts/capture-website.ts` (`path.relative(root, line)`), `schema-spine/scripts/capture.ts` create site — whole `.json` line. `capture.ts:235` `split(' ')[0]` reads `pgrep -af 'claude -p'` output, not batch-lane: untouched.

Recorded stdout refresh (D4):

- 8 `scripts.json` files (`ecommerce/{good,omit-fact,contradict-fact,equivalent-fact}`, `local/recording`, `website/{happy,repair,rewrite}`) and 4 `create.txt` artifacts (`composition-spine/recordings/{page-planner,write-content}`, `mockup-bundle`, `mockup-video`) — trailing ` <count>` dropped from handoff-path lines. The ecom four were required (live string-compare at `client-voice-spine.test.ts:1962`); the rest are the same stale-format refresh. `WRITTEN ... 1` lines (gate-repairs/verify-network producers) and all transcripts untouched.

Tests (committed first, plan.synthesis commit `803f39dd4`, amended as `5f2b2a46` parent `803f39d`? No — see commits):

- `.claude/hooks/tests/batch-scripts.test.ts` — new spaced-root case for criterion 1; gate-log fixture gained `## Summary` region the log-facts reader requires (commit `803f39dd4` + gate-log fix folded into `5f2b2a46`'s Test-Change trailer).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — new spaced-root case for criterion 2 (dedicated scratch via `setRepoRootOverride`, per D3).

Docs: `batch-lane.ts` header comment only; no AREA.md or prose doc describes the line shape — none updated.

## Commands run

- `akrogon run-check --name batch-scripts-spaced -- bun test ./.claude/hooks/tests/batch-scripts.test.ts -t 'spaced'`
  - red on base: `check batch-scripts-spaced: 1 .../check-batch-scripts-spaced-1792605221124-172434.log` (zero `.json` lines under `<path> <count>`)
  - intermediate red: `check batch-scripts-spaced: 1 .../check-batch-scripts-spaced-1792605416643-333317.log` (fixture gate-log malformed — test-only fix)
  - green: `check batch-scripts-spaced: 0 .../check-batch-scripts-spaced-1792605434003-342154.log` on `5f2b2a46` worktree
- `akrogon run-check --name run-fixtures-spaced -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'spaced'`
  - red on base: `check run-fixtures-spaced: 1 .../check-run-fixtures-spaced-1792605287979-190126.log` (`handoff path truncated at the space`, the #345 failure verbatim)
  - green: `check run-fixtures-spaced: 0 .../check-run-fixtures-spaced-1792605436644-343442.log`
- `akrogon run-check --name c3-typecheck -- sh -c 'bun run hooks:typecheck && bun run skills:typecheck'`
  - green: `check c3-typecheck: 0 .../check-c3-typecheck-1792605445142-344775.log`
- `akrogon run-check --name client-voice-ecom -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'ecommerce product lane'`
  - green: `check client-voice-ecom: 0 .../check-client-voice-ecom-1792605451333-348584.log` (34 tests; covers the live-vs-recorded create stdout compare in all 4 full cases)
- `akrogon run-check --name batch-scripts-full -- bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts`
  - green: `check batch-scripts-full: 0 .../check-batch-scripts-full-1792605468090-351600.log` (96 tests; no other assertion depends on the old line shape)
- `akrogon verify` (runs the configured `checks` `cheap` command on a fresh checkout of the head)
  - green: `verify cheap: 0 .../check-cheap-1792605517924-357394.log`; `verify leaf 5f2b2a464...: green`

## Criterion mapping

- C1 (B,C): proven by the spaced `batch-scripts.test.ts` case — create/rewrite/repair each emit `.json`-suffixed lines equal to existing absolute handoff paths under a spaced root; repair keeps `OPERATOR_DISPOSITION:w9:deferred`. Red on base, green on head.
- C2 (B,C): proven by the spaced `run-fixtures.ts` case — `prepareRenderedReview` returns full spaced paths naming emitted files under `08-review/handoffs/`; `main` prints `units=2 handoffs=<n>` then the same invocation's paths, printed set equals emitted set (nothing from earlier invocations). Red on base, green on head.
- C3 (C): closing grep over all listed sites shows one remaining space-cut (`capture.ts:235`, pgrep reader, not batch-lane stdout — named as excluded, not missed); typechecks green; `client-voice-ecom` proves the live-compare fixtures. The eight workflow drivers and three capture scripts are grep+typecheck per design (live sessions or re-records; no run proves them here).

Grep evidence: `grep -rn "split(' ')\[0\]|lastIndexOf(' ')|\.json \\d" .claude/workflow/scripts .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts .claude/hooks/tests/fixtures/*/scripts/` → sole hit `capture.ts:235` (pgrep output).

## Limitations

- `prepare-briefs.ts` is pass-through by design and re-prints the new bare-path lines verbatim; `gate-repairs.ts` `WRITTEN <path> <unit-count>` unchanged per the locked off-route note.
- Newline/non-UTF8 bytes in paths stay unsupported one level up (locked exclusion).
- Recorded transcripts still quote the old `<path> <count>` text inside session logs; they are not compared by any test and were not re-recorded.
