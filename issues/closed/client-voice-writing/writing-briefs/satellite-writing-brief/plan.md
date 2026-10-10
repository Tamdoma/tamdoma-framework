# Plan: satellite-writing-brief

Debate: no. Synthesized by slot A from brief.md, design.md and the live worktree at base `b2a54c474`.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `learnings/LESSONS.md` lines on: grep absence checks self-matching (2026-09-27), prose-guard proof via literal interfaces plus outcome probes (2026-10-05), recorded consumer seed contract (2026-10-07), re-recorded files and `.claude/hooks/checksums.json` (2026-10-07), worktree needs `bun install` (2026-10-05), last-leaf integration defects (2026-09-29), missing guard evidence must fail (2026-09-29)
- Writer: `.claude/skills/write-satellite-content/{SKILL.md,kit/quickref.md,data/page-brief.schema.json}`, `scripts/{prepare-briefs.ts,assemble-page.ts,verify-network.ts,content-weaver-contract.ts,banned-word-fragment.ts}`, `subroutines/targeted/page-kind-*.md`, `subroutines/targeted/repair-paragraphs.md`, `subroutines/phases/{prep,finalize,verify}.md`, `.claude/skills/write-satellite-batch/SKILL.md`
- Audit: `.claude/skills/test-audit-satellite-network/{SKILL.md,kit/quickref.md,scripts/audit-core.ts,scripts/check-llm-tic.ts,scripts/run-per-site.ts,subroutines/validation/check-llm-tic.md,data/llm-tic-bans.json,test/run-fixtures.ts}`
- Lists and their readers: `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`, `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json`, `.claude/skills/_shared/scripts/pool-smell.ts`, `.claude/skills/arch-define-entity/scripts/generate-persona.ts:594-626`
- Live run machinery: `.claude/workflow/scripts/lib/session-trace.ts:127-230` (`launchSkillSession`, `checkChildTier`), `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`, `.claude/workflow/scripts/run-satellite-live-replay.ts` (content-writing batch dispatch, `runBatchChunk`), `.claude/workflow/scripts/record-composition-spine.ts` (writer recording precedent), `.claude/hooks/tests/fixtures/composition-spine/recordings/{README.md,write-content/meta.json}`
- Seed precedent: `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts:40-290` (minimal network: config, ledger, site, pools)
- Chart fixtures: `issues/chart/client-voice-writing/fixtures/satellite/{README.md,editorial-identity.json}`, `issues/chart/client-voice-writing/fixtures/website/` (the client, Hollow Brook Physical Therapy)

Gaps: `.claude/hooks/tests/client-voice-spine.test.ts` does not exist at base. No sibling stage owner has merged.

## Live findings

- F1. Readers of the two list files are exactly: `prepare-briefs.ts:71-76,627`, `verify-network.ts:90-95,282-289`, `banned-word-fragment.ts` (+ its test), `pool-smell.ts:32`, `arch-differentiate-satellite-anatomy/test/acceptance.test.ts:149`, `generate-persona.ts:597`, `generate-persona.test.ts:151,350`, `arch-define-entity/kit/quickref.md:29`, `search-pools-citations.md:34,39`, `orchestrator-wrapper.ts:57-58` (+ `hooks/tests/orchestrator-wrapper.test.ts:265-293`), `run-satellite-live-replay.ts:87-88,1154-1177`, `run-satellite-update-replay.ts:155-156,1302-1321,1752-1755`.
- F2. The audit's `check-llm-tic` reads a third list, `test-audit-satellite-network/data/llm-tic-bans.json` (`audit-core.ts:961`), and also halts on sentence-length variance (`:953-969`). `requiredThresholdFields` (`audit-core.ts:291-298`) demands `banned_word_threshold_per_1k_words`, `sentence_length_variance_min`, `sentence_length_variance_max`.
- F3. `personaPromptFragment`, `voiceSeedPromptFragment`, `bannedWordSystemPrompt`, `scanBannedParagraphs` (`content-weaver-contract.ts:255-470`) are called only by `content-weaver-contract.test.ts` and `banned-word-fragment.ts`.
- F4. All 15 page-kind subroutines read `persona_prompt_fragment`, `banned_word_prompt_fragment` and `target_word_count_band`. Most also read `page_kind_anatomy.<kind>`, and home/service read `persona_path`. None of these is a brief field (`page-brief.schema.json`, `additionalProperties: false`). The brief already carries `editorial_identity` (four fields), `supplied_facts`, `provider_context`. contact/about/thank_you already read `editorial_identity.*`.
- F5. `pool-smell.ts` uses the list file for three things: `banned_tokens` substring hits, `phrase_patterns` (formulaic slug shapes) and `phrase_repetition_threshold`. Only `banned_tokens` is a word ban.
- F6. `banned-transitions.json` ∩ `universal-bans.json` = ∅ (240 entries checked), so dropping the universal filter in `generate-persona.ts` leaves every drawn persona byte-identical.
- F7. No committed recording consumes the removed inputs. The update replay's `canned-llm-output/` is keyed on cadence prompt templates (`run-satellite-update-replay.ts:1536-1556`), and `fixtures/satellite-live-replay/*.json` are synthetic receipts for the checker.
- F8. `.claude/hooks/checksums.json` pins `tests/orchestrator-wrapper.test.ts` and `tests/validate-handoff-schema.test.ts`.

