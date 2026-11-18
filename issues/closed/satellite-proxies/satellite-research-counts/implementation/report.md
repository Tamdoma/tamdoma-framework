# Implementation report — satellite-research-counts

Slot A implement, 2026-11-17. Delegated mode (`implement: subagents`): 2 units in wave 1, 1 unit in wave 2.

## Refresh

- Base: `70633028a9` (rebased from `bd7136c98c`; clean, no owned-path conflicts — main only exported `ERROR_PAGE_TOKENS` and sibling test appends).
- Head: `fcd11566f0` (tests `937902c7df` + 3 worker commits + A correction `fcd11566f0`).

## Commits

- `937902c7df` test: evidence contract (planning pass, fail-first).
- `4b5eb47171` U1: `isBlockingSmell` in pool-smell; `formatFailure` → `POOL_SMELL_FAILED`/`POOL_SMELL_EVIDENCE`; CLI exit 1 only on blocking; `assertValidPageRecord` drops `bans`; site-draws/prepare-briefs callers.
- `d97c458ee5` U2: `--min-providers` optional, no default; guarded halt; docs (SKILL.md, quickref, build-providers-file.md).
- `66930107d5` U3: build-pools evidence paths, `choices` schema+interface+print, search-pools-citations.md rewrite.
- `fcd11566f0` A fix: removed re-homed per-record smell halt + corrected stale test (V7 P14).

## Deviations recorded

- U1: `isBlockingSmell` uses `includes('duplicate pool phrase:')` not `startsWith` — `scanPools` embeds reasons prefixed by field (`topics: duplicate pool phrase: x`); `includes` covers both forms. Test-derived correction.
- U1: missing pool dir/file findings now classify as evidence (exit 0). Not named by the brief; still printed, downstream `FROZEN_POOLS_INVALID` halts remain.
- U2: zero-observation review cities are dropped from `geographies` on the no-flag path — an empty geography is unrepresentable (`providers minItems 1`); flag path halts unchanged.
- Worker kept a per-record smell halt in `checkedPageRecords` against the stale test; A removed it and corrected the test to assert build + `POOL_SMELL_EVIDENCE` (Test-Change trailer cites brief criterion 1 / V7 P14).

## Proof results (all on head fcd11566f0, base 70633028a9)

| Criterion | Command | Result |
|---|---|---|
| 1 patterns print / duplicate halts | `bun test pool-smell.test.ts` + `build-pools.test.ts` | green (`w1-changed`, `build-pools-full` logs); evidence cases exit 0 + `POOL_SMELL_EVIDENCE`, duplicate → `POOL_SMELL_FAILED` |
| 2 optional min-providers | `bun test build-providers.test.ts` | 72/72 green (`u2-build-providers-r2`, `w1-changed`) |
| 3 group counts + citation tokens print; non-2xx/bot-check reject; CAPACITY kept | `bun test build-pools.test.ts` + `question-records.test.ts` | green; `capacity-kept` re-run 7 pass |
| 4 choices record | `bun test build-pools.test.ts` (choice records describe) | schema accepts + `decisions recorded: 1` green; model's verdict itself is a choice — **unproven by design**, reviewer reads it on a real run (no paid call) |

`akrogon verify` on head `fcd11566f0`: **green** (full checks: cheap lane incl. fixture-network, hooks tests, backlink/browser suites).

## Known limitations

- `isBlockingSmell` matches `includes('duplicate pool phrase:')` because `scanPools` prefixes `field:` to reasons.
- Missing pool dir/file findings now classify as evidence (exit 0) — still printed; frozen-pool checks halt separately.
- No-flag path drops zero-observation review cities from `geographies` (empty geography unrepresentable; flag path unchanged).
- Model-choice verdict (criterion 4) is unproven by design — function checks only; reviewer reads the record on a real research run (no paid call granted).

## check.fix pass (2026-11-17)

Handed to A: **A-F1/B-F1** — missing review city silently dropped from `providers.json` (B also repaired F2 record-both-outcomes `ae944b1ce` and F3 blank-choice schema `9a8647975`/`18b186535`).

Repair: `buildProviders` maps every review city through existing client/reference validation (dropped the `.filter(obs>0)`); a zero-observation city halts `PROVIDERS_SCHEMA_INVALID` naming the city. Test corrected under the exception: new fixture `observations-below-min.json` (both cities carry client; counts below min) proves no-flag builds without count halt; `observations-under-min.json` now proves the missing-city case fails `PROVIDERS_SCHEMA_INVALID` naming Denver. Commit `300d4eff5` (Test-Change trailers cite review-B F1 / criterion 2).

Proof on head `300d4eff5` (base `70633028a9`): `check-fix proofs` — 144 pass / 0 fail across pool-smell, build-pools, build-providers (73 incl. both min cases), page-records, question-records; AC4.1 green. `akrogon verify`: **green**. Also during check.fix: removed worker's re-homed per-record smell halt in `checkedPageRecords` (contradicted V7 P14) and corrected the stale `formulaic record title halts` test to the evidence contract — commit `fcd11566f0` (Test-Change trailer).

## check.fix pass 2 (2026-11-17) — F4 fail-before evidence

B handed F4: missing fail-before capture for F1's regression test.

- Command: `akrogon run-check --name f4-fail-before -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts -t "missing its client"`
- Product revision: `ae944b1ce` (pre-fix `build-providers.ts`, checked out transiently, uncommitted); test/input revision: `300d4eff5` (unchanged).
- Red result: `no --min-providers flag still fails a review city missing its client observation` → `Expected: 1, Received: 0` — pre-fix code silently dropped Denver and exited 0. Log: `check f4-fail-before: 1 implementation/check-f4-fail-before-1794953431088-348732.log`.
- After side: `check f1-fix: 0` 73 pass and `check checkfix-proofs: 0` 144 pass on `300d4eff5` (files unchanged).
- Restored `build-providers.ts` to `300d4eff5`; worktree clean.

## check.fix pass 3 (2026-11-17) — merge-turn F5/F6

Merge attempt `f6a81e67` (wake red) rebased the leaf to `a15c06e42f` on `84fd038548` and failed `bun run framework:verify` on:

- **F5**: `page-records-e2e.test.ts` pool-build negatives still expected `POOLS_SCHEMA_INVALID` for a formulaic record title and a thin topic_hub group. Reproduced red via `check f5-repro` (2 fail). Corrected both cases to the brief's build-and-print contract under the merge repair exception — same pattern as `build-pools.test.ts`; protected halts kept. `check f5-fix` green (7 pass). Commit `f6d78baba` (Test-Change trailer).
- **F6**: `design-prep one two-cycle sequence` timed out (5.07s/5s) inside the merged suite. Reran narrowly via `check f6-retry` — 1 pass; whole file `check f6-full-file` — 63 pass. Classified **inconsistent**: flake under suite load, no leaf cause, no design code touched.

`akrogon verify` on `f6d78baba`: **green** (all lanes incl. design-prep).
