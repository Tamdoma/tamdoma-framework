# Implementation report: network-about-titles

Base c488ed3bf (AKROGON_BASE), committed head 8da182840 (543f36862 plus one empty trailer-only commit citing the five added test-path files; verify reused the same-tree receipt). Mode: delegated (wave 1: U1, U2; wave 2: U3a by A, U3b worker).

## Refreshes

| When | Prior base → new base | Prior head → new head |
|---|---|---|
| Plan-end refresh (start of implement) | bcdf5f099 → 1ab978d66 | 42aaf7eae → 970d0715a |
| Implement-end refresh | 1ab978d66 → c488ed3bf | 46cc78ce3 → 543f36862 |

Main's new commits (skill-completion, site-design-chain timing) touch none of this leaf's files. Every proof below was rerun on 543f36862.

## Commits

| Commit | Unit | What |
|---|---|---|
| 970d0715a | plan | criterion tests (about-titles-plan, about-titles, about-titles-stage) |
| 5518b68f0 → rebased | U1 | product core |
| 35dbe25d2 → rebased | U2 | docs |
| a6f1b42b0 → rebased | U3a (A) | test seeding, research files, baseline |
| ea0a8eb1e → rebased | U3b | replay and recorder drivers |
| 543f36862 | A | live-replay route expectation correction |

## Changed files and reasons

Product (U1):
- `workspaces/seo/satellite-network/lib/about-titles.ts` (new): `AboutTitlesStop`, `loadAboutTitles`, `assertAboutTitlesValid`, `resolveAboutTitles` (D1, D2).
- `skills/arch-discover-providers/schemas/about-titles.schema.json` (new): closed schema (D1).
- `skills/_shared/scripts/site-draws.ts`: `aboutTitleScope`, the pure `aboutTitleSets`, a private `drawScope` shared by preview and scope, title resolution after the kept scan, file title into the fresh sitemap, catalog assert removed (D4, D5).
- `skills/arch-plan-satellite-network/scripts/network-plan.ts`: fresh handoff passes `about_title` (D6).
- `skills/arch-define-entity/scripts/generate-persona.ts`: optional `about_title` input, `aboutTitleRefusal`, `loadIdentityPool` no longer asserts the catalog (D3, D6).
- `skills/arch-define-entity/data/editorial-identities.json`: `about_title` removed from all 20 records (D10).
- `skills/arch-discover-providers/scripts/build-pools.ts`: `--check` title verdict (exit 4), `--about-titles` freeze mode, scratch copy (D7, D8, D9).

Docs (U2): `arch-discover-providers/SKILL.md`, `kit/quickref.md`, `subroutines/discovery/about-titles.md` (new), `subroutines/discovery/topic-ownership.md`, `subroutines/finalize/build-pools-file.md`, `arch-define-entity/SKILL.md`, `arch-define-entity/kit/quickref.md` (D14).

Drivers (U3b): `workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-cadence-capture.ts`, `run-satellite-update-replay.ts`, `record-topic-ownership.ts` freeze the committed research file before their first fresh draw (D12).

Tests and fixtures (A, U3a). Each changed existing test file carries a `Test-Change:` trailer citing brief criterion 4:
- New `arch-discover-providers/test/about-titles-helpers.ts`: `CATALOG_ABOUT_TITLES`, `previewArgsFor`, `seedDrawnAboutTitles(configPath, net00, args?)`, `seedPilotAboutTitles` (D11).
- New `arch-discover-providers/test/fixtures/catalog-about-titles.json`: the 20 titles copied from the catalog at 970d0715a before the strip.
- New research files: `workflow/scripts/fixtures/pilot-trials/about-titles-research.json`, `test/fixture-network/00-network/about-titles-research.json`, `test/three-theme-network/00-network/about-titles-research.json`. Each holds the titles that network's sites drew from the catalog on main, computed with the helper.
- Seeding was added to 24 existing test files: the D13 suites, `run-fixture-network.ts` `execPoolBuild` (freeze between the plain and owned builds), `three-theme-network.test.ts` (freeze after the plain build), `topic-ownership-fixtures.test.ts` (freeze after restore), and the snapshot-copy suites through `seedPilotAboutTitles`.
- `about-title-catalog.test.ts` retargeted: it now checks the 20 titles of record from the fixture, plus one case that asserts the catalog carries no `about_title` (brief line "editorial-identities.json loses about_title").
- `plumbing-plan-baseline.json` was recaptured by its `_note` recipe. Moved keys: none. Added key: `00-network/pools/about-titles.json`. No persona or sitemap hash moved.
- `hooks/tests/satellite-live-replay-cases.test.ts:137`: one wrong expectation corrected in its own commit. The finalize route now lists `discovery/about-titles` (plan D14, real `routeEntries` output after the U2 docs).

