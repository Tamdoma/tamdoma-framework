# Brief 2 (U2): remove the audit's check-llm-tic

## 1. Goal

test-audit-satellite-network stops judging word lists and sentence-length variance. Plan decisions: D2, D13a. Brief done-criterion 1 (no ban-list reader).

## 2. Acceptance criteria

1. These are deleted:
   - `.claude/skills/test-audit-satellite-network/scripts/check-llm-tic.ts`
   - `subroutines/validation/check-llm-tic.md`
   - `data/llm-tic-bans.json`
2. `scripts/audit-core.ts` no longer has:
   - the `check-llm-tic` dispatch (`~:374`)
   - `checkLlmTic` (`~:938-969`)
   - the `perSiteCheckIds` entry (`~:1650`)
   - the three thresholds `banned_word_threshold_per_1k_words`, `sentence_length_variance_min` and `sentence_length_variance_max` in `requiredThresholdFields` (`:291-298`) and in the config type (`:100-102`)
3. `proseBlockTexts`, `sentenceLengthsFromBlocks` and `coefficientOfVariation` are deleted when no other caller remains (grep the whole `.claude` tree, excluding node_modules) and kept otherwise.
4. Docs drop every mention:
   - the `SKILL.md` catalog row (`:62`)
   - `kit/quickref.md` threshold rows (`:48-50`) and `LLM_TIC_DETECTED` row (`:82`)
   - the `scripts/run-per-site.ts:4` header halt code
5. `test/run-fixtures.ts` drops the `llmTic` option (`:82,382`) and the `LLM_TIC_DETECTED` cases (`~:2424-2469`), plus any "passes" case that exists only for that check. `writeBaseConfig` may keep writing the three now-unread config keys, because live config schema 0.6.0 still requires them (D8). Only remove them from config writers if a test needs it.
6. The `validate-handoff-schema.test.ts:4554` row for `test-audit-satellite-network` `validation/check-llm-tic` is removed.
7. `bun run test:audit-satellite-network` passes, and `grep -rnE 'check-llm-tic|LLM_TIC|llmTic|checkLlmTic' .claude --exclude-dir=node_modules` returns nothing.
8. Each deleted test case is listed in the report with the reason "outdated expectation: check removed by brief scope 1a".

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/satellite-writing-brief/{brief.md,design.md,plan.md}` (F2, D2, D8)
- `.claude/skills/test-audit-satellite-network/{SKILL.md,kit/quickref.md,scripts/audit-core.ts,scripts/run-per-site.ts,test/run-fixtures.ts}`
- `.claude/hooks/tests/validate-handoff-schema.test.ts` around `:4554`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces

The changes are pure deletions. No new interface.

Owned paths:
- `.claude/skills/test-audit-satellite-network/**`
- `.claude/hooks/tests/validate-handoff-schema.test.ts`

Lands first: nothing. Shared test resource: none.

## 5. Do-not

- Do not touch the satellite config schema (`.claude/workspaces/seo/satellite-network/schemas/`) or its examples. The keys stay in 0.6.0 because a version bump halts live configs (D8).
- Do not touch other audit checks such as similarity, footprint or links. They are out of scope, and network footprint similarity stays with this skill.
- Do not touch `.claude/hooks/checksums.json`. A updates it (plan N1).
- Do not edit files owned by U1 (`write-satellite-content/**`) or U3 (`arch-*`, `_shared/scripts/pool-smell.ts`). They run in parallel worktrees.
- Return a mismatch with evidence instead of changing scope. The exception is a revised brief from A.

The reasons above stay attached: live config compatibility, scope, the lane-owned checksums and parallel ownership.

## 6. Steps

1. Delete the files (AC1). Edit `audit-core.ts` (AC2, AC3).
2. Docs (AC4). Fixtures runner (AC5). Handoff schema row (AC6).
3. Run:
   - `bun run test:audit-satellite-network` (minutes; record wall time)
   - `bun test .claude/hooks/tests/validate-handoff-schema.test.ts`
   - `bun run hooks:typecheck`
   - the AC7 grep
4. Commit. No co-author line. Add one `Test-Change: <path> <reason>` trailer per changed existing test file (`test/run-fixtures.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`, and any other path with a `test`/`tests`/`fixtures` segment).

Advisory size: about 10 files and under 40 turns.

## 7. Commands

Run `bun install --frozen-lockfile` once first. Changed-test command:

```
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Report

Return the commit ID and these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
