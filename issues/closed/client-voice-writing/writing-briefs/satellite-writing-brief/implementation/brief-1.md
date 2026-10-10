# Brief 1 (U1): writer brief, prep and repair

## 1. Goal

The satellite writer gets one writing brief and no ban list. Plan decisions: D1 (writer side), D5, D6, D7, D9, D12, D13. Brief done-criteria 1-4 on the writer side.

## 2. Acceptance criteria

1. No writer brief, handoff, repair brief or prompt carries `banned_tokens`, `banned_token_path` or `universal_voice_bans_path`. `page-brief.schema.json` no longer has `banned_tokens` in `required` or `properties`, and `_schema_version` stays `1.0.0`.
2. `banned-word-fragment.ts` and `test/banned-word-fragment.test.ts` are deleted. `content-weaver-contract.ts` loses `scanBannedParagraphs`, `bannedWordSystemPrompt`, `personaPromptFragment`, `voiceSeedPromptFragment` and the then-unused `suppliedFactsLines`. `EditorialIdentity`, `SuppliedFacts` and `normalizeSuppliedFacts` stay. No `BANNED_WORD_REROLL_EXHAUSTED` or `WEAVER_REROLL_CEILING_EXCEEDED` remains anywhere in the writer.
3. `assemble-page.ts` and `verify-network.ts` no longer scan paragraphs for banned tokens or emit `banned_token` findings. `verify-network.ts` no longer loads either list or halts with `BANNED_TOKENS:`.
4. `kit/quickref.md` replaces `## Banned tokens and anchor judgments` with `## Writing brief` and a kept `## Anchor judgments` section (keep the existing anchor-judgment text). The writing brief states:
   - voice comes from the brief's `editorial_identity` (`site_reason`, `topic_focus`, `research_method`, `voice`) and is the publication's own voice, never the client's
   - facts come only from `supplied_facts` and `provider_context`, plus the page's own subject entities and the proper-noun allowlist
   - the page's job comes from its page-kind subroutine
   - sentences are plain and clear
   - there are no word counts and no banned-word lists
5. All 15 `subroutines/targeted/page-kind-*.md` files read only brief fields:
   - The `persona_prompt_fragment`, `banned_word_prompt_fragment`, `page_kind_anatomy.<kind>` and `target_word_count_band` lines are replaced by one line: "Write in the voice and from the facts the quickref's writing brief names."
   - `target_word_count_band` is gone from inputs and validations.
   - The `blog_post` rule "H2 section count is 3 to 5" and the article rule "Target word count band is respected" are gone.
   - Every `from persona_path` phrase is gone.
   - Section order, `dilutors[]` link rules, `dilutor_link_count`, sentinel rules, allowlist and refusal rules stay unchanged.
   - Any persona read is `editorial_identity.<field>` or `supplied_facts.<field>`.
   - The `SKILL.md` catalog column "persona fragment" becomes "editorial_identity".