The plan expected these to need edits, but they did not:
- `network-plan.test.ts:2908/2982` and `fixture-network-bookstore.test.ts:62` read only `identity_id` from the catalog, never `about_title`.
- `fixture-network-bookstore` never previews fresh sites, so it got no research file.
- `capture-topic-facts.ts`, `replan-kill-child.ts` and `live-plan-run.ts` needed nothing. live-plan-run goes through `execPoolBuild`.

## Worker interface notes (accepted)

These refine D2 and D8. No locked decision changed.
- `loadAboutTitles(path, networkDir)` takes the 00-network dir that the remedy names, because the research file sits one level above the frozen file.
- `assertAboutTitlesValid` is exported and shared by the resolver and the freeze.
- A held persona title equal to its own site's file entry is not a second holder. Without this, a live network would refuse its own earlier titles.

## Criterion proofs (all on 543f36862)

| Criterion | Command | Result | Log |
|---|---|---|---|
| C1, C2 | `bun test ./.claude/skills/arch-plan-satellite-network/test/about-titles-plan.test.ts` | 2 pass | `check-c1-c2-plan-1795122221535-1528932.log` |
| C2, C3 | `bun test ./.claude/skills/arch-discover-providers/test/about-titles.test.ts ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` | 52 pass | `check-c2-c3-pools-1795122222857-1529036.log` |
| C4 | `bun test .../topic-ownership-absent.test.ts .../site-draws-preview.test.ts` | 15 pass. `BASE_PREVIEW_SHA256` holds, plumbing baseline holds | `check-c4-hash-1795122225123-1529190.log` |
| C4 | `git diff 1ab978d66...HEAD --stat -- '**/recording/**' '**/ledger.json' '.claude/workflow/scripts/fixtures/pilot-trials/snapshot/**'` | empty | — |
| C5 | reviewing seat reads the doc checklist files | not run by A | — |
| all | `akrogon verify` (checks: cheap) | green, wall 27s | receipt for 543f36862 |
| regression | 81 test files: D13, the fixture-ctx and run-fixture consumers, driver tests, criterion tests | all exit 0, wall 264s | `check-regression-2-1795122507641-1530158.log` |
| types | `bun run hooks:typecheck && bun run skills:typecheck` | 0 | `check-typecheck-1795122237992-1529447.log` |

Base status before the leaf: the 38 D13 files were green on 970d0715a (`check-d13-base-1795120958908-740071.log`). After wave 1, 23 were red with `ABOUT_TITLES_MISSING`, as expected (`check-d13-wave1-1795121168239-979461.log`).

## C3 deliberate breaks (temporary edits on the U1 code, discarded)

| Violation | Edit | Result | Log |
|---|---|---|---|
| V1 drop peers from held | comment out `held('peer', …)` in `aboutTitleSets` | red: live freeze case | `check-c3-v1-no-peers-1795121813725-1295402.log` |
| V2 research overwrites a frozen title | merge `{ ...frozen, ...research }` | red: carry-over case | `check-c3-v2-overwrite-1795121822062-1308082.log` |
| V3 count on-disk fresh personas as held | add fresh sites' disk persona titles to held | **stays green** | `check-c3-v3-disk-held-1795121837346-1334425.log` |
| V4 call the preview from the freeze | `previewSiteDraws` inside the freeze | red: 3 freeze cases | `check-c3-v4-preview-1795121854997-1361757.log` |
| V5 drop kept sites from held | comment out `held('kept', …)` | red: live freeze case | `check-c3-v5-no-kept-1795121817340-1301363.log` |

V3 reason: U1's own-site rule ignores a held title equal to that site's own file entry. A fresh site's on-disk persona title equals its frozen entry in every state except one: the frozen file is deleted and the research swaps titles between sites. The planned case re-freezes the same titles, so it cannot catch V3. No case was added (A adds no case at implement). The reviewing seat decides whether this needs a case.

## Wall times

- regression-1 (76 files, a6f1b42b0): 316s
- regression-2 (81 files, 543f36862): 264s
- `akrogon verify`: 27s
- Every other command took seconds.

## Known limitations

- The title wording is the research model's choice and stays unproven. No `discovery/about-titles` run is recorded. The committed research files are hand-made test inputs that hold main's drawn titles.
- The freeze steps in cadence-capture, update-replay and record-topic-ownership run only inside paid sessions, so they are typecheck-only. The live-replay freeze ran in `print-plan builds the recorded research inputs before planning`.
- `run-satellite-update-replay.ts` freezes the pilot research file for the fixture-network config. Both hold the same four titles today.
- `three-theme-network` titles were computed from the pre-init draw. Its only post-init plan is in a test skipped by operator decision (paid re-record pending).
- `AboutTitlesStop.sites` is empty for duplicate or formula refusals. The site and the holder are named in `detail` and in the message.
- C3 V3, above.
- Limitations kept from the plan: a site removed from a live config while its title stays in the file reads as INVALID, and peers that share a title on old personas are never judged against each other.

## Unverified criteria

- C5 routing is read by the reviewing seat.
