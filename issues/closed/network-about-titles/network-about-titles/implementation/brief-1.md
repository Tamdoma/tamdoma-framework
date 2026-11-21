# Brief 1: U1 product core (network-about-titles)

## 1. Goal

Each site that draws fresh in a plan takes its About title from `00-network/pools/about-titles.json` instead of the shared identity catalog. Plan decisions D1-D10 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/network-about-titles/network-about-titles/plan.md` (read its Decisions and Interfaces sections; they are binding).

## 2. Acceptance criteria

1. `previewSiteDraws` and `runPlan` give every fresh site the file's title: `SiteDrawResult.about_title`, the about page `display_title`, and the written persona `editorial_identity.about_title` (D5, D6).
2. A fresh site without a title: the preview throws `AboutTitlesStop` before any draw or ownership read; `runPlan` rejects with `HALT: ABOUT_TITLES_MISSING: <.../00-network/pools/about-titles.json>: <sites>; run arch-discover-providers discovery/about-titles with output_path <00-network>` (D2, D6).
3. `build-pools.ts --check` catches the stop: exit 4, prints `MISSING about-titles.json <site>` per site or `INVALID about-titles.json <detail>`, before eligibility/facts/ownership verdicts (D7). With no fresh site the file is never read (live networks unchanged).
4. `build-pools.ts --about-titles <research> --network-config <cfg> --output-dir <00-network>` freezes per D8: carry-over byte-identical, `keep`/`append` lines, refuses empty/formula/repeated titles or ones normalizing equal to a held (peer or kept persona) title, exit 1 `HALT: ABOUT_TITLES_INVALID: ...` naming the site and the holder site, writes nothing on refusal; no preview, no draw gate; allowed on not-recorded, planned and recorded live networks. Exit 2 when combined with `--check`, `--observations` or `--ownership`.
5. `scratchGate` copies `pools/about-titles.json` into the scratch tree when the candidate lacks it (D9).
6. `editorial-identities.json` carries no `about_title`; `loadIdentityPool` and the preview no longer run `assertAboutTitleCatalog` on the pool (D3, D10).

Planned tests (already committed, do not edit): 
- `bun test ./.claude/skills/arch-plan-satellite-network/test/about-titles-plan.test.ts` (2 cases)
- `bun test ./.claude/skills/arch-discover-providers/test/about-titles.test.ts` (7 cases)
All 9 must pass. If one stays red with your code correct, or its expectation is wrong, return a mismatch with the output; never edit a test.

## 3. Read first

- plan.md Decisions D1-D10, Interfaces.
- `.claude/skills/_shared/scripts/site-draws.ts:631-760, 1009-1060, 1140-1170, 1310-1347`.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1090-1150, 1195-1215, 1340-1370, 1441`.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts:884-948, 1076-1110, 1156-1201, 1307-1430`.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:247-345, 434-470, 495-520`.
- Pattern to copy: `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts:126-170` (`TopicOwnershipStop`, `loadBoundOwnership`) and its catch in `build-pools.ts:905-916`.
- The tests: `.claude/skills/arch-discover-providers/test/about-titles.test.ts`, `about-titles-stage.ts`, `.claude/skills/arch-plan-satellite-network/test/about-titles-plan.test.ts`.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths (only these):
- New `.claude/workspaces/seo/satellite-network/lib/about-titles.ts`: `ABOUT_TITLES_FILENAME = 'about-titles.json'`; `class AboutTitlesStop extends Error { code: 'ABOUT_TITLES_MISSING' | 'ABOUT_TITLES_INVALID'; file: string; sites: string[]; detail: string }`; `loadAboutTitles(path): { titles: Record<string, string> }` (schema-checked through the repo's existing Ajv/schema helper used for the topic-ownership schema); `resolveAboutTitles({ poolsDir, configSiteIds, fresh, held }): Map<string, string>`.
- New `.claude/skills/arch-discover-providers/schemas/about-titles.schema.json`: `{ titles: { [site_id]: string minLength 1 pattern \S } }`, `additionalProperties: false` at both levels.
- `generate-persona.ts`: `HandoffInputs.about_title?: string` (+ partial input, validated non-blank like `business_name`); persona `editorial_identity` = selected record plus `about_title` when given; export `aboutTitleRefusal(entries, held?)` returning message or null (file entries vs each other and vs held; held vs held never judged); `assertAboutTitleCatalog` stays exported, halts on that refusal; `loadIdentityPool` stops calling it.
- `editorial-identities.json`: delete `about_title` from all 20 records, nothing else.
- `site-draws.ts`: export `aboutTitleScope(args: PreviewArgs): Promise<{ fresh: string[]; held: Array<{ site_id: string; kind: 'peer' | 'kept'; about_title: string }>; missing_inputs: string[] }>` and one pure `aboutTitleSets(...)` both it and `previewSiteDraws` use (D4); preview calls `resolveAboutTitles` after the kept scan, only when `fresh` is non-empty; fresh sites get `{ ...identity, about_title }` into `generateSitemap`; result `about_title` = kept doc's title for kept sites, file title for fresh; remove the `assertAboutTitleCatalog` call at :646.
- `network-plan.ts`: fresh `drawPersona` handoff passes `about_title: draw.about_title`.
- `build-pools.ts`: D7 catch in `parityGate`; D8 `--about-titles` mode (usage line updated); D9 scratch copy.

Shared test resource: none (tests use temp roots). Prerequisites: none. Worktree created at commit: 970d0715a5c09cc7832ea25b59ad705cbbff9b47 (worktree /home/ivan/.akrogon/worktrees/framework/network-about-titles-u1).

## 5. Do-not, reasons, exceptions

- Do not edit any path with a `test`, `tests`, `fixture(s)` segment or `*.test.*` name: tests are locked after planning and the leaf's test edits are A's. Exception: none; return a mismatch.
- Do not touch docs (`SKILL.md`, `kit/`, `subroutines/`): another worker owns them in parallel.
- Do not change identity id draws, seeds, blacklists or any pin: criterion 4 requires identical draws.
- No broad try/catch; catch only the specific stop/`ArtifactLoadStop` as existing code does. No fallbacks.
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside as a WIP commit; before returning, `git reset --soft <creation commit>` and make one commit for the unit.
- Many existing suites will go red because their networks have no titles file yet; that is expected and A fixes those setups in wave 2. Do not chase them.
- Change scope or an interface only through a mismatch to A; exception: a revised brief from A.

Reasons restated: tests and docs belong to other owners; identical draws are a criterion; the stash is shared.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. about-titles.ts + schema (criteria 2-4 base).
3. generate-persona.ts + catalog strip (criteria 1, 6).
4. site-draws.ts scope + preview (criteria 1-2).
5. network-plan.ts handoff (criterion 1).
6. build-pools.ts verdict, freeze, scratch copy (criteria 3-5).
7. Run the two planned test files; then `bun run skills:typecheck` and `bun run hooks:typecheck` and fix type errors in owned files.

Advisory size: 7 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name u1-plan -- bun test ./.claude/skills/arch-plan-satellite-network/test/about-titles-plan.test.ts`
- `akrogon run-check --name u1-pools -- bun test ./.claude/skills/arch-discover-providers/test/about-titles.test.ts`
- `akrogon run-check --name u1-typecheck -- sh -c 'bun run skills:typecheck && bun run hooks:typecheck'`

## 8. Done-when and report

All 9 planned cases green, typecheck green, one commit. Return the commit id and the `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
