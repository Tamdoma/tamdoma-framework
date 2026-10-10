# Implementation report: satellite-writing-brief

- Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2` (AKROGON_BASE)
- Committed head: `d201f3f2a253ee9bba13ba8cdaea7532e22bd428` on branch `satellite-writing-brief`
- Mode: delegated (`implement: subagents`). Wave 1 was U1, U2 and U3 in parallel. Wave 2 was U4. Briefs are in `implementation/brief-1.md` to `brief-4.md`.
- Diff: 131 files changed, 2540 insertions, 949 deletions.

## Commits

| Commit | Owner | Subject |
|---|---|---|
| 3fbc7af6d | U2 | Remove the satellite audit's check-llm-tic (2 Test-Change trailers) |
| dd1b92c93 | U3 | Delete llm-tic-bans and universal-bans lists (4 trailers) |
| 7fc22ebed | A | test: prove pool smell wiring through the pattern rule, not the token ban |
| a0a230f24 | U1 | write-satellite-content: one writing brief, no ban list (14 trailers) |
| f1c0f874b | A | docs: drop the stale banned-word future item from the satellite audit quickref |
| 992be5a8b | A | test: isolate write-satellite-content test files (`package.json`) |
| 5ba7fd5a2 | U4 | client-voice spine: satellite write seed, recorder and stage 4 case |
| 7b8208b68 | U4 | record-satellite-write-stage: wait for the forked slot to bind and print the error message |
| 814b8d598 | U4 | client-voice spine: record the satellite write run (sonnet-5-5 high, Summit seed) |
| d201f3f2a | A | hooks: refresh checksums for the leaf's edited and new hook tests |

No commit carries a co-author line (N3).

## Changed files and reasons

### U1: write-satellite-content brief (D1-D7)

- `data/page-brief.schema.json`, `scripts/prepare-briefs.ts`, `scripts/assemble-page.ts`, `scripts/verify-network.ts`: removed `banned_tokens` and the assembly and verify ban scans.
- `scripts/content-weaver-contract.ts`: removed the ban and reroll helpers, including `personaPromptFragment` and `bannedWordSystemPrompt`.
- Deleted `scripts/banned-word-fragment.ts` and its test.
- `kit/quickref.md`: added `## Writing brief` (voice, facts, job, clarity) and `## Anchor judgments`. Counts and bans are gone.
- `subroutines/targeted/page-kind-*.md` (15 files): each one carries the writing-brief line. `required_sections` and `optional_sections` were renamed to match the brief.
- `repair-paragraphs.md`, `repair-links.md`, `repair-review.md`: dropped `banned_token`.
- `SKILL.md`, `subroutines/phases/{prep,verify,finalize}.md`, `orchestrator-wrapper.ts`, `run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`: dropped the `banned_token_path` and `universal_voice_bans_path` input keys.
- New test `test/page-kind-brief-fields.test.ts` (C2). Its deliberate break turned it red, then green again after the restore.
- Updated tests and fixtures, with sources cited in the Test-Change trailers: assemble-page, batch-admission, content-batch-negative, content-batch-schemas, content-weaver-contract, finalize-network, verify-network, writer-handoff-no-layout-key, the readable-outbound-links briefs, two deleted ban fixtures, and hooks `orchestrator-wrapper.test.ts` and `validate-handoff-schema.test.ts`. Every change follows from the removed input or field (brief outcome C1).

### U2: audit tic check (D8)

- Deleted `check-llm-tic.ts`, `check-llm-tic.md` and `data/llm-tic-bans.json`.
- `audit-core.ts`: removed `checkLlmTic`, its dispatch and `perSiteCheckIds` entry, the three thresholds, and the prose helpers only it used.
- Updated `run-per-site.ts`, `SKILL.md`, `kit/quickref.md`, `test/run-fixtures.ts` and the `validate-handoff-schema` row to match.

### U3: pool smell and persona (D9)

- Deleted `arch-differentiate-satellite-anatomy/data/llm-tic-bans.json` and `arch-define-entity/data/voice-pools/universal-bans.json`.
- `pool-smell.ts`: `loadPoolSmellBans()` now returns a constant holding the 4 formulaic patterns and a 0.05 threshold. It no longer bans tokens.
- `generate-persona.ts` no longer reads universal-bans. A 600-persona byte comparison against base showed 0 differences.
- `arch-define-entity/kit/quickref.md` and `search-pools-citations.md`: removed the references to the deleted lists.
- Updated tests: pool-smell, generate-persona, acceptance and page-records.

