# Brief U1: anatomy-titles

Worktree: /home/ivan/.akrogon/worktrees/framework/sourced-page-titles-u1 (detached at leaf HEAD 1797768eb; work and commit there).

## 1. Goal

Plan decisions D1, D4 (byte-freeze part) and D5 (docs part): in `generateSitemap`, `provider_review`, `service_city` and `geo_cluster` pages take `display_title` from the sourced name already drawn on the same iteration (`provider_name`, `city`, `geo_scope`) instead of `titleize(slug)`, so casing, "&", "." and accents survive. Everything else unchanged.

## 2. Acceptance criteria

- In `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, the page record built in the `for (let index = 0; index < count; index += 1)` loop sets `display_title` to `providerNames[index]` when `entry.page_kind === 'provider_review'`, `serviceCities[index]` when `service_city`, `geoScopes[index]` when `geo_cluster`, else the existing chain `pickedRecord?.title ?? questionRecord?.question ?? topicName ?? titleize(rawSlug)` exactly as today.
- One expression (ternary chain), no new helper, no schema change, no `validateSitemap` change, no `slugify` change. The home literal `'Home'` at the top of `pages` stays.
- `test/acceptance.test.ts` `validateSourcedTitles` passes: provider_review title === provider_name (`'Arōe Health & Wellness Co.'` byte-for-byte), service_city title === city, geo_cluster title === geo_scope, slugs/url_paths unchanged, other kinds keep `titleize(slug)`.
- The byte-freeze fixture `test/fixtures/byte-freeze/partner_business.sitemap.json` is re-recorded through the real writer path (see steps) and `question-records.test.ts` "partner_business sitemap bytes are unchanged" passes.
- Doc lines that now lie are updated: `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` (~L115, "every other kind keeps titleize(slug)") and `.claude/skills/arch-differentiate-satellite-anatomy/kit/quickref.md` (~L25, same sentence) must say the three record-sourced kinds take provider_name/city/geo_scope and only slug-pool kinds keep titleize(slug).

## 3. Read-first

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — the push block is ~L611-645 (look for `display_title: pickedRecord?.title ??`).
- `.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` — the pinned byte-freeze input (`site_type 'partner_business'`, niche 'hvac', `geography = { city: 'Phoenix', region: 'AZ', country: 'US' }`, seed `'0x01'`, `personas/persona-01.json`, `providers.json` fixture, `skillPoolPaths('hvac', geography)`; file written as `JSON.stringify(generateSitemap(input), null, 2) + '\n'`).
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` — `validateSourcedTitles` (the failing check, already committed).
- ponytail.md in the implement-issue skill folder.

## 4. Change list and interfaces

- Edit `generate-sitemap.ts`: the single `display_title:` expression in the `pages.push({...})` (one-line change; the source arrays `providerNames`, `serviceCities`, `geoScopes` are already drawn above the loop — `providerNames[index]` is defined exactly when the provider slug is, so no new guards).
- Re-record `test/fixtures/byte-freeze/partner_business.sitemap.json` by running a small throwaway `bun -e` script (under $TMPDIR, not committed) that imports `generateSitemap` and `skillPoolPaths` from the repo with the exact input above and writes the file.
- Edit the two doc lines.

## 5. Do-not

- Do not touch `slugify`, slugs, `url_path`, `validateSitemap`, the sitemap schema, or the CLI. Reason: locked design exclusions (slugs unchanged, no new invariant, CLI keeps placeholder). Exception: a revised brief from A.
- Do not write or edit any test. `validateSourcedTitles` red after your change = mismatch, return it.
- Do not touch `network-plan.ts` or anything under `dev-render-satellite` — other units own those.
- Restating: the exclusions are slug/url/schema/CLI/test edits; the only exception is a revised brief.

## 6. Ordered steps (~4 files, <30 turns)

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Confirm red: `akrogon run-check --name u1-red -- bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` — expect failure on `Ar E Health Wellness Co` vs `Arōe Health & Wellness Co.`.
3. Make the one-expression edit in `generate-sitemap.ts`.
4. Re-run acceptance; it must be green.
5. Re-record the byte-freeze fixture via the throwaway script, then run `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` — green.
6. Edit the two doc lines.
7. `bun run hooks:typecheck` must be clean.
8. Commit everything with message `feat(sourced-page-titles): source display_title from provider_name/city/geo_scope` and a `Test-Change:` trailer for the fixture file (re-recorded through generateSitemap because service_city/provider titles are now the sourced name).

## 7. Commands

- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts`
- `bun run hooks:typecheck`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when and report

All commands green; commit ID returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
