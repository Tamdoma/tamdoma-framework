# Shortage and recording

All three questions are the operator's. Questions 1 and 2 change what blocks (signposts `## Taken`, 2026-11-11 direction: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks). Question 3 is a paid call (needs row N1: each paid call is named to the operator before it runs).

## Question

1. After research has searched a site's theme again, the site still has too few sourced records to fill its page counts. What happens?
   - 1a Refuse the pool build. The message names the site, the page kind, the need and the count on hand. No off-theme pages are planned. Research or the operator must find more sourced records.
   - 1b The model gives the site its nearest-related records to fill the gap, and the build output names each filler record and the site that got it. The build passes.
   - 1c The site gets fewer pages than its seeded counts.
2. The planner needs the ownership record for every network that is not live. A network whose research ran before this change has none. What happens when it plans?
   - 2a Refuse the plan and say that research must run again. A broken record (an id that does not exist, an id owned by two sites, a missing site, a record made for other stock) is refused at the pool build the same way. Live networks are not asked for the record.
   - 2b Plan as today, without the theme, and print a warning.
3. The fit judgment is made by a model, so its proof needs a real recorded run. Approve it inside the session's USD 15 cap?
   - 3a Yes. One real model session on a small test network with three sibling sites on three narrow themes, one theme planted short, so the session must search that theme and then sort the topics. At most 2 tries, each stopped by the tool at USD 4, so USD 8 at most.
   - 3b A smaller test with no search inside. Same three-theme network with full stock. At most 2 tries, each stopped at USD 3, so USD 6 at most. The themed search is then cut from what the leaves promise.
   - 3c No paid call. The leaves prove only the script side with hand-written ownership data. The model step cannot be promised, so the chart's outcome is cut and #583 stays open.

### Carries

- forks/fit.md `## Taken`: A's pick 1a, 2a, 3a, 4a with binding decisions B1 to B12. B5 lists the function checks on the ownership record. B7 is the proposed refusal asked in question 2. B8 gives the new research step the themed top-up search.
- Needs row N1 (forks/signposts.md `## Needs`): USD 15 in total for this session's charting proofs, each paid call named to the operator before it runs. No paid call has run in this session.
- Both slots' maps recommend 1a and say it is the operator's decision (slots/map-merged.md M10, M11).
- Locks: a config edit before first deploy stays refused (`CONFIG_HASH_MISMATCH`), so a planned network cannot widen a site's theme in its config. Config bytes, config hash and seeds do not change. A live network stays as it is.
- B's rebuttal R1 (slots/fit-rebuttal-B.md): what the existing research recording is bound to is unchecked. It decides how many recordings one new judgment recording touches.

## Findings

Exchange: slots/shortage-and-recording-A.md, slots/shortage-and-recording-B.md (blind), slots/shortage-and-recording-merged.md, slots/shortage-and-recording-rebuttal-B.md. Both slots recommend 1a, 2a, 3a on their own. Nothing here is taken. The operator answers.

Research (all better-than-training, code at HEAD 9844951c89, read 2026-11-11):