### A: in-branch fixes

- `7fc22ebed`: `build-pools.test.ts` and `page-records-e2e.test.ts` used `delve` to prove the pool-smell wiring, which U3's token-ban removal made outdated. They now prove the same wiring with the formulaic pattern rule (`Top 7 Water Heaters`, `top-5-pipe-repair`, `Top 5 Repairs`). Source: brief outcome 1a, which removes token bans. These files sat outside U3's owned paths, so A made the change.
- `f1c0f874b`: removed the stale "Banned-word override path" future item from the audit quickref.
- `992be5a8b` (N5): `test:satellite-content` now runs `bun test --isolate`.
  - Without isolation, test files share the cwd and the cached repo root. The deletions changed the file order, and a temp root leaked into the schema load. The run failed with "Unhandled error between tests" and ENOENT on `<tmp>/prep-live-plan-*/.claude/schemas/operator-invariant.schema.yaml`.
  - The base full-folder run passed with 259 tests, so this was not red on base. It went through the repair path.
  - A per-file import fix was tried and reverted. `--isolate` matches `hooks:selftest`.
- `d201f3f2a` (N1, D14): `.claude/hooks/checksums.json` now has entries for the two edited hook tests and the new spine test. Other entries were already drifted at base and were left untouched.

### U4: spine stage 4 (D10-D13)

- Seed `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/`: network `summit-notes-2026-q4`, site-1, author Mara Ellison (ed-07), a physical therapy client in Summit NJ.
- Recorder `.claude/workflow/scripts/record-satellite-write-stage.ts`. Fix `7b8208b68` raised the dispatch-bind wait to 900s. Run 1's child took 162s and outran the old 120s wait.
- Recording `.../satellite-write/recording/` (bodies, briefs, chrome, dispatch-1, evidence, handoffs, manifest, meta, pages, verify) and a `README.md`.
- Spine `.claude/hooks/tests/client-voice-spine.test.ts`: the satellite case is live. Stages without merged owners are `test.todo`.
- `run-satellite-live-replay.ts`: added exports only, so the recorder can reuse `runBatchChunk` seams.

## Done-criteria proof (final head d201f3f2a)

Logs are in `implementation/logs/final-*.log`.

| Criterion | Proof | Result |
|---|---|---|
| C1 | `grep -rnE 'llm-tic-bans\|universal-bans\|check-llm-tic\|banned_token_path\|universal_voice_bans_path\|banned-word-fragment\|scanBannedParagraphs\|bannedWordSystemPrompt\|personaPromptFragment\|banned_tokens' .claude package.json --exclude-dir=node_modules` | exit 1, 0 lines (`final-c1-grep.log`) |
| C1 | all three list files absent (`ls`) | "No such file or directory" for each |
| C1 | `bun run test:satellite-content` | 253 pass, 0 fail, 19 files, 20s |
| C1, C4 | `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`: the satellite case asserts the recorded context has no ban list or reroll, then runs the real assemble, finalize and content-verify over the recorded pages | 5 pass, 8 todo, 0 fail |
| C2 | `bun test ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` | 3 pass, 0 fail |
| C2 | `grep -rn personaPromptFragment .claude --exclude-dir=node_modules` | exit 1, no match |
| C3 | quickref `## Writing brief` plus the D11 judged check in `implementation/judged-check.md` | All 4 recorded pages pass J1-J4. The planted Hollow Brook sales-voice page fails J1, J2 and J3 |
| C4 | verify-network and assemble-page tests (inside test:satellite-content) plus the spine satellite case | green, see above |
| C5 | recorder run 2 on `7b8208b68` | `meta.json`: launch slot meta-batch-slot-6, child `claude-sonnet-5-5`/`high`, `tier_checks` pass |
| C5 | `bun run hooks:selftest` (check) | 2501 pass, 10 todo, 0 fail, 176 files, 103s |
| C5 | `bun test --isolate` on satellite-live-replay-batch-phase, check-satellite-live-replay, run-satellite-update-replay and missing-blepsis-replay | 62 pass, 0 fail |
| C5 | `bun .claude/workflow/scripts/run-satellite-live-replay.ts --print-plan` | exit 0, prints all 13 steps |

