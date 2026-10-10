# Brief 3 (U3): delete the two lists, keep pool smell and persona output

## 1. Goal

`arch-differentiate-satellite-anatomy/data/llm-tic-bans.json` and `arch-define-entity/data/voice-pools/universal-bans.json` are deleted. No reader of them is left in this unit's paths. Pool smell keeps its footprint checks, and persona output does not change. Plan decisions: D1 (file deletion), D3, D4, D13a.

## 2. Acceptance criteria

1. Both list files are deleted.
2. In `.claude/skills/_shared/scripts/pool-smell.ts`:
   - `BanFile` becomes `{ phrase_patterns: string[]; phrase_repetition_threshold: number }`.
   - `loadPoolSmellBans()` returns an in-file typed constant with `phrase_patterns: ["^the-[0-9]+-best","^top-[0-9]+","you-need-to-know$","^why-every-.+-should-.+"]` and `phrase_repetition_threshold: 0.05`. These are the values from the deleted file.
   - `bansPath` is gone.
   - `smellPoolValues` keeps the duplicate, pattern and repetition checks and loses the `banned_tokens` substring loop.
   - The six callers (build-pools.ts, network-plan.ts, page-records.ts, and the tests appended-page-records-e2e, network-plan, page-records) keep working without edits, except where a test builds a `BanFile` literal with `banned_tokens`.
3. `.claude/skills/_shared/scripts/pool-smell.test.ts` covers the kept checks. Extend it rather than adding a file, and drop any token-ban case.
4. `arch-differentiate-satellite-anatomy/test/acceptance.test.ts` (`:56,149,169`) uses `loadPoolSmellBans()` instead of reading the file, and its `delve`/banned-token case is deleted.
5. `.claude/workspaces/seo/satellite-network/test/page-records.test.ts` drops `banned_tokens` from its `BanFile` literals and drops any token-ban case.
6. In `arch-define-entity/scripts/generate-persona.ts` (`~:171,594-626`), `composeVoiceSeed` no longer reads `universal-bans.json` or filters by `universalSet`. Before deleting the filter, prove that output is byte-identical:
   - The intersection of `banned-transitions.json` phrases and `universal-bans.json` phrases is empty (the plan's F6 found 0 of 240).
   - Run `bun run test:entity-identity` before and after with identical persona outputs.
7. `arch-define-entity/test/generate-persona.test.ts` (`:151,350`) drops `universal-bans` from its file mock and hit list.
8. `arch-define-entity/kit/quickref.md` loses its `## Universal Bans` section.
9. `arch-discover-providers/subroutines/discovery/search-pools-citations.md:34,39` points at the pool-smell gate (`.claude/skills/_shared/scripts/pool-smell.ts`) instead of the list file.
10. `grep -rnE 'llm-tic-bans|universal-bans' .claude --exclude-dir=node_modules` lists only files owned by U1 or U2. Name each remaining hit in the report.
11. Deleted test cases are listed in the report with the reason "outdated expectation: rule removed by brief scope 1a".

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/satellite-writing-brief/{brief.md,design.md,plan.md}` (F5, F6, D3, D4)
- `.claude/skills/_shared/scripts/pool-smell.ts` and its test
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces

```ts
export interface BanFile { phrase_patterns: string[]; phrase_repetition_threshold: number; }
export function loadPoolSmellBans(): BanFile;
export function smellPoolValues(values: string[], bans: BanFile): string[];
```

Keep the current signatures except for the removed field. `prepare-briefs.ts:523` runs pool-smell as a CLI, so keep its CLI entry behavior.

Owned paths:
- `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
- `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json`
- `.claude/skills/arch-define-entity/{scripts/generate-persona.ts,test/generate-persona.test.ts,kit/quickref.md}`
- `.claude/skills/_shared/scripts/{pool-smell.ts,pool-smell.test.ts}`
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
- `.claude/workspaces/seo/satellite-network/test/page-records.test.ts`

Lands first: nothing. Shared test resource: none.

## 5. Do-not

- Do not edit `write-satellite-content/**`, `write-satellite-batch`, the replay scripts or `orchestrator-wrapper.ts`. U1 owns them in a parallel worktree. Their tests that still read the deleted files go red in this worktree. That is expected: list them in the report and do not fix them.
- Do not edit `test-audit-satellite-network/**`, which U2 owns.
- Do not change `banned-transitions.json` or any voice pool. Persona output must stay byte-identical.
- Do not touch `.claude/hooks/checksums.json` (plan N1).
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.

The reasons above stay attached: parallel ownership and unchanged persona output.

## 6. Steps

1. Prove the intersection is empty. Save the `bun run test:entity-identity` result before any change.
2. pool-smell constant and test (AC2, AC3). Then the acceptance test (AC4) and page-records test (AC5).
3. generate-persona and its test, then the quickref (AC6-AC8). search-pools-citations (AC9). Delete both files (AC1).
4. Run:
   - `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts`
   - `bun run test:satellite-anatomy`
   - `bun run test:entity-identity`
   - `bun run test:satellite-network`
   - `bun run test:satellite-network-plan`
   - `bun run test:provider-discovery`
   - `bun run test:satellite-fixture-network`
   - `bun run hooks:typecheck`
   - the AC10 grep
   Record wall time for the commands that take minutes.
5. Deliberate break: remove the `phrase_patterns` check in `smellPoolValues` and show a pool-smell test turning red, then revert. Record it.
6. Commit. No co-author line. Add one `Test-Change: <path> <reason>` trailer per changed existing test file.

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
