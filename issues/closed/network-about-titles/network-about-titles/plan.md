# Plan: network-about-titles

Base: `bcdf5f099`. Tests commit: `42aaf7eae` (leaf branch, before product code).

## Read first

- `brief.md`, `design.md` (this folder).
- `.claude/skills/_shared/scripts/site-draws.ts:631-760` (preview scope: live, affected, peers, kept), `:1009-1060` (identity draw), `:1153-1165` (generateSitemap persona), `:1310-1335` (result `about_title`).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1090-1150` (kept scan), `:1199-1210` (preview call), `:1340-1365` (`generatePersona` handoff), `:1441`.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts:884-948` (`parityGate`), `:1076-1110` (`parseArgs`), `:1156-1201` (`scratchGate`), `:1307-1430` (`main`).
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:247-345` (`validateHandoff`), `:434-470` (`generatePersona`), `:495-520` (`normalizeAboutTitle`, `loadIdentityPool`, `assertAboutTitleCatalog`).
- `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts:126-170` (`TopicOwnershipStop`, `loadBoundOwnership`): the pattern the title stop copies.
- `.claude/skills/arch-discover-providers/SKILL.md:60-131`, `kit/quickref.md:14-27`, `subroutines/discovery/topic-ownership.md`, `subroutines/finalize/build-pools-file.md`.
- `.claude/skills/arch-discover-providers/test/ownership-helpers.ts` (helper pattern), `test/about-titles-stage.ts` (new staging).
- `learnings/LESSONS.md`: 2026-09-13 "input removal stale kit docs" (grep kit docs when an input changes), 2026-09-26 "doc gate misses second changed claim", 2026-09-13 "bun test path needs ./".

Gap: `akrogon config` names no `grounding.index`, so no index file was read.

## Decisions

- **D1 File.** `00-network/pools/about-titles.json` is `{ "titles": { "<site_id>": "<title>" } }`. It has a closed schema in the new `arch-discover-providers/schemas/about-titles.schema.json`: `additionalProperties: false`, and each title is a string with `minLength: 1` and `pattern: \S`. Keys must be config site ids. There is no hash binding. Coverage is recomputed on every read. The research input `<output_path>/about-titles-research.json` uses the same schema.
- **D2 Shared module.** New `.claude/workspaces/seo/satellite-network/lib/about-titles.ts`, next to `topic-ownership.ts`, exports:
  - `ABOUT_TITLES_FILENAME`.
  - `AboutTitlesStop`, with code `ABOUT_TITLES_MISSING` or `ABOUT_TITLES_INVALID`, plus `file`, `sites` and `detail`. Its message is `HALT: <code>: <file>: <detail>; run arch-discover-providers discovery/about-titles with output_path <00-network>`.
  - `loadAboutTitles(path)`, which checks the schema.
  - `resolveAboutTitles({ poolsDir, configSiteIds, fresh, held })`, which returns `Map<site_id, title>`. It throws MISSING listing every fresh site that has no title. It throws INVALID for a schema failure, an unknown key, or a catalog-rule refusal (D3). It reads the file only when `fresh` is non-empty.
- **D3 Title rule.** `generate-persona.ts` gains `aboutTitleRefusal(entries: ReadonlyArray<{ label: string; about_title: string | undefined }>, held?: ReadonlyArray<{ label; about_title }>)`. It returns the refusal message or `null`. A file entry is refused when it is empty, matches the formula, or normalizes equal to another file entry or to a held entry. Held entries are never judged against each other, so recorded personas stay untouched (6a). Example: content-run-baseline has two `ed-01` sites with one title.
  - `assertAboutTitleCatalog` stays exported and halts on that refusal.
  - `loadIdentityPool` and `previewSiteDraws` stop calling it.
  - `about-title-catalog.test.ts` retargets to the network file shape.
- **D4 Draw scope.** The fresh/held computation has one source. Extract an exported `aboutTitleScope(args: PreviewArgs)` from `previewSiteDraws` in `site-draws.ts`. It returns:
  - `fresh`: affected sites minus kept sites.
  - `held`: unaffected peers' recorded persona `about_title`, plus kept docs' `about_title`. Undefined values are skipped.
  - `missing_inputs`.
  - It uses the existing `live`/`affectedSites`/`peerDrawState`/`currentSnapshot` reads.
  - `previewSiteDraws` derives its fresh/held sets the same way from its own peer and kept maps. Both use one pure `aboutTitleSets(affected, peers, kept)`, so the two never diverge.
  - Preview behavior is otherwise unchanged. The proof is `BASE_PREVIEW_SHA256` and site-draws-preview.
- **D5 Preview.**
  - After the kept scan and before the ownership read or any draw, when `fresh` is non-empty, the preview calls `resolveAboutTitles`. The stop throws.
  - Fresh sites pass `{ ...identity, about_title: title }` to `generateSitemap`. Kept sites keep `keptDoc.editorial_identity`.
  - The result's `about_title` is the kept doc's title for kept sites and the file title for fresh sites. Before this change a kept site read the catalog (F2).
  - The `assertAboutTitleCatalog(identityPoolRecords)` call at `site-draws.ts:646` is removed.
- **D6 Plan.** `network-plan.ts` passes `about_title: draw.about_title` into the `generatePersona` handoff for every fresh draw. `generatePersona` takes `about_title` as an optional input, like `business_name`:
  - `validateHandoff` requires a non-blank string when the key is present.
  - The persona's `editorial_identity` is the selected record plus `about_title` when it is given. Without it the persona carries no `about_title`.
  - The halt is the preview's `AboutTitlesStop`. It propagates out of `runPlan`, so `main` prints it and exits 1.
- **D7 `--check` verdict.** `parityGate` catches `AboutTitlesStop` in check mode and returns 4. It prints `MISSING about-titles.json <site>` per site, or `INVALID about-titles.json <detail>`. The stop is thrown inside the preview before the ownership load and the eligibility and facts verdicts, so it reports first. In build mode it propagates as `HALT` exit 1. Recorded-page checks (`--pages recorded`) never draw, so they never see it.
- **D8 Freeze mode.** `build-pools.ts --about-titles <research path> --network-config <cfg> --output-dir <00-network>`. It cannot be combined with `--check`, `--observations` or `--ownership` (exit 2). Steps:
  - Load the config and ledger.
  - Read the research file (schema) and the frozen file if present (schema).
  - Merge: every frozen title is kept byte-identical. A research entry for an already-frozen site prints `keep about-titles.json <site>` and is ignored. A new entry prints `append about-titles.json <site>`.
  - Compute `aboutTitleScope` with `config_hash` from `drawSeedHash` and live status from `networkLiveStatus`. When `missing_inputs` is non-empty it halts with `ABOUT_TITLES_SCOPE_UNCERTIFIED` and the missing inputs.
  - Refuse unknown keys or a D3 refusal over merged entries against held entries, with `HALT: ABOUT_TITLES_INVALID` naming the site and the holder. Then write `pools/about-titles.json` atomically with `stableJsonForHash`.
  - No preview and no draw gate run. The mode works on not-recorded, planned and recorded live networks.
- **D9 Scratch gate.** `scratchGate` copies `pools/about-titles.json` from `outputDir` when the candidate lacks it. Without this the owned build halts after a good title freeze (C L2-1).
- **D10 Catalog.** Strip `about_title` from all 20 records in `editorial-identities.json`. The `EditorialIdentity.about_title` type stays optional because the persona carries it. `persona.schema.json` already has `about_title` optional (`:184-188`), so it needs no change. This corrects the design's owned-file list.
- **D11 Test helper.** New `arch-discover-providers/test/about-titles-helpers.ts`:
  - `CATALOG_ABOUT_TITLES` is read from the new `test/fixtures/catalog-about-titles.json`. That file holds the 20 stripped titles keyed by `identity_id`, copied verbatim from the catalog at base before stripping.
  - `seedDrawnAboutTitles(args: PreviewArgs)`:
    1. Calls `aboutTitleScope` to get the fresh sites.
    2. Writes placeholder titles `Seed title <site_id>` for fresh sites. The identity draw does not read titles.
    3. Runs `previewSiteDraws`.
    4. Rewrites each fresh site's title to `CATALOG_ABOUT_TITLES[identity_id]`. That is today's drawn title.
    5. A fresh site whose draw did not complete keeps its placeholder, because no About page renders for it.
  - On not-live networks it is called after `writeBoundOwnership`.
- **D12 Fixture networks** (answers Open Q2 and the seeding of committed fixtures):
  - `fixture-network`, `fixture-network-bookstore` and `three-theme-network` each get a committed, hand-written `00-network/about-titles-research.json` with today's drawn titles. Get the values by running D11's helper once on base output. Their pool steps run the real freeze between the plain build and the owned build:
    - `run-fixture-network.ts` `execPoolBuild` (`:204-226`).
    - `fixture-network-bookstore.test.ts`.
    - `three-theme-network.test.ts`.
  - **Open Q2, `record-topic-ownership.ts`:**
    - `stageNetwork` (`:97-107`) writes the committed three-theme research file into the staged output dir before the paid session.
    - `replay()` runs the freeze between the plain build (`:151`) and the owned build (`:152`).
    - `discovery/about-titles` treats an existing research file as a resume: it researches only sites the check still names. A future session therefore freezes the staged titles and does no title research.
    - Titles do not enter the judgments, the accepted records or the draw statuses. The recorded outputs (`appended-observations.json`, `topic-ownership-judgments.json`, `accepted-records.json`, `meta.json`, `receipt.json`) do not move.
    - The session is not re-run because it is paid and excluded.
  - The pilot-trials snapshot and its manifest stay byte-identical. Adding a file means appending a manifest entry, and its writer `recordTrialSnapshot` re-runs a paid research session. Hand-patching is forbidden. Its callers seed through a committed `workflow/scripts/fixtures/pilot-trials/about-titles-research.json`, outside `snapshot/`, so the manifest does not list it:
    - `run-satellite-live-replay.ts` `buildResearchOutputs` runs the freeze before its pools preflight (`:1303`), which swallows exit 4 (B TL6).
    - `cadence-capture` freezes after `restoreSnapshot` (`:598`) and before its first plan (`:631`).
    - `topic-ownership-fixtures.test.ts` and `run-real-inputs.ts` freeze after their restore.
    - The `cpSync` tests (site-draws-preview, topic-ownership-plan, topic-ownership-check) use D11.
    - The brief allows the manifest to change but does not require it.
  - **Open Q1:** `run-satellite-update-replay.ts` draws all four sites fresh on its first build (`:1348`, plan `:1355`), and later cycles keep deployed personas. It runs the freeze with the pilot research file after its research session and before `planFirstBuild`. `run-satellite-cadence-capture.ts` also draws all four fresh on its first plan (`:631`) and is seeded per D12. Its cycle plans (`:917`) affect only snapshot-covered sites, so they need no title.
  - `plumbing-plan-baseline.json` is recaptured by its `_note` recipe: stage the snapshot, seed eligibility and titles, run `runPlan`, sha256 each file. The `_note` gains one sentence for this leaf. `report.md` lists every moved key. No `01-persona/persona.json` or `03-ia/sitemap.json` key may move.
  - Committed ledgers, recordings and other recorded fixture artifacts are not regenerated.
  - `capture-topic-facts.ts` builds its preview by hand and needs no change.
- **D13 Suite callers.** Every test that plans or previews fresh sites seeds through D11, or through D12's freeze for committed networks. The list comes from the inventory:
  - arch-plan-satellite-network: network-plan (`setupNetwork`, the `:5253` build, `replan-kill-child.ts`), site-draws-preview, dilutor-fit, appended-page-records-e2e, topic-ownership-plan, one-client-link-e2e-runner.
  - arch-discover-providers: pool-parity, topic-ownership, topic-ownership-absent, topic-ownership-check, dilutor-fit, topic-facts, build-pools.
  - arch-define-entity: about-title-catalog (retarget), editorial-identity-e2e (`editorial-identity-e2e.fixtures.ts`).
  - arch-differentiate-satellite-anatomy: page-records-e2e.
  - write-satellite-content: recorded-fit-pages, readable-outbound-links-e2e, prepare-briefs-live-plan, live-plan-run.
  - dev-render-satellite: `fixture-ctx.ts` `buildFixtureSites`, through `run-fixture-network.ts`.
  - write-satellite-publish-cadence: `run-real-inputs.ts`.
  - `network-plan.test.ts:2908/2982` and `fixture-network-bookstore.test.ts:62` read catalog titles. They switch to `CATALOG_ABOUT_TITLES`.
  - Recorded-network citation tests in `build-pools.test.ts` stay unseeded. They prove the live no-fresh path did not change.
  - `select-identity` pins do not change.
- **D14 Route order.** The design order is stock freeze, then title freeze, then owned build.
  - `SKILL.md` routes `default` and `finalize` list `discovery/about-titles` immediately before `discovery/topic-ownership`.
  - `topic-ownership.md` step 1 ends with "then run `discovery/about-titles` to completion" before the judgment.
  - The new subroutine states that when the pools are not yet frozen it runs from that step, and otherwise it runs directly. Cases where it runs directly: an exit 4 title verdict, and live networks.
  - Every exit-4 table names the title verdict, which resumes at `discovery/about-titles`. After it, the preflight is rerun and obeyed, which then reaches `finalize/dilutor-fit` and `finalize/topic-facts`.
- **D15 Note for review.** The design does not conflict with the brief. Two corrections are recorded: D10 (no persona.schema change) and D12 (snapshot manifest kept).

## Interfaces

- `about-titles.ts`: `ABOUT_TITLES_FILENAME`, `AboutTitlesStop`, `loadAboutTitles(path): { titles: Record<string, string> }`, `resolveAboutTitles(input): Map<string, string>`.
- `site-draws.ts`: `aboutTitleScope(args: PreviewArgs): Promise<{ fresh: string[]; held: Array<{ site_id: string; kind: 'peer' | 'kept'; about_title: string }>; missing_inputs: string[] }>`.
- `generate-persona.ts`: `HandoffInputs.about_title?: string`, `aboutTitleRefusal(...)`, `assertAboutTitleCatalog` (kept).
- `build-pools.ts`: CLI `--about-titles <path>`. Its usage line gains the flag.
- Test: `about-titles-helpers.ts` `seedDrawnAboutTitles`, `CATALOG_ABOUT_TITLES`. `about-titles-stage.ts` is already committed.

## Waves

**Wave 1**

- **U1 product core.**
  - Owns `workspaces/seo/satellite-network/lib/about-titles.ts`, `arch-discover-providers/schemas/about-titles.schema.json`, `arch-discover-providers/scripts/build-pools.ts`, `_shared/scripts/site-draws.ts`, `arch-plan-satellite-network/scripts/network-plan.ts`, `arch-define-entity/scripts/generate-persona.ts`, `arch-define-entity/data/editorial-identities.json`, `arch-discover-providers/test/fixtures/catalog-about-titles.json`, `arch-discover-providers/test/about-titles-helpers.ts`, `arch-define-entity/test/about-title-catalog.test.ts`.
  - Shared test resource: none. Every test uses a temp root.
  - Prerequisites: none.
  - Carries D1-D11.
- **U2 docs.**
  - Owns `arch-discover-providers/SKILL.md`, `subroutines/discovery/about-titles.md` (new), `subroutines/discovery/topic-ownership.md`, `subroutines/finalize/build-pools-file.md`, `kit/quickref.md`, `arch-define-entity/SKILL.md`, `arch-define-entity/kit/quickref.md`.
  - Shared test resource: none.
  - Prerequisites: none, because the doc text follows the interfaces above.
  - Carries D14 and the docs list below.

**Wave 2**

- **U3 consumers and fixtures.**
  - Owns every test and driver path in D12 and D13, the committed research files, and `plumbing-plan-baseline.json`.
  - Shared test resource: the pilot-trials snapshot, read-only.
  - Prerequisite: U1.

### Doc checklist (U2)

- `arch-discover-providers/SKILL.md`:
  - description: add `about-titles-research.json` and `pools/about-titles.json` to the outputs.
  - routes.
  - subroutine catalog row.
  - step 2: the exit-4 title verdict.
  - artifacts list.
  - checklist lines: `:164` gains the title resume.
- `subroutines/discovery/about-titles.md` (new):
  - Purpose: title wording is the model's choice, grounded in each site's working title, persona angle, target keywords, site type, city and client industry.
  - Procedure:
    - Read `MISSING`/`INVALID about-titles.json` lines from `build-pools.ts --check --pages plan`.
    - Write `about-titles-research.json`, resuming an existing file.
    - Run `--about-titles`.
    - Confirm the check no longer prints a title verdict.
  - Script checks: only presence, empty or formula, normalized distinctness, carry-over.
  - Output.
- `subroutines/discovery/topic-ownership.md`: step 1 runs `discovery/about-titles` after the stock freeze.
- `subroutines/finalize/build-pools-file.md`:
  - The exit-4 list gains the title verdict.
  - The exit-1 code list gains `ABOUT_TITLES_INVALID` and `ABOUT_TITLES_SCOPE_UNCERTIFIED`.
  - The freeze command.
- `arch-discover-providers/kit/quickref.md`: the preflight line `:16` and the Topic ownership lines `:20-27`.
- `arch-define-entity/SKILL.md` and `kit/quickref.md`: optional `about_title` handoff input. The catalog no longer carries titles.
- `arch-differentiate-satellite-anatomy` SKILL.md and quickref already say "about takes persona.editorial_identity.about_title when present". That stays true, so no change is needed.
- Grep check (lesson 2026-09-26): `grep -rn "about_title\|about-title" .claude/skills/*/SKILL.md .claude/skills/*/kit .claude/skills/*/subroutines`. Every hit must match the new state.

## Criteria → proof

Every command runs through `akrogon run-check --name <label> -- <cmd>` from the worktree root.

**C1. Fresh-site title through plan and preview.**

- Observation: real boundary `previewSiteDraws` + `runPlan` on the pilot network.
  - Before: the about title is the catalog's ("How We Plan For Each Stage").
  - After: the persona `editorial_identity.about_title` and the about page `display_title` equal the file title, for all 4 sites.
- Catches: a draw that still reads the catalog, or a plan that drops the title between the preview and the persona.
- Test: `about-titles-plan.test.ts` "criterion 1".
- Command: `bun test ./.claude/skills/arch-plan-satellite-network/test/about-titles-plan.test.ts`.
- Size: seconds. Rerun trigger: any change to site-draws.ts, network-plan.ts or generate-persona.ts.
- Red at base (`check about-titles-plan-red: 1 .../implementation/check-about-titles-plan-red-1795120558636-665887.log`):
  ```
  error: site-1 preview about_title
  Expected: "Field Notes From The Repair Bench"
  Received: "How We Plan For Each Stage"
  ```
- Conditions checked:
  - **Plan and preview agree (D5, D6).** The title is made in the preview, passed through `draw.about_title`, and last used in `generatePersona` and `generateSitemap`. A plan that re-reads the catalog breaks it. The case asserts both the persona and the sitemap.
  - **Kept sites keep their recorded title (brief: "Sites with a recorded persona keep theirs").** D5 takes the kept doc's title and the kept path never calls `drawPersona`. This cannot break through the new code. The existing deployed-persona-keep tests in `network-plan.test.ts` assert kept persona bytes stay identical, and they run in U3.

**C2. Missing title: verdict, plan halt, live no-fresh unchanged.**

- Observations:
  - (a) `build-pools.ts main --check --pages plan` with no file. Exit 4 and only `MISSING about-titles.json site-1..4` lines.
  - (b) `INVALID about-titles.json` on formula and duplicate titles.
  - (c) `runPlan` halts naming `pools/about-titles.json`, `discovery/about-titles` and the site.
  - (d) A live network with only kept affected sites gives the same `--check` result, with and without `--pages plan`, whether or not the file exists.
- Catches: a resume that runs fit and facts before the titles exist, a plan that writes a catalog title, and a citation refresh blocked by a verdict raised from file presence.
- Tests: `about-titles.test.ts` (three "criterion 2" cases) and `about-titles-plan.test.ts` "criterion 2".
- Commands: `bun test ./.claude/skills/arch-discover-providers/test/about-titles.test.ts` and the plan test above.
- "Refreshes citations exactly as on main": the recorded-network build cases in `build-pools.test.ts` run unseeded: `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`.
- Size: seconds to a minute.
- Red at base:
  - pools: `check about-titles-pools-red: 1 .../implementation/check-about-titles-pools-red-1795120576004-671979.log`. The verdict case received `STALE pages` (the eligibility verdict first) and the INVALID case received `STALE pages`.
  - plan: same log as C1. It received `HALT: PLAN_FIT_STALE: ...: pages differs`.
  - The live no-fresh case passes at base. It guards against regression, so green at base is expected.
- Conditions checked:
  - **Ahead of the eligibility and facts verdicts (D7).**
    - Violation: catching the stop only after `evidenceVerdict`.
    - Case: verdict case. The snapshot's eligibility file is stale, so `STALE pages` would print.
  - **From need, never from file presence (D2, D5).**
    - Violation: `resolveAboutTitles` reading the file when `fresh` is empty.
    - Case: the live no-fresh case, with `--pages plan`.
  - **Plan halt names file and route (D6).**
    - Violation: preview recording a per-site failure instead of throwing. The plan would then halt `DRAW_FAILED` without the route.
    - Case: plan criterion 2.

**C3. Title freeze.**

- Observation: `build-pools.ts main --about-titles <research>`.
  - Before: usage exit 2.
  - After:
    - Exit 0 writes the file on a planned network without `topic-ownership.json`.
    - A re-run on the re-planned network keeps the bytes.
    - Frozen titles carry over byte-identical.
    - Empty, blank, formula and repeated titles get exit 1 with nothing written.
    - On a recorded live network (site-1 kept, site-2 fresh, site-3/4 peers) a peer or kept title is refused, and a new title is accepted.
- Catches: shared titles reappearing (the #732 footprint), frozen titles drifting on re-research, and a freeze blocked by the draw gate before ownership exists.
- Test: `about-titles.test.ts` (four "criterion 3" cases). Same command as C2. Size: under a minute.
- Red at base (same pools log): every case fails with `error: missing required flag --observations`. Expected 0 or 1, received 2.
- Conditions checked. U1 must show each violation red by a temporary edit, then discard it and record the output in `implementation/report.md`. At planning these decisions do not exist yet, so the red recorded above is the missing behavior.
  - **Deliberate break from the brief: drop the peer titles from the distinctness set (D4/D8).** Case: the "peer" leg of the live case.
  - **Carry-over (D8 merge).** Violation: research overwrites frozen. Case: carry-over.
  - **Re-plan passes (D4: not-live has no held).** Violation: count the on-disk personas of fresh sites as held. Case: the second freeze in the planned case.
  - **No draw gate (D8).** Violation: call `parityGate` or the preview. Case: the planned case with no ownership file, where the preview would throw `TopicOwnershipStop`.
  - **Kept title (D4 kept).** Violation: drop kept from held. Case: the "kept" leg.

**C4. Fixtures unchanged with the catalog stripped.**

- Proof: the destination's `checks`. Command: `akrogon run-check --name cheap -- sh -c '<cheap>'`, the configured `cheap` string. It runs typecheck, `test:satellite-fixture-network` (run-fixture-network determinism over pools and the recorded fixture compare) and the scans.
- Supporting observations from the leaf's own suites (D13): `BASE_PREVIEW_SHA256` holds in `topic-ownership-absent.test.ts`. That hash covers every sitemap including its about title, so the draws and titles are the same as on main. `site-draws-preview.test.ts` "criterion 1" passes against the recaptured baseline, and `report.md` lists the moved keys. The only expected moves are `00-network/pools/about-titles.json` and files that embed the plan input hash. Any persona or sitemap key moving is a failure.
- `git diff --stat bcdf5f099...HEAD` shows the only changed recorded files are:
  - the seeded research files,
  - `plumbing-plan-baseline.json`.
- `git diff bcdf5f099...HEAD -- '**/recording/**' '**/ledger.json' '.claude/workflow/scripts/fixtures/pilot-trials/snapshot/**'` is empty.
- Size: minutes. Rerun trigger: any U1 or U3 change.

**C5. Routing.**

- Proof: the reviewing seat reads the docs listed in the doc checklist against D14.
- Model-choice reading: the title wording is the research model's choice. No test, case or deliberate break holds an expected value for it. The function checks are D3 and D8 (schema, presence, empty or formula, distinctness, carry-over).
- No recording of a `discovery/about-titles` run exists and this leaf makes none, so the wording stays unproven. The reviewing seat reads `subroutines/discovery/about-titles.md` and the committed research files. The committed files are hand-written test inputs, not model output.

**Suites to keep green (U3 regression):**

- Each D13 file through `bun test ./<path>`.
- `bun run hooks:typecheck`.
- `bun run skills:typecheck`.

## Restart boundaries

No step is slow. Each wave restarts from the live checkout and its last commit.

## Limitations kept

- The title wording is unproven until a paid run records `discovery/about-titles`.
- A site removed from a live config while its title stays in the file reads as INVALID (unknown key). The operator removes the entry.
- Peers on old personas that share a title are never judged against each other.

## Credentials

The design names no credential variable. `akrogon status network-about-titles` printed no `Missing:` lines. No grant is needed, because no paid or live run is made.

## Implementation notes (2026-11-19)

- Test paths: every path matched by akrogon `src/test-files.ts` (any `test/`, `tests/`, `fixtures/` segment or `*.test.*`) is edited by A, never a worker. Criterion 4 ("every fixture and test network seeded with today's drawn titles") is the cited brief outcome for each seeding edit; each commit carries a `Test-Change:` trailer per changed or added test path citing criterion 4. `about-title-catalog.test.ts` retargets under the cited brief line "`editorial-identities.json` loses `about_title`". Refines D11-D13.
- U3 splits by that rule: U3a (A) owns every test path in D11-D13 (helper, `catalog-about-titles.json`, committed research files including `workflow/scripts/fixtures/pilot-trials/about-titles-research.json`, suite setups, `run-fixture-network.ts`, `plumbing-plan-baseline.json`). U3b (worker, wave 2 beside U3a) owns the non-test drivers `workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-topic-ownership.ts`; it consumes the pilot and three-theme research file paths A commits first.
- `about-title-catalog.test.ts` and `catalog-about-titles.json` move from U1 to U3a by the same rule; U1 keeps only product paths.
- Model-choice reading (criterion 5): the title wording is the research model's choice; no case holds its value. Function checks stay: schema, config-site keys, presence per fresh site, empty/formula, normalized distinctness, carry-over.
- Branch refreshed onto origin/main: base bcdf5f099 -> 1ab978d66, head 42aaf7eae -> 970d0715a.
- 2026-11-19 (slot B repair, F1): Stage the companion pilot titles immediately after restoring the measured/probe trial snapshot. Criterion 4 and the design's fresh-preview consumer rule require the restored trial to start with seeded titles while the recorded snapshot stays byte-identical.
- 2026-11-19 (slot B repair, F2): Stage the fixture network's title research with the other recorded inputs before the replay finalize session. Criterion 4 and the design's hand-written seed requirement apply before the first freeze, which carries frozen values forward.