Collateral suites (C1-C5), all exit 0:

| Suite | Result | Wall |
|---|---|---|
| test:audit-satellite-network | 14 pass | 125s |
| test:satellite-anatomy | 14 pass | 0s |
| test:entity-identity | 27 pass | 2s |
| pool-smell.test.ts | 10 pass | 0s |
| test:satellite-network | 74 pass | 25s |
| test:satellite-network-plan | 127 pass | 11s |
| test:provider-discovery | 62 pass | 0s |
| test:satellite-fixture-network | BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST and RENDERED_PAIRS all PASS | 5s |
| hooks:typecheck | `tsc --noEmit` clean | 2s |

### Configured checks (final head)

| Check | Exit | Wall | Log |
|---|---|---|---|
| parity | 0 (23 pass) | 1s | `final-parity.log` |
| contracts | 0 (`contracts: ok`) | 1s | `final-contracts.log` |
| test | 0 | 2s | `final-test.log` |
| test_changed (AKROGON_BASE set) | 0 | 1s | `final-test_changed.log` |
| selftest | 0 (2501 pass, 10 todo) | 103s | `final-selftest.log` |

`contracts` prints two warnings about `test-audit-backlink-portfolio/.../anti-ai-smell.md` `outputs_written`. That file is not in this diff.

`merge_checks` (`framework:verify`) was not run. That happens at merge.

## Slow run (recorder, C5)

- Grant: 2026-10-07 operator grant for client-voice-writing. It allows `claude -p` on `claude-sonnet-5-5` through the operator's existing login, with 1 consumer `write-sonnet-high`.
- Run 1: session `b964dd96-73ef-4c9a-99c3-3af724f957d3`, exit 1 after 175s. The dispatch-bind wait was 120s and the child took 162s.
- In-branch fix: `7b8208b68` raised the bind wait to 900s and made the recorder print the error message.
- Run 2: session `f567a145-5577-42f7-b408-a1f4013b43b3`, success in about 140s, on source revision `7b8208b68`. The result was committed as `814b8d598`, and A landed it with `--ff`.
- Stage 4 reused no earlier stages. Only the seed feeds it, and it feeds the spine satellite case.
- Blocked checks: none. Every check ran after the recording.
- Re-record trigger: a change to the writer prompt surface. Neither `814b8d598` (the recording itself) nor `d201f3f2a` (checksums only) changes it, so the recording stands for the final head.
- Created paths: `<u4-worktree>/.temp/client-voice/satellite-writing-brief/write-sonnet-high/consumer`. It was removed with the U4 worktree.
- Cleanup: `test ! -e .temp/client-voice/satellite-writing-brief` passed, and the jq count of matching `~/.claude.json` project entries is 0. U4 cleared run 1's trust keys by rewriting `~/.claude.json` through a jq copy.
- Left behind: session transcripts under `~/.claude/projects/*temp-client-voice*`. The cleanup grant did not name them.
- No full live replay was run (D12). Nothing was deployed, pushed or published, and no real client folder was read.

## Wave-1 suite wall times (pre-landing, `logs/w1-*.log`)

satellite-content took 19s and was red before the isolate fix. audit took 124s, satellite-network 24s, network-plan 11s and fixture-network 5s. The rest took 0-2s.

## Findings for review

- F2: `write-satellite-batch/SKILL.md` references `m.injectDilutors`, which does not exist. The line is already present at base, falls outside this leaf's scope, and is not fixed.
- F3: the seed uses the `blog_post` kind on an `info_or_blog` sitemap entry. This deviation is documented in the seed README.
- One weak spot in the judged check: home's line "Unconfirmed details are flagged in the post" (see `judged-check.md`).

## Known limitations and unverified criteria

- L1: `weaver_reroll_ceiling_per_run`, `banned_word_threshold_per_1k_words` and `sentence_length_variance_{min,max}` are still in config schema 0.6.0, but nothing reads them. Removing them needs a config version decision.
- L2: network footprint similarity is not proven (D11).
- L3: `_principles/principles-write.md` still names the humanizer banned-words rule. website-writing-brief owns that change (N6).
- R2: briefs written before this change still carry `banned_tokens` and fail schema validation until prep or verify reruns.
- U4's output contained text shaped like settings JSON. It was treated as data and nothing acted on it.

