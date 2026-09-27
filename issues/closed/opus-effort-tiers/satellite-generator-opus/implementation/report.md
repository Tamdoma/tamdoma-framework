# Implementation report: satellite-generator-opus

Mode: delegated (6 sequential workers, briefs 1-6), plus 3 small direct repairs by B.
Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Head: `e5de556b919aebed323c6f4c82eca6b0932291d6`
Branch: `satellite-generator-opus` (11 files, +645/-126)

## Changed files and reasons

- `scripts/llm/provider.ts`: `GenerationRequest` loses `temperature`/`logit_bias`; adds `GenerationEvidence`, `evidence` on `GenerationResult`, `GenerationModelMismatchError` (D2, D4, D5).
- `scripts/llm/anthropic.ts`: pure `buildAnthropicRequestBody` (literal `claude-opus-5-5` + `output_config.effort: low`), `mapAnthropicText` (text-only), `RETURNED_MODEL_PATTERN` + `isCompatibleReturnedModel`, rewired `generateAnthropic` with validation and evidence (D1, D3, D5). B added `export` to `AnthropicRequestBody` and literal types to the mismatch error per design.
- `scripts/llm/replay.ts`: `replayKey` drops `temperature`; `ReplayEntry` gains `evidence` (D4, D6).
- `scripts/per-site-dispatch.ts`: each manifest page gains `generation: GenerationEvidence` (D4).
- `scripts/llm/rekey-replay-fixtures.ts` (new): deterministic rekey of the 14 fixtures (D7). B fixed the default cache path to resolve from `import.meta.dir` so the done-criterion invocation from repo root works (recorded in plan.md Implementation notes).
- `test/fixtures/llm/replay-cache.json`: rewritten by the script only; texts and ids preserved, fixture evidence added (D7).
- `test/content-weaver-contract.test.ts`: new request shape plus builder/mapping/evidence/mismatch/capture-block/dispatch-block/400 tests (C1, C2, C3, C5).
- `test/review-page-contracts.test.ts`: new request shape plus fixture evidence (C6).
- `data/provider-capabilities.json`: re-keyed `claude-opus-4-7` to `claude-opus-5-5`.
- `subroutines/validation/anchor-text-probe.md`: step 2 names fixed model + low effort, no temperature.
- `scripts/llm/e2e-generator-check.ts` (new): two-page hermetic e2e with manifest evidence assertions (D8, C7).

## Commands run with results

- `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` → 40 `ok -` lines, EXIT=0.
- `bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` → 11 pass, 0 fail, EXIT=0.
- `bun run hooks:parity` → 17 pass, 0 fail, EXIT=0.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only), EXIT=0.
- `bun run hooks:selftest` → 1546 pass, 0 fail across 101 files, EXIT=0.
- `bun .claude/skills/write-satellite-content/scripts/llm/rekey-replay-fixtures.ts` (from repo root) → EXIT=0; sha256 `65f70443…` identical across runs; `grep -n fetch` on the script empty.
- `bun .claude/skills/write-satellite-content/scripts/llm/e2e-generator-check.ts` → `ok - e2e generator check`, EXIT=0; `.temp/satellite-generator-opus/e2e.json` written; manifest shows `{source:"replay-fixture"}` (home) and full anthropic evidence (home-2). Deliberate-break copy exits 1 with `E2E_GENERATION_MISMATCH`.
- `grep -rn "temperature\|logit_bias" .claude/skills/write-satellite-content/scripts` → no matches (exit 1).
- `bun run lint` → repo-wide exit 1, but all 8 touched TS files lint clean (exit 0, warnings only) and both touched JSON files are biome-ignored. The 8 error-level diagnostics sit in untouched files (`content-weaver-contract.ts`, hooks index/tests), so the failure is pre-existing and independent of this diff. Requires `bun install` first (no `node_modules` in either checkout).
- `git status` after all runs: clean except the committed diff; `.temp/` gitignored; fixture unchanged by e2e.

## Artifact paths

- Briefs: `issues/open/opus-effort-tiers/satellite-generator-opus/implementation/brief-{1..6}.md` (registered checkout).
- E2E evidence: `.temp/satellite-generator-opus/e2e.json` + `.temp/satellite-generator-opus/04-content/weave-manifest.json` (worktree, gitignored).

## Known limitations

- `bun run lint` (C6, repo-wide form) is red at baseline: 8 error diagnostics in files this leaf does not touch. Touched files are lint-clean; criterion read as "no new lint errors".
- `generateReplay` reads the cache file before the capture path, so capture into a nonexistent file throws ENOENT (pre-existing). Capture-block tests seed the temp cache with one unrelated entry.
- E2E page 1 uses a footer client link with zero dilutors because the committed `home` fixture body has no sentinel or dilutor placeholders; page 2 exercises the body-link + dilutor path.
- `weave-manifest.schema.json` contradiction from the design stands (schema requires `_weaver_*` fields the dispatcher never emits); untouched per D9.

## Unverified criteria

None. All C1-C8 verified; no paid calls made (`ANTHROPIC_API_KEY` absent, all live-path tests stub `fetch` with dummy in-process keys).
