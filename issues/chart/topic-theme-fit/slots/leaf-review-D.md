# Leaf review, slot D

Reviewed slots/leaf-drafts/ against code at HEAD 7f6b9be9a4 on 2026-11-13. Evidence tier for every code point: code read, not run. predeploy-topic-stock-refresh: none. Dependency order and consumed outputs: none beyond D3.

## D1 topic-stock-contract, brief.md `## Done-criteria` 1 and 2: `network-plan` cannot receive the ownership in this leaf

- Wrong: criteria 1 and 2 require `network-plan` to draw from the supplied ownership and give a byte-identical plan. The design gives `previewSiteDraws` an explicit ownership argument and says `runPlan` and `planSites` pass none and "behave as today". No part of the leaf hands the record to `network-plan`. The only way left is "read the file when it is there", which is the pattern B7 forbids (a missing file read as "feature off") and which this leaf excludes.
- Evidence: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `runPlan` (one `previewSiteDraws` call with explicit arguments). slots/leaf-drafts/topic-stock-contract/design.md `## Leaf architecture`, Owned surfaces and Consumers of changed state. forks/fit.md `## Taken` B7.
- Change: criterion 1: replace "the real pool build (`build-pools.ts --ownership`), the shared preview and `network-plan` give each site" with "the real pool build (`build-pools.ts --ownership`) and the shared preview called with that ownership give each site". Criterion 2: replace "gives a byte-identical plan" with "gives a byte-identical preview". The `network-plan` proof stays where it already is: theme-owned-research-plan criteria 3 and 4.

## D2 topic-stock-contract, brief.md `## What` first bullet and `## Done-criteria` 3

- Wrong, part 1: the brief says the existing loader pattern has four outcomes. It has three. `artifact-contract.ts` gives `_INVALID`, `_MISSING` and `_UNREADABLE`, and no stale outcome. The stale outcome is new work in this leaf.
- Wrong, part 2: criterion 3 says every refusal names "the site and the id". A missing config site has no id, and a binding to other stock has neither.
- Evidence: `.claude/skills/_shared/libraries/artifact-contract.ts` `parseWithSchema` and `loadJsonArtifact`.
- Change: `## What`: "using the existing loader pattern in `artifact-contract.ts` for missing, unreadable and invalid, plus a new stale outcome for the binding". Criterion 3: replace "naming the site and the id" with "naming the site and the id where the fault has one, and the stale binding axis otherwise".

## D3 theme-owned-research-plan, brief.md `## Done-criteria` 1 and design.md `## Leaf architecture`: the refusal names an invocation that does not work for a planned network until the next leaf

- Wrong: criterion 1 promises the refusal names "the research invocation to run". For a network with a recorded plan, research is citations-only until predeploy-topic-stock-refresh merges, so no invocation can produce the record. That later leaf's brief says it adds "the invocation the theme-owned-research-plan refusal points to". Between the two merges, every planned, never-deployed network is refused on replan with no way to comply. The design's Consumers list does not name the predeploy replan route as a consumer of the new refusal.
- Evidence: `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `runRecordedBuild` (merges citations only). `.claude/skills/_shared/scripts/site-draws.ts` `previewSiteDraws` (the predeploy replan of a not-live network runs through it). slots/leaf-drafts/predeploy-topic-stock-refresh/brief.md `## What`, fourth bullet.
- Change: design.md Consumers of changed state, add: "The predeploy replan route (`network-plan.ts` `runPlan` on a recorded, not-live network) is refused without ownership. Until predeploy-topic-stock-refresh merges, research cannot write the record for such a network. Decision: accepted for that interval; the refusal for a recorded network says the route arrives with predeploy-topic-stock-refresh." Criterion 1: replace "and the research invocation to run" with "and, for a network with no recorded plan, the research invocation to run".

## D4 theme-owned-research-plan, brief.md `## Done-criteria` 2: two different files under one name

- Wrong: the criterion says "the judgments file is missing" and then "a matching record is frozen". The judgments file is the session's input (`00-network/topic-ownership-judgments.json`). The record `--check` can bind to stock is the frozen `pools/topic-ownership.json`. A builder cannot tell which one the check reads.
- Evidence: slots/leaf-drafts/theme-owned-research-plan/brief.md `## What`, first and second bullets. `build-pools.ts` `runCheck` (checks frozen files only).
- Change: criterion 2: "Research `--check` on a not-live network answers exit 4 when the frozen ownership record is missing or bound to other stock, and exit 0 once a matching record is frozen. A live network's `--check` is unchanged."

## D5 theme-owned-research-plan, brief.md `## Done-criteria` 4, last sentence: a process step, not a result

- Wrong: "Records the session found by search are read by the reviewer for meaning before they are committed as expected data" is not observable, and no seat is named as the reviewer.
- Evidence: /home/ivan/.claude/skills/chart-issues/assets/shapes.md `## Preflight and validation` (a done-criterion states an observable result). /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (leaf work is agent-owned).
- Change: delete the sentence from criterion 4. Add to design.md, in the standing design interpretation: "Records the session found by search are read for meaning by the check seat (slot b) before they are committed as expected data. The committed recording lists each such record with the site it was accepted for."

## D6 theme-owned-research-plan, readiness.yaml `grants`, `operations` and `effects`: the session does more than the grant names

- Wrong: the grant's effects say "web searches with general topic words only" and the stop line bars "any call outside the targets". Three things the brief needs are not named:
  1. The session must run the pool build itself. The top-up starts only when the gate names a short site, and the brief runs the build "outside the session" only afterwards.
  2. `buildArgv` starts the session with `--dangerously-skip-permissions` unless the launch sets `skipPermissions: false` with an `allowedTools` list. The grant names neither mode.
  3. The top-up runs "under the existing source, value, group and probe rules". If the subroutine probes or fetches a source page, that is an HTTP request to a public site, which is not a web search.
- Evidence: `.claude/workflow/scripts/lib/session-trace.ts` `buildArgv` and `SkillLaunch`. `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` `## Procedure` step 7 (`probe-source.ts --url`). slots/leaf-drafts/theme-owned-research-plan/design.md, B8 C4.
- Change: `operations`: add "inside the session: Read, Write, Bash for `build-pools.ts` in the consumer, WebSearch, and GET requests to public source pages (WebFetch or `probe-source.ts`) when the subroutine checks a source". State the launch mode in `targets`: either `skipPermissions: false` with that `allowedTools` list, or the default skip-permissions mode named as such. `effects`: replace "web searches with general topic words only" with "web searches with general topic words and GET requests to the public pages those searches return". This changes what the operator approved in words, so it is the operator's to confirm.

## D7 theme-owned-research-plan, readiness.yaml `grants`, `effects`: `bun install` writes outside the worktree

- Wrong: effects say files are written only under the leaf worktree plus one entry in `~/.claude.json`. `createReplayConsumer` runs `bun install --frozen-lockfile`, which can fetch from the package registry and writes bun's cache in the home folder.
- Evidence: `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` `createReplayConsumer`.
- Change: `effects`: add "and bun's package cache on this host, filled by `bun install --frozen-lockfile` from the package registry when a package is not cached".