## Folded worker returns

- U1: 253 pass isolated, 70 pass in the hooks and replay bundle. The deliberate break in page-kind-brief-fields went red, then green.
- U2: test:audit-satellite-network passed (2m4.6s).
- U3: the persona draw showed 0 differences over 600 personas, and its suites passed. The delve-based tests outside its paths went red, and A fixed them in `7fc22ebed`.
- U4: seed, recorder and recording committed. Spine 5 pass, 8 todo. Selftest 2501 pass, 10 todo, 0 fail. Worktree removed.

## check.fix round 1 (2026-10-08)

Input: the `Handed to A` list in review-B.md, F1 only. B repaired F2 in `03207bd17` (test) and `012cdaaf5` (fix).

- Before: `012cdaaf5`. After: `df8557ed0`.
- Plan note N7 and sub-brief `implementation/brief-5.md`. One worker (U5) ran in `satellite-writing-brief-u5`, was landed with `git cherry-pick --ff`, and its worktree was removed.

### F1 repair

- Cause: an `info_or_blog` brief carries no topical facts, and the `blog_post` kind asked for "concrete advice". The writer had no defined alternative, so it stated general recovery claims as fact. My D11 J2 judged only numbers, timelines and quotes, so it passed them.
- `a2ae6a681`:
  - quickref `## Writing brief` gains the bullet "Anything those facts do not back is never stated as fact: no general claims about causes, risks, outcomes, costs, timelines or rules. Write it as what the author did (from `supplied_facts`) or as something the reader should check or ask."
  - `page-kind-blog_post.md` step 3 now asks for "concrete steps the reader can take, check or ask about, within the writing brief's facts".
  - The fact boundary and the seed are unchanged.
- `df8557ed0`: stage 4 re-recorded from one real run under the 2026-10-07 grant. This is a rerun after a code fix (grant run 3 overall: runs 1-2 at implement, run 3 here).
  - Session `42f4c971-144e-4b5c-bfa3-0f7503b0ac0b`, exit 0, 188s.
  - `meta.json`: `source_revision` a2ae6a681, child `claude-sonnet-5-5`/`high`, `tier_checks` pass.
  - The commit carries 19 `Test-Change:` trailers (16 modified and 3 deleted recording files), each citing review-B F1.
- Before and after proof is the D11 judgment in `implementation/judged-check.md`. The old knee page fails J2 on three quoted claims. All four new pages pass J1-J4. The planted Hollow Brook page is still rejected. Truth stays a model judgment by design, so no committed test asserts it.
- Cleanup: `test ! -e .temp/client-voice/satellite-writing-brief` passes, and the `~/.claude.json` trust-key count is 0. The new session transcript remains under `~/.claude/projects/*temp-client-voice*`.

### Proof on df8557ed0 (logs `implementation/logs/fix1-*.log`)

| Command | Result | Wall |
|---|---|---|
| parity, contracts, test, test_changed | all exit 0 | 1-10s |
| selftest | 2505 pass, 10 todo, 0 fail, 177 files | 189s |
| hooks:typecheck | exit 0 | 2s |
| spine `client-voice-spine.test.ts` | 5 pass, 8 todo | 1s |
| `record-satellite-write-stage.test.ts` (F2) | 4 pass | 0s |
| test:satellite-content | 253 pass | 20s |
| page-kind-brief-fields | 3 pass | 0s |
| replay suites | 62 pass | 2s |
| `--print-plan` | exit 0, 13 steps | 1s |
| C1 grep | exit 1, 0 lines | 0s |

The collateral suites (audit, anatomy, entity-identity, pool-smell, satellite-network, network-plan, provider-discovery and fixture-network) were not rerun. This round changed only two writer docs and the recording, and none of those suites reads them, so the d201f3f2a evidence stands.

Worker U5 return: both commits, one recorder run, the spine and selftest green, the cleanup checks pass. It skipped the brief's changed-test command, which A ran above. Its output contained text shaped like settings JSON. A treated it as data.
