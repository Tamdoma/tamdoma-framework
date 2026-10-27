# Sub-brief 4 — U4: fixture contact renames and baseline re-record

Worktree: `/home/ivan/.akrogon/worktrees/framework/contact-route-u4`

## 1. Goal

Implement plan decisions D9–D10 of `plan.md`: the four recorded fixture sites re-record their contact page under slug `contact` (route `/contact`, title `Contact`), and `plumbing-plan-baseline.json` is regenerated so `site-draws-preview.test.ts` criterion 1 passes again.

## 2. Numbered acceptance criteria

1. `sites/site-{1,2,3,4}/07-build/dist/` contains `contact/` (with `index.html` and `thank-you/`) and no directory named after the old slug.
2. `sites/site-{1,2,3,4}/04-content/` contains `briefs/contact.json` and `pages/contact.md`, none named after the old slug.
3. No old contact slug string (`helpful-resources`, `24-7-services`, `request-service`, `service-hours`) survives anywhere under `sites/site-{1,2,3,4}/04-content/` or `07-build/` — this covers `slug`, `url_path`, `page_slug` fields, frontmatter, `weave-manifest.json` `pages[].slug` and `placed_dilutor_urls[].page_slug`, and the dist `sitemap.xml`/HTML links.
4. Each renamed page's `title` field and `<title>`/heading in the dist HTML reads `Contact` (old slug-derived titles like `24-7 Services` replaced).
5. `fixtures/plumbing-plan-baseline.json` is regenerated from an actual `runPlan` against the staged fixture — the byte-compare test `criterion 1` in `site-draws-preview.test.ts` passes.
6. `fixtures/README.md` updated if it names an old contact slug.
7. `homepage-chain/seed` and `sites/site-5/` are untouched (no `contact_pair` there, no contact dist dir).

Old slug per site: site-1 `helpful-resources`, site-2 `24-7-services`, site-3 `request-service`, site-4 `service-hours`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` — `sites/site-1..4`, `fixtures/README.md`.
- `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — `stage()` and `artifactHashes(root)` (top of file): the baseline is `artifactHashes(artifactRoot)` after `stage()` + `writeAllEligible` + `runPlan`, serialized as `{ hashes: { rel: sha256 } }`. Copy that code verbatim into a throwaway script.
- Snapshot source the test stages from: `.claude/workspaces/seo/satellite-network/test/../scripts/fixtures/pilot-trials/snapshot/files` → i.e. `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/files/seo/satellite-network/fixture-network-2026-q1` and `.spec/workspaces/seo/satellite-network/fixture-network-2026-q1` (resolve `SNAPSHOT_FILES` in the test for the exact path).

## 4. Change list and needed interfaces

Owned paths: everything under `.claude/workspaces/seo/satellite-network/test/fixture-network/` and `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json`. Nothing else.

Steps:

1. Mechanical rename per site: `mv` dist dir, brief, page md; then `grep -rl '<oldslug>'` inside the site's `04-content/` and `07-build/` and replace every occurrence with `contact`; likewise `/<oldslug>` → `/contact` inside files (url_path, links, sitemap.xml loc). Check `title:` fields: where they hold a slug-derived title (`Helpful Resources`, `24-7 Services`, `Request Service`, `Service Hours`) replace with `Contact`. `checkLinkPayload`/`buildPayload` only need structural consistency, but keep the fixture semantically clean.
2. `git rm`/stage nothing — plain edits in the worktree.
3. Baseline re-record: write a small bun script (delete it after) that replicates the test's `stage()` into a temp project root (set `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`, `resetRepoRootCache`, copy snapshot dirs), runs `writeAllEligible(configPath, join(artifactRoot,'00-network'), ledgerPath, '2026-10-17T00:00:00.000Z')` then `runPlan({ config, controlRoot, artifactRoot, now: '2026-10-17T00:00:00.000Z' })`, then serializes `artifactHashes(artifactRoot)` (same ROOT-normalization + sha256 as the test) to `fixtures/plumbing-plan-baseline.json` in the `{ hashes }` shape. Imports: `runPlan` from `arch-plan-satellite-network/scripts/network-plan.ts`, `writeAllEligible` from the same module the test imports, `networkControlRoot`/`networkArtifactRoot`/`resetRepoRootCache` from `_shared/scripts/*` as the test does.
4. Run `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts -t 'criterion 1'` — green. If it fails, diff `actualKeys` vs `expectedKeys` from the error and fix the fixture, not the test.
5. Check `fixtures/README.md` and the `pool-observations.json` fixture for old-slug mentions; update doc text only (observations fixture entries are inputs, keep them as recorded unless they reference a slug that must exist — verify by running the preview tests).
6. Commit on the worktree's detached HEAD.

`bun install` has already populated `node_modules` in this worktree's repo cache; if imports fail, run `bun install` first.

## 5. Do-not, reasons and exceptions

- Do not edit any `.test.ts` file — planned tests stay as committed; a red planned test means the fixture is wrong.
- Do not touch `homepage-chain/` or `sites/site-5/` content.
- Do not edit `observations-pools.json` contact entries — plan D5 keeps them.
- Old slug must not survive anywhere: leftover strings drift the baseline hash and fail criterion 1.
- Restating: a mismatch returns with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

As section 4. Advisory: ~30 renamed/touched files, under 25 turns.

## 7. Commands

- `grep -rn 'helpful-resources\|24-7-services\|request-service\|service-hours' .claude/workspaces/seo/satellite-network/test/fixture-network/sites` — expect zero hits after your edits.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts -t 'criterion 1'` — expect green.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — expect all green.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