6. `subroutines/targeted/repair-paragraphs.md` drops the `banned_token` item and its resolution. All other items stay.
7. The `banned_token_path` and `universal_voice_bans_path` inputs are removed from:
   - `write-satellite-content/SKILL.md` required inputs
   - `subroutines/phases/{prep,finalize,verify}.md`
   - `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (and `.claude/hooks/tests/orchestrator-wrapper.test.ts:265-293`)
   - `.claude/workflow/scripts/run-satellite-live-replay.ts:87-88,1154-1177`
   - `.claude/workflow/scripts/run-satellite-update-replay.ts:155-156,1302-1321,1752-1755` (including their `verified_inputs` lists)
   - tests `batch-admission.test.ts:109-117` and `writer-handoff-no-layout-key.test.ts:24-44`
8. New `test/page-kind-brief-fields.test.ts` checks literal interfaces:
   - (a) Every `editorial_identity.<x>` and `supplied_facts.<x>` named in `write-satellite-content/subroutines/**/*.md` is a property of that object in `data/page-brief.schema.json`.
   - (b) None of `persona_prompt_fragment`, `banned_word_prompt_fragment`, `persona_path`, `target_word_count_band`, `page_kind_anatomy`, `banned_token` appears in `write-satellite-content/{subroutines,kit}/**` or `write-satellite-batch/SKILL.md`. Build these literals by string concatenation so the test file cannot match itself.
   - (c) For a create handoff over a real `prepare-briefs.ts` brief (reuse the `prepare-briefs.test.ts` seed helpers), `inject-context.ts write-satellite-batch` output contains no `banned_tokens` key and no ban-list text. Find how `inject-context.ts` is called in existing write-satellite-batch tests and copy that.
9. Deliberate break, recorded in the report: put `persona_prompt_fragment` into one page-kind file and show test 8 turning red, then revert.
10. Deleted tests are listed in the report, one line each, with the reason "outdated expectation: rule removed by brief scope 1a". This covers `banned-word-fragment.test.ts`, the ban/persona-fragment cases in `content-weaver-contract.test.ts:372-394,465-545`, and any `banned_token` assembly/verify cases.

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/satellite-writing-brief/{brief.md,design.md,plan.md}` (sections F1-F7, D1, D5-D7, D9, D12)
- `.claude/skills/write-satellite-content/{SKILL.md,kit/quickref.md,data/page-brief.schema.json}`
- `scripts/{prepare-briefs.ts,assemble-page.ts,verify-network.ts,content-weaver-contract.ts}`
- `subroutines/targeted/page-kind-*.md`, `subroutines/targeted/repair-paragraphs.md`
- `.claude/skills/write-satellite-batch/SKILL.md`
- Pattern to copy for test 8(c): `test/prepare-briefs.test.ts` seed helpers
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces

Known reader sites:

- `prepare-briefs.ts`:
  - `:49` imports `buildBannedWordFragment`
  - `:71-76` BANNED_TOKEN_PATH / UNIVERSAL_BANS_PATH
  - `SiteInputs.bannedTokens` `:190`
  - `siteInputs(...)` `:196-227` drops its `bannedTokens` parameter
  - `:627,638`
  - `briefJson` `:777-801` drops `banned_tokens`
  - `:523` still runs the pool-smell CLI, which stays
- `assemble-page.ts`: `:5` comment, `:130` brief type field, `:300-302` scan.
- `verify-network.ts`:
  - `:58` import
  - `:90-95` paths
  - `:269,282-289` load and halt
  - `:538-542` finding
  - `:1073,1092` repair briefs
- `content-weaver-contract.ts`: `:255-285`, `:394`, `:445`, `:467` and the private helpers.
- Tests to edit:
  - `content-weaver-contract.test.ts:18,34,38,41,372-394,465-545`
  - `content-batch-schemas.test.ts:39`
  - `content-batch-negative.test.ts:357` (lists `banned-word-fragment.ts`)
  - `assemble-page.test.ts:84`
  - `finalize-network.test.ts:275`
  - `verify-network.test.ts:173,260`
  - `test/fixtures/readable-outbound-links/briefs/*.json`, which drop `"banned_tokens": []`

Brief required keys after this change: `_schema_version, site_id, slug, page_kind, url_path, title, schema_payload_path, dilutors, proper_noun_allowlist, provider_context, editorial_identity`.

Owned paths:
- `.claude/skills/write-satellite-content/**`
- `.claude/skills/write-satellite-batch/SKILL.md`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/hooks/tests/orchestrator-wrapper.test.ts`
- `.claude/workflow/scripts/run-satellite-live-replay.ts`
- `.claude/workflow/scripts/run-satellite-update-replay.ts`

Lands first: nothing. Shared test resource: none.

## 5. Do-not

- Do not delete the list files or touch `pool-smell.ts`, `generate-persona.ts` or the audit skill. Units U2 and U3 own them in parallel worktrees, and editing them causes merge conflicts.
- Do not touch `.claude/hooks/checksums.json`. A updates it at the end (plan N1).
- Do not edit the satellite config schema or its `weaver_reroll_ceiling_per_run`/threshold keys. That needs a config version bump outside this leaf (D8).
- Do not change committed recordings under `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/`. They do not consume the removed inputs (F7).
- Do not run any live `claude -p` session or a full live replay. These are not granted to this unit.
- Do not change link, sentinel, dilutor or allowlist behavior, because brief criterion 4 depends on them.
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.

The reasons above stay attached: parallel ownership, the config version, the grant scope and criterion 4.

## 6. Steps

1. Write test 8 first. Run `bun test ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` and record it red.
2. Schema and prep (AC1). Update the fixtures and briefs tests.
3. Assembly, verify and content-weaver-contract deletions (AC2, AC3). Delete their tests (AC10).
4. Quickref writing brief (AC4), page kinds and SKILL catalog (AC5), repair (AC6).
5. Input keys in docs, wrapper and replay scripts, and their tests (AC7).
6. Run test 8 green. Do the deliberate break (AC9).
7. Run:
   - `bun test ./.claude/skills/write-satellite-content/test/`
   - `bun test .claude/hooks/tests/orchestrator-wrapper.test.ts .claude/hooks/tests/satellite-live-replay-batch-phase.test.ts .claude/hooks/tests/check-satellite-live-replay.test.ts ./.claude/workflow/scripts/run-satellite-update-replay.test.ts ./.claude/workflow/scripts/missing-blepsis-replay.test.ts`
   - `bun run hooks:typecheck`
   - `grep -rnE 'banned_token|universal_voice_bans_path|banned-word-fragment|scanBannedParagraphs|personaPromptFragment|bannedWordSystemPrompt' .claude/skills/write-satellite-content .claude/skills/write-satellite-batch .claude/workspaces/seo/satellite-network/scripts .claude/workflow/scripts .claude/hooks/tests/orchestrator-wrapper.test.ts`, which must return only literal-concatenation pieces in test 8, if any
8. Commit. No co-author line. Add one `Test-Change: <path> <reason>` trailer per changed existing test or fixture file (any path with a `test`/`tests`/`fixtures` segment or a `*.test.*` name). Deleted test files count too.

Advisory size: about 40 files and under 160 turns.

## 7. Commands

Run `bun install --frozen-lockfile` once in the worktree first. Changed-test command:

```
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Report

Return the commit ID and these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