## Decisions

- D1. Delete both list files and `test-audit-satellite-network/data/llm-tic-bans.json`. Also delete `banned-word-fragment.ts` and its test, `scanBannedParagraphs`, `bannedWordSystemPrompt`, `personaPromptFragment`, `voiceSeedPromptFragment` and the then-unused `suppliedFactsLines` together with their test cases. Delete the brief field `banned_tokens` (schema required list, `prepare-briefs.ts` `SiteInputs.bannedTokens`, `verify-network.ts` repair briefs, `assemble-page.ts:130,300-302` scan) and the `verify-network.ts:538` paragraph scan. Delete the `banned_token_path` and `universal_voice_bans_path` inputs from `write-satellite-content/SKILL.md` and `subroutines/phases/{prep,finalize,verify}.md`, and from every handoff builder (`orchestrator-wrapper.ts`, both replay scripts, the tests `batch-admission.test.ts`, `writer-handoff-no-layout-key.test.ts`). Brief criterion 2 offers "deleted" for `personaPromptFragment`: the writer reads `editorial_identity` from the brief directly, so a second persona producer would be a duplicate.
- D2. Remove `check-llm-tic` whole (subroutine, script, `runNamedCheck` branch, `perSiteCheckIds` entry, `checkLlmTic`, its SKILL catalog row, quickref `LLM_TIC_DETECTED` row and the three threshold rows, `run-per-site.ts` halt-code comment, the `validate-handoff-schema.test.ts:4554` row, and the four `LLM_TIC_DETECTED` fixture cases plus the two "passes" cases that exist only for it). Drop the three threshold names from `requiredThresholdFields`. The sentence-variance halt goes with it because it is the same mechanics gate. Keep `sentenceLengthsFromBlocks`, `proseBlockTexts` and `coefficientOfVariation` only if another caller remains, and delete them otherwise.
- D3. Pool smell keeps its footprint checks and loses only the word ban. `phrase_patterns` and `phrase_repetition_threshold` move into `pool-smell.ts` as one typed constant that `loadPoolSmellBans()` returns, so its six callers stay unchanged. `BanFile` loses `banned_tokens`, and `smellPoolValues` loses the token loop. Update `acceptance.test.ts` (use `loadPoolSmellBans()`, drop the `delve` case) and `page-records.test.ts` (drop `banned_tokens` from both `BanFile` literals and the token case if any). Fix `search-pools-citations.md:34,39` to point at the pool-smell gate.
- D4. `generate-persona.ts` stops reading `universal-bans.json` and drops the `universalSet` filter. By F6 the output is unchanged. The test's file mock and hit list drop the name. `arch-define-entity/kit/quickref.md` loses the `## Universal Bans` section.
- D5. One writing brief, defined once: replace `## Banned tokens and anchor judgments` in `write-satellite-content/kit/quickref.md` with `## Writing brief` plus a kept `## Anchor judgments` paragraph. The quickref is the parent kit injected into every `write-satellite-batch` worker. The writing brief states:
  - voice comes from the brief's `editorial_identity` (`site_reason`, `topic_focus`, `research_method`, `voice`) and is the publication's own voice, never the client's
  - facts come only from `supplied_facts` and `provider_context` (plus the page's own subject entities and the proper-noun allowlist)
  - the page's job comes from its page-kind subroutine
  - sentences are plain and clear
  - there are no counts and no bans
- D6. Page-kind subroutines read only brief fields. In all 15 `page-kind-*.md`, replace the `persona_prompt_fragment` / `banned_word_prompt_fragment` / `page_kind_anatomy.<kind>` / `target_word_count_band` lines with "Write in the voice and from the facts the quickref's writing brief names." Drop `target_word_count_band` from the input lists and validations, the `blog_post` "H2 section count is 3 to 5" check, and every `from persona_path` phrase. Keep section order, link contracts (`dilutors[]` once each, `dilutor_link_count`, sentinel rules), the allowlist and refusal rules, because criterion 4 depends on them. Persona reads become `editorial_identity.<field>` and `supplied_facts.<field>` only. `write-satellite-content/SKILL.md` catalog column "persona fragment" becomes "editorial_identity".
- D7. `repair-paragraphs.md` drops the `banned_token` item and its resolution. Proper-noun, number, link and evidence items stay. `write-satellite-batch/SKILL.md` keeps its assembly loop wording, which already speaks only of flagged paragraphs.
- D8. The satellite config schema stays at `0.6.0`. `weaver_reroll_ceiling_per_run`, `banned_word_threshold_per_1k_words` and `sentence_length_variance_{min,max}` become unread keys. Removing them needs a config version bump, and `_schema_version` says a mismatch "halts config loading; no upgrade step exists", which would halt every live network config. That is outside this leaf's owned surfaces. This is a recorded open limitation (L1), not a reader: no code reads them after D1/D2.
- D9. The brief schema keeps `_schema_version: 1.0.0` and drops `banned_tokens` from `required` and `properties`. Briefs are run-scoped and are rewritten by every prep and verify run, so the only effect is a resume over pre-update briefs (R2).
- D10. The spine stage 4 satellite case is a recorded real run plus real scripts:
  - Seed: committed invented network `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/`, built on the `prepare-briefs.test.ts` seed shape. Every file is marked FIXTURE. It has one `info_or_blog` site "Summit Movement Notes" in Summit NJ. Its persona `editorial_identity` is the chart fixture ed-07 verbatim. The client is Hollow Brook Physical Therapy. The sitemap has four pages: `home` with a body `client_link`, `about`, `blog_post`, `contact`, and two dilutors on non-contact pages. `supplied_facts` carries an author name and background. Pools pass the smell gate, and providers.json has no Summit geography (`provider_context: null`). The website chart fixture is copied into the consumer's `.spec/shared/business/` so the run shows the writer ignores it.
  - Recorder: `.claude/workflow/scripts/record-satellite-write-stage.ts`:
    1. Builds a scratch consumer at `.temp/client-voice/satellite-writing-brief/write-sonnet-high`, the way `createReplayConsumer` does: clean tree, git archive of HEAD, injector rewrite, trust accepted, `availableModels` listing `claude-sonnet-5-5`. The child env drops `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` and `CLAUDE_CODE_EFFORT_LEVEL`.
    2. Copies the seed and runs the real `prepare-briefs.ts`, which emits batch-lane handoffs.
    3. Dispatches the real `write-satellite-batch` through its sonnet slot (`meta-batch-slot-6..10`) with `launchSkillSession`, reusing the live replay's batch dispatch. Batch writers are never proved by direct text.
    4. Runs the real `finalize-network.ts`, then `verify-network.ts` (content-verify).
    5. Proves the child's model and effort with `checkChildTier` against the child transcript.
    6. Writes the recording last: `meta.json` with capture command, source revision, `recorded_at_utc`, claude version and pin, plus handoff, briefs, child transcript, hook captures, bodies, evidence, pages and the verify result.
  - Spine: `.claude/hooks/tests/client-voice-spine.test.ts`. Create it when absent, with stage rows 1-6 and one case slot per stage-4 lane. A stage or lane case with no merged owner is a `test.todo` naming its owners, so it is reported blocked and never passes. When a sibling has already created it, add this case to its structure instead. The satellite case:
    1. Copies the seed to a temp repo and runs the real `prepare-briefs.ts`, then asserts the briefs parse-equal the recorded briefs. A prep change forces a re-record.
    2. Asserts no brief has `banned_tokens` and each carries `editorial_identity` equal to ed-07.
    3. Asserts the recorded spawned context (the child transcript's injected skill text) has no `banned_tokens`, `banned_word_prompt_fragment` or ban-list block, and no `BANNED_WORD_REROLL` or `WEAVER_REROLL` anywhere.
    4. Runs `checkChildTier` on the recorded child transcript and requires `claude-sonnet-5-5`/`high`.
    5. Replays the recorded bodies and evidence through the real `assemble-page.ts`, `finalize-network.ts` and `verify-network.ts`, and requires an accepted verify with the injected client link, dilutor links and allowlist intact.

    At base no satellite diagnostic stand-in exists. If a sibling added one, it is deleted in this unit.
- D11. Self-made judged check, done by the implementing seat on the recorded run and written to the implementation report:
  - Acceptable: the four recorded pages read as Summit Movement Notes (ed-07 voice: curious, specific about places, honest about limits) and state only seed facts.
  - Unacceptable: one page the seat writes in Hollow Brook's sales voice from `fixtures/website` is rejected by the same check, with the reason.
  - Unproven: network footprint similarity, which stays with test-audit-satellite-network's similarity check.

  This judgment is never committed as a test.
- D12. The two live replay scripts get their handoff inputs edited (D1). By F7 no recorded input they replay changes, so no re-record runs. Their stubbed suites (`satellite-live-replay-batch-phase.test.ts`, `check-satellite-live-replay.test.ts`, `run-satellite-update-replay.test.ts`, `missing-blepsis-replay.test.ts`) plus `--print-plan` (no sessions) prove the edit. A full live replay is outside the grant's operations.
- D13. Fail-first:
  - (a) Before deleting `banned-word-fragment.test.ts`, the ban cases in `content-weaver-contract.test.ts`, the `acceptance.test.ts` `delve` case and the audit `LLM_TIC_DETECTED` cases, record in the implementation report one line per deleted test with the reason "outdated expectation: rule removed by scope 1a".
  - (b) Show one deliberate break per new check turning red, then revert: re-add `banned_tokens` to one prepared brief so spine D10 assertion 2 fails, and put `persona_prompt_fragment` into one page-kind subroutine so the U1 field test fails.
- D14. `.claude/hooks/checksums.json`: update only the entries of hook files this leaf edits or adds (`tests/orchestrator-wrapper.test.ts`, `tests/validate-handoff-schema.test.ts`, `tests/client-voice-spine.test.ts` if the generator scope includes it), surgically, never a full regeneration.

## Interfaces

```ts
// _shared/scripts/pool-smell.ts
export interface BanFile { phrase_patterns: string[]; phrase_repetition_threshold: number; }
export function loadPoolSmellBans(): BanFile; // returns the in-file constant
export function smellPoolValues(values: string[], bans: BanFile): string[]; // no token loop

// write-satellite-content/scripts/prepare-briefs.ts
interface SiteInputs { /* bannedTokens removed */ }
function siteInputs(artifactRoot: string, siteId: string, targetCity: string,
  dossier: ProvidersDossier, suppliedFacts: SuppliedFacts | undefined): SiteInputs;

// write-satellite-content/scripts/verify-network.ts: loaded inputs lose bannedTokens
// write-satellite-content/scripts/assemble-page.ts: Brief type loses banned_tokens

// workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts: built inputs lose
// banned_token_path and universal_voice_bans_path

// workflow/scripts/record-satellite-write-stage.ts
//   bun .claude/workflow/scripts/record-satellite-write-stage.ts [--keep-scratch]
//   exits 1 on dirty tree, failed tier check, failed verify, or missing hook captures; writes the recording last
```

Brief JSON required keys after this leaf: `_schema_version, site_id, slug, page_kind, url_path, title, schema_payload_path, dilutors, proper_noun_allowlist, provider_context, editorial_identity`.

## Checklist

### Wave 1

U1. Writer brief, prep and repair
- Owns:
  - `.claude/skills/write-satellite-content/**`
  - `.claude/skills/write-satellite-batch/SKILL.md`
  - `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
  - `.claude/hooks/tests/orchestrator-wrapper.test.ts`
  - `.claude/workflow/scripts/run-satellite-live-replay.ts`
  - `.claude/workflow/scripts/run-satellite-update-replay.ts`
- Decisions: D1 (writer side), D5, D6, D7, D9, D12, D13a/b (field test).
- Adds `write-satellite-content/test/page-kind-brief-fields.test.ts`. It checks literal interfaces only. Every `editorial_identity.<x>` and `supplied_facts.<x>` named in `subroutines/**/*.md` exists in `page-brief.schema.json`. None of `persona_prompt_fragment`, `banned_word_prompt_fragment`, `persona_path`, `target_word_count_band`, `page_kind_anatomy`, `banned_token` appears in `subroutines/` or `kit/`. The literals are built by concatenation so the test cannot match itself (lesson 2026-09-27). It also checks that `inject-context.ts write-satellite-batch <handoff> --page 1..10` output for a create handoff over a real prepared brief contains no `banned_tokens` key and no ban-list text.
- Shared test resource: none. Prerequisites: none.

U2. Audit check removal
- Owns:
  - `.claude/skills/test-audit-satellite-network/{SKILL.md,kit/quickref.md,scripts/audit-core.ts,scripts/check-llm-tic.ts,scripts/run-per-site.ts,subroutines/validation/check-llm-tic.md,data/llm-tic-bans.json,test/run-fixtures.ts}`
  - `.claude/hooks/tests/validate-handoff-schema.test.ts`
- Decisions: D2, D13a.
- Shared test resource: none. Prerequisites: none.

U3. Lists, pool smell, persona
- Owns:
  - `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`
  - `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
  - `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json`
  - `.claude/skills/arch-define-entity/{scripts/generate-persona.ts,test/generate-persona.test.ts,kit/quickref.md}`
  - `.claude/skills/_shared/scripts/{pool-smell.ts,pool-smell.test.ts}`
  - `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
  - `.claude/workspaces/seo/satellite-network/test/page-records.test.ts`
- Decisions: D1 (file deletion), D3, D4, D13a.
- Shared test resource: none. Prerequisites: none.

U1, U2 and U3 own disjoint paths and none waits on another. The end-of-wave reader grep (C1) proves the set is closed.

### Wave 2

U4. Spine stage 4 satellite: seed, recorder, recording, spine case
- Owns:
  - `.claude/workflow/scripts/record-satellite-write-stage.ts`
  - `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/**`, including `README.md` with recapture steps
  - `.claude/hooks/tests/client-voice-spine.test.ts`
  - the D14 entries of `.claude/hooks/checksums.json`
- Decisions: D10, D11, D13b (spine break), D14.
- Shared test resource: the operator's Claude Code login (grant 2026-10-07) and scratch `.temp/client-voice/satellite-writing-brief/`.
- Prerequisites: U1, U2, U3. The recording runs once, on the committed final tree.
- Order inside U4:
  1. Write seed, recorder and spine case, and commit.
  2. Run the recorder once.
  3. Commit the recording.
  4. Run the spine.
  5. Judge D11.
  6. Clean up the scratch folder and trust entries.

### Docs affected

- `.claude/skills/write-satellite-content/kit/quickref.md`: writing brief replaces the ban section (D5).
- `.claude/skills/write-satellite-content/SKILL.md`: inputs and catalog column (D1, D6).
- `.claude/skills/write-satellite-content/subroutines/phases/{prep,finalize,verify}.md`: input manifests (D1).
- `.claude/skills/write-satellite-content/subroutines/targeted/{page-kind-*.md,repair-paragraphs.md}`: D6, D7.
- `.claude/skills/test-audit-satellite-network/SKILL.md` and `kit/quickref.md`: catalog row, halt code, threshold rows (D2).
- `.claude/skills/arch-define-entity/kit/quickref.md`: Universal Bans section removed (D4).
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`: self-check target (D3).
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/README.md`: new recapture doc (D10).
- No human doc (`.claude/README.md`, `docs/`) mentions these surfaces.

## Done-criteria proof

Run `bun install --frozen-lockfile` in the worktree before any check (lesson 2026-10-05).

| # | Proof command | Catches | Size | Rerun when |
|---|---|---|---|---|
| C1 | `grep -rnE 'llm-tic-bans\|universal-bans\|check-llm-tic\|banned_token_path\|universal_voice_bans_path\|banned-word-fragment\|scanBannedParagraphs\|bannedWordSystemPrompt' .claude package.json --exclude-dir=node_modules` returns nothing (literals in tests concatenated) and both list files are absent | a surviving reader, input key or deleted-file reference | seconds | any U1-U3 edit |
| C1 | `bun test ./.claude/skills/write-satellite-content/test/` | brief or handoff still carrying bans, assembly/verify ban scan, reroll code path | seconds | U1 edit |
| C1 | spine satellite case, assertion 3 (recorded spawned context and transcript have no ban list or reroll) | a real writer context still receiving bans | seconds | re-record |
| C2 | `bun test ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` | a page-kind reading a persona field the brief lacks | seconds | subroutine or brief schema edit |
| C2 | `grep -rn 'personaPromptFragment' .claude` returns nothing | a second, unused persona producer | seconds | U1 edit |
| C3 | quickref `## Writing brief` review, plus the D11 judged check (acceptable ed-07 pages pass, the planted Hollow Brook sales-voice page fails) recorded in the implementation report | brief missing a voice, fact, job or clarity clause, or still carrying counts or bans; writer adopting the client's voice | minutes | quickref or page-kind edit, re-record |
| C4 | spine satellite case, assertion 5 (real assemble, finalize and content-verify over recorded pages) plus `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | injected client link, assembly markers, dilutors or allowlist broken | seconds | U1 or U4 edit |
| C5 | `bun .claude/workflow/scripts/record-satellite-write-stage.ts` once on the final commit (meta.json shows `claude-sonnet-5-5`/`high` from `checkChildTier`) | wrong child tier, failed real write, failed verify | tens of minutes, unknown upper bound | any change to the writer prompt surface (U1 docs, quickref, prep script) after recording |
| C5 | `bun run hooks:selftest` | spine stage 4 satellite not blocking, an unmerged stage reported as passed, any other hook test broken | minutes | U4 edit, rebase |
| C5 | `bun test ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts ./.claude/hooks/tests/check-satellite-live-replay.test.ts ./.claude/workflow/scripts/run-satellite-update-replay.test.ts ./.claude/workflow/scripts/missing-blepsis-replay.test.ts` and `bun .claude/workflow/scripts/run-satellite-live-replay.ts --print-plan` | replay scripts' handoff shape broken by input removal | seconds to minutes | U1 replay-script edit |
| C1-C5 | `bun run test:audit-satellite-network`, `bun run test:satellite-anatomy`, `bun run test:entity-identity`, `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts`, `bun run test:satellite-network`, `bun run test:satellite-network-plan`, `bun run test:provider-discovery`, `bun run test:satellite-fixture-network` | collateral breakage in audit, pool smell, persona draw, page records, planner, fixture network | minutes | U2 or U3 edit |
| all | repo `checks`: `test` (`hooks:parity` + `contracts:verify`), `selftest`; plus `bun run hooks:typecheck`, `bun run skills:scan` | contract, catalog/subroutine and typing drift | minutes | any commit |

No merge_checks or whole-suite requirement is added beyond what the brief names.

Restart boundaries for the slow run (C5 recorder): a dirty tree aborts before any session. A failed session or verify leaves the scratch folder for diagnosis, and a rerun starts from consumer build after a code fix (grant bound: reruns only after a code fix). The recording is written only after every step passes. Cleanup runs on success and on failure: delete `.temp/client-voice/satellite-writing-brief/` and remove `~/.claude.json` project entries under it. Absence check: `test ! -e .temp/client-voice/satellite-writing-brief && jq -r '.projects | keys[]' ~/.claude.json | grep -c '.temp/client-voice/satellite-writing-brief'` prints 0.

## Grant use

Grant 2026-10-07 (operator, "1 ok" / "1a | 2a |"): `claude -p` on `claude-sonnet-5-5` through the operator's existing login. It covers the launchSkillSession writing run, spine stage 4 recording and scratch cleanup, at most 6 scratch consumers named `.temp/client-voice/satellite-writing-brief/<case>-<pin>`, one run per operation on the final commit. This plan uses 1 consumer (`write-sonnet-high`). The implementing seat records the grant reference, session ids and created paths in its report. A full live replay is not a granted operation and is not run (D12). No credential variable is named by the design. `akrogon status` lists no `Missing:` lines.

## Risks and open limitations

- R1. The recorded run may surface unknown-proper-noun findings for nearby towns (Chatham, Madison) because the allowlist holds only client, city, author and page subjects. Assembly makes the writer fix them in-session. If the writer cannot, the seed's sitemap subjects carry the towns. The allowlist builder is not changed.
- R2. A network paused mid-content-phase across the factory update holds briefs with `banned_tokens`. Those briefs fail schema validation until prep or verify reruns and rewrites them.
- R3. Sibling writing-brief leaves may create `client-voice-spine.test.ts` first. The merge slot then rebases this case into their structure, per D10.
- L1. `weaver_reroll_ceiling_per_run`, `banned_word_threshold_per_1k_words` and `sentence_length_variance_{min,max}` remain in config schema 0.6.0 and its examples and fixtures, now unread (D8). Removing them needs a config version and migration decision outside this leaf.
- L2. Network footprint similarity is not proven by this leaf (D11).

## Notes for review

- Brief vs design: none conflict. The design's owned list names `verify-network.ts` "ban use" and `content-weaver-contract.ts :255-280`. This plan also removes `assemble-page.ts`'s scan and the other dead helpers in `content-weaver-contract.ts` (F3), because they are readers of the same field.

## Implementation notes (2026-10-08)

- N1 (refines D14): no test or check reads `.claude/hooks/checksums.json` (only `generate-checksums.ts` writes it). Workers do not touch it. A updates the affected entries on the lane after the last unit lands.
- N2 (refines D10): the U4 worker commits seed, recorder and spine case, then runs the recorder once in its own worktree on that commit and commits the recording. A lands both with `git cherry-pick --ff` onto the unchanged lane HEAD, so the recorded `source_revision` is a lane commit.
- N3: commits carry no co-author line (operator rule). Every commit that changes an existing test file (path rule in akrogon `src/test-files.ts`: a `test`/`tests`/`fixture(s)` segment or a `*.test.*` name) ends with one `Test-Change: <path> <source and reason>` trailer per such file.
- N4 (refines grant use): the scratch consumer path `.temp/client-voice/satellite-writing-brief/write-sonnet-high` is relative to the worktree that runs the recorder (the U4 worker worktree). Cleanup removes that folder and its `~/.claude.json` project entries.
- N5 (refines C1 proof command): `test:satellite-content` runs `bun test --isolate`, matching `hooks:selftest`. Without isolation, test files share cwd and the cached repo root. The file deletions reordered the run, and a temp root leaked into `operator-invariants.ts`'s schema load.
- N6: `_principles/principles-write.md` (injected into every `write-*` skill) still names the humanizer `banned-words` rule in one line. website-writing-brief owns its removal from writing lanes, so this leaf records it as limitation L3 and does not edit it.

## Implementation notes (2026-10-08, check.fix round 1)

- N7 (refines D5, D6 and D11, for review-B F1): an `info_or_blog` site's brief carries no topical facts. `supplied_facts` holds only author fields, and `provider_context` is null without providers. The `blog_post` kind still asked for "concrete advice", so the recorded writer filled the page with general recovery claims. The writing brief gains one clause: a claim the brief's facts do not back is never stated as fact. The page states what the author did (from `supplied_facts`) or what the reader should check or ask instead. `page-kind-blog_post.md` asks for steps the reader can take, check or ask about, within the writing brief's facts. The fact boundary is unchanged and the seed is unchanged. The stage is then re-recorded once under the grant (a rerun after a code fix). D11's J2 is judged claim by claim: every statement about causes, risks, outcomes, costs, timelines or rules must trace to a brief fact.