- R1 `build-pools.ts` `parityGate` and `drawReport` (lines 781 to 856): the shared prospective draw already halts the pool build with `POOL_DRAWS_FAILED` when a site cannot fill its counts. Changed: 1a needs no new refusal code and no new capacity guard. Ownership makes each site's stock smaller, so a pool that passes today can halt. (A,B)
- R2 `generate-sitemap.ts` `SitemapGenerationError`, `assertPoolSize`, `jointSelection`, `buildPages`, and `site-draws.ts` `previewFailure`: the error message is the code only, the pool-size codes carry `pool_size` and `required`, the QA size guards carry only the niche, and the preview copies only `need` and `have`. Changed: the shown line can lack the page kind and the counts, so the leaf carries site, kind, need and have through the one shared failure projection. (A,B)
- R3 `data/page-mix-tables.json`: counts per site type are fixed ranges with a minimum total (info site 2 to 4 hubs and 7 to 12 articles, minimum total 10). Changed: 1c would need a new shrink rule. (A)
- R4 config schema lines 721 to 729: `pool_exhaustion_strategy` has values `block_at_network_planning` (default), `halt`, `reuse_with_variance`, and no script reads it. Changed nothing. 1a matches its default. Recorded only, not wired. (A)
- R5 `_shared/libraries/artifact-contract.ts` loader pattern (B): the ownership record uses the existing missing, unreadable, invalid and stale outcomes at the pool build and at the planner's load. Proposed codes: `TOPIC_OWNERSHIP_MISSING`, `TOPIC_OWNERSHIP_UNREADABLE`, `TOPIC_OWNERSHIP_INVALID`, `TOPIC_OWNERSHIP_STALE`. Changed: question 2's refusals are one loader, not one check per field.
- R6 `network-plan.ts` `runPlan`, `planSites`, `site-draws.ts` `previewSiteDraws` (B, rebuttal D4): `PLAN_DRIFT` compares a deployed snapshot with staged update files and runs only on a live network. A planned, never-deployed network is planned fresh. Changed: A's worry that new stock would read as drift before the replan does not exist on this route. No extra leaf.
- R7 `.claude/workflow/scripts/run-satellite-live-replay.ts` `recordTrialSnapshot`, `lib/satellite-replay-consumer.ts` `researchFinalizeObjective` and `seedFixtureNetwork` (A): one recorder runs a real research session, over the whole `finalize` route, and rewrites the 203-file pilot snapshot. A live search cannot rank the main test network's fictional client. Changed: too broad for this proof (B). A small recorder is used instead.
- R8 `claude --help` (installed CLI, 2026-11-11, free): `--max-budget-usd <amount>` exists for print mode. `session-trace.ts` `buildArgv` does not pass it today and already supports prompt-only sessions with a 30-minute timeout (B). Changed: the paid call gets a dollar stop enforced by the tool, added as one optional launch argument for this caller.
- R9 fixture recordings (B's table, slots/shortage-and-recording-B.md F10 and F11): no replay consumer compares research prompt or subroutine bytes. A new, separate ownership recording does not by itself stale the research, content or chain recordings. Each is checked by its real inputs if pages move. Changed: one recording stays one recording.
- R10 free consumers of the pilot snapshot (B, rebuttal D1): `arch-plan-satellite-network/test/site-draws-preview.test.ts` and `arch-discover-providers/test/topic-facts-snapshot.test.ts` plan from it, and `satellite-trial.ts` `restoreSnapshot` checks every listed file's hash. Changed: under 2a the snapshot and the main test network each get a hand-written ownership file (each site owns its whole kind, no sibling to sort against), labelled hand-written, frozen by the real builder, with the snapshot manifest updated. Free fixture upkeep in the activation leaf, no paid session.
- R11 cost figures on disk (B): USD 0.57 and USD 0.72 for two-session Sonnet writer recordings, USD 6.26 for the whole homepage chain. No like-for-like figure exists for an Opus research session with a search. The USD 4 and USD 3 stops are ceilings, not estimates.
- R12 main test network (A,B): one info, one QA, one review and one partner site. A recording there cannot show sorting between siblings. Changed: the paid session runs on the three-theme network the free proof already needs.

- F-HEAD (A, 2026-11-13, free local runs at 7f6b9be9a4): `bun run test:satellite-network-plan` 274 pass, 1 fail (`one link-plan schema > the write-network-link-plan copy is gone and no file references its path`, outside this chart); `bun run test:satellite-anatomy` 27 pass; `bun run test:provider-discovery` 146 pass; `bun test --isolate` over v2-entry-phases, prepare-briefs, check-site-design, satellite-trial and pool-parity 147 pass; `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts` 9 pass; `claude --help` on 2.1.323 lists `--max-budget-usd <amount>`; `bun run test:satellite-fixture-network` RUN 1 FAILED at per-site-deploy-preflight, `SITEMAP_FINALIZER_STALE: astro.config.mjs and sitemap-finalizer.cjs must match the framework pair`, a step after network-plan and outside this chart (it is in `framework:verify:cheap`, so it holds every merge until fixed; recorded for the operator). Limits: these prove today's paths, not the new behavior.

Positions after the rebuttal:

- Question 1, 1a. Outcome prevented: a plan that looks complete and fills a narrow site with pages outside its theme, or drops required pages. Valid variation accepted: any on-theme records and any group combination that fill the drawn counts, and a record that fits two themes may go to either site. Cost: a truly thin theme stays blocked. On a planned network the config cannot be edited, so what is left is more sourced records on the same theme, a corrected allocation, or pausing that network. Starting another network with another config is a separate operator action. A repeat with unchanged input is not a remedy (B). A's bound, not B's: per build attempt the research step runs one themed search pass, which may hold several queries, and one new judgment, then stops and reports the blocked site.
- Question 2, 2a. Outcomes prevented: a theme-blind plan nobody noticed, two sibling sites publishing the same topic, a plan drawn from stock the record was not made for. Valid variations accepted: every config site once, empty lists for kinds a site lacks, unowned surplus records, any member order, and a live network with no record. Research's own `--check` treats a missing or stale record as a resume request (existing exit 4). The refusal message names a research invocation an old network can run.
- Question 3, 3a. The paid call, named for the operator:
  - Command, after the leaf builds the recorder: `bun .claude/workflow/scripts/record-topic-ownership.ts --grant "<the operator's approval words>" --max-budget-usd 4`. It does not exist at HEAD. The judgment leaf builds it from `createReplayConsumer` and `launchSkillSession`.
  - What one invocation does: builds a throwaway consumer from the committed revision, runs one direct `claude -p` session (claude-opus-5-5, medium, the research skill's pin) that follows the new subroutine on the three-theme test network, then runs the real pool build and prospective draw outside the session and keeps the added sourced records, their source evidence and the judgment.
  - Identity: the operator's Claude Code login on this host. No key is read or printed.
  - Bound: at most 2 invocations, counting every invocation that reaches a paid session, whatever its outcome. One session per invocation. No relaunch inside an invocation and no forked paid workers. 30-minute launcher timeout. Dollar stop USD 4 per invocation by `--max-budget-usd`, USD 8 in total.
  - Effects: web searches with general topic words only, no client or operator data. Files written only under the leaf's worktree test fixtures. Nothing public, no DNS, no deploy.
  - Stop line: a third invocation, a higher dollar stop, another model or another network needs a new operator decision.
  - Lifetime: until the judgment leaf merges.
  - It proves: the pinned model follows the new instruction, searches a short theme, and sorts topics between three sibling sites so that the real build and draw pass. Planted records are checked against a test-authored record-to-theme map. Newly searched records are read by a reviewer for meaning, then committed as reviewed expected data for the free replay, which never searches again (B).
  - It does not prove: fit on the reported network, which is not on this machine, or that a future search always finds enough stock.
- Envelope under N1: USD 15 cap. About USD 4 at the ceiling is approved and unspent for writer-checker-rule-source. One capture with no dollar figure is pending under N3 and N5. USD 8 here leaves USD 3 for that capture.

Standing consultant dissent: none on the picks. B first proposed one try at USD 3 with no search, and moved to two tries at USD 4 once the search was inside.

## Taken

Operator's answer, 2026-11-13T12:14:55Z, in door t3k, verbatim: `c2 - all recommended | c3 1a | c4 1a 2a 3a - loosen the themes, don't make it too strict | I created the API key`. "c4 1a 2a 3a" (re-presented that day in plain words; consultants B, C, D blind-picked 1a 2a 3a).

- 1: 1a. Refuse the pool build with site, page kind, need and count on hand.
- 2: 2a. A not-live plan without a valid ownership record is refused; live networks are not asked.
- 3: 3a. One real recorded session, at most 2 tries, each stopped by the tool at USD 4.
- Operator correction, verbatim: "loosen the themes, don't make it too strict". Recorded 2026-11-13 in forks/fit.md `## Taken` as corrected B1 and B8 and new B13, after three final-shape checks by B, C and D.
