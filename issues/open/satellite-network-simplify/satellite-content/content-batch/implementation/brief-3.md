# Brief 3: pool smell script and audit page selection (#47, #41)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Ship the one shared pool smell script and rewire its two callers, plus filter the overlap audit to manifest-listed pages (plan D10, D11; AC11, AC12).

## 2. Numbered acceptance criteria

- AC3.1 `.claude/skills/_shared/scripts/pool-smell.ts` exports `scanPools(poolPaths: PoolPaths, providersPath: string): Array<{ pool: string; reason: string }>` (empty means clean) with a CLI exiting 0/1 and printing failures. It derives every scanned file from the `PoolPaths` fields (`archetype_pool` kind scans all `<name_pool_dir>/*.json`), keys only copy fields (`topics`, `question`, `neighborhoods`, `scopes`, slug values, provider names), never source URLs, and builds the phrase key from the first five non-numeric word tokens.
- AC3.2 A new `bun:test` file proves on tmp fixtures: a 60-value numbered slug pool (why-aesthetic-care-answer-NN shape; no such niche exists in the tree, fixture only), a numbered `qa-questions` pool, and a numbered name-topics pool each fail, while a real-copy pool passes.
- AC3.3 `arch-differentiate-satellite-anatomy/test/acceptance.test.ts` replaces its inline scan (around lines 146-172) with a call using `skillPoolPaths` and passes by asserting the returned failures equal EXACTLY the known stub set, hard-coded as a sorted list with a comment: six numbered-stub pools committed at base (`slug-pools/hvac/{question_detail,geo_cluster,topic_cluster}/default.json`, `qa-questions/hvac/default.json`, `qa-topics/hvac/default.json`, `qa-geo-scopes/phoenix-az.json`, plus any further stub the live run shows) fail under the mandated key, and real pool content is research-pools' scope. The exact match keeps the test sensitive in both directions: a newly smelly pool or a fixed stub breaks it. (Revised 2026-09-27: plan AC12 assumed shipped hvac pools pass; the six stub pools at base fail correctly under the new key. Mismatch recorded for review.)
- AC3.4 `test-audit-satellite-network/scripts/audit-core.ts` `buildPayload` shingles only slugs listed in the site's `weave-manifest.json`; missing or unreadable manifest halts `WEAVE_MANIFEST_MISSING`. A two-site fixture proves byte-identical 404 pages pass while one copied editorial page fails. Structural digests and URL slugs are unchanged.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D10 and D11, leaf `design.md` "#41" and "#47"
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` (inline `validatePoolValues` and phrase-key logic to replace)
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (field layout and both path functions)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`buildPayload`, `htmlFiles`, `slugForHtml`)
- Pattern to copy: the current inline `validatePoolValues` repetition math (keep threshold semantics from `llm-tic-bans.json`).

## 4. Change list and needed interfaces

- `_shared/scripts/pool-smell.ts` (new) plus `_shared/scripts/pool-smell.test.ts` (new, `bun:test`, fixtures inline or beside it).
- `arch-differentiate-satellite-anatomy/test/acceptance.test.ts`: swap inline scan for `scanPools` with `skillPoolPaths`; keep the self-test failure assertions by routing them through the shared key function (export it).
- `test-audit-satellite-network/scripts/audit-core.ts`: manifest-filtered shingle selection; add the fixture case to that skill's test runner.
- Later unit 4 shells to the pool-smell CLI from prep; keep the CLI as `pool-smell.ts <pool-paths-json> <providers-path>` printing `POOL_SMELL_FAILED <pool>: <reason>` lines.

## 5. Do-not, reasons and exceptions

- Do not change audit thresholds, structural digests, or URL-slug handling; #41 is shingle selection only. Exception: none.
- Do not touch prep or any content script; unit 4 owns the prep call. Exception: none.
- Do not add a second hand-kept pool list anywhere; `PoolPaths` derivation is the whole point. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: audit scope, unit boundaries, and single derivation stay intact unless B revises this brief.

## 6. Ordered steps

1. Write the smell tests for AC3.2; run red.
2. Write `pool-smell.ts`; run green.
3. Rewire `acceptance.test.ts` (AC3.3); run it green.
4. Add the audit fixture case (AC3.4); run red, then edit `audit-core.ts` green.
5. Run the section 7 command.

Advisory size: about 5 files and under 20 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC3.1-AC3.4 hold with pasted red/green output, and the report quotes the exact `scanPools` signature and CLI form for unit 4.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
