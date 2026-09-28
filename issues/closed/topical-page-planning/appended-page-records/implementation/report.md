# Implementation report: appended-page-records

Base: `22eab2e7aa51c51c25254249c671e26ce530f01e`
Head: `629de96f58d0525ab3f2d30496ffd564090f2dd2`
Branch: `appended-page-records`, 6 commits, worktree clean, no `issues/` files on branch.

## Changed files and reasons

- `seo/satellite-network/lib/update-cycle.ts`: `new_article` split into article (`group: string`) and blog_post (`group: null`) variants, both with `subject`/`slug` (D1).
- `seo/satellite-network/schemas/ledger.schema.json` + `write-satellite-publish-cadence/data/drip-suggestions.schema.json`: same split as `oneOf`; no slug pattern in schemas (D1).
- `write-satellite-publish-cadence/scripts/run-drip-cadence.ts`: sitemap `group`/`subject` read, `SitePage.subject`, draft `subject/slug/group`, `<slug>-seasonal-guide` deterministic slug, `seenSlugs` pre-filter, `cycleIdeas` copies all four (D2-D4).
- `write-satellite-publish-cadence/kit/prompt-templates/new-article.md`: v1.1.0 demanding subject/slug/group (D3).
- `write-satellite-publish-cadence/scripts/regenerate-fixture.ts` + canned `new-article` fixture (rehash `e981964f…`) + regenerated sitemaps/manifests/pages/dist + `data/drip-suggestions.example.json` + `test/run-fixture.ts` (T2 new fields, new T2b slug-collision case): `hvac-hub` topic_hub group source per site, new-shape suggestions (D2).
- `arch-plan-satellite-network/scripts/network-plan.ts`: `slugifyTitle` deleted, authored slug recorded verbatim, `assertValidPageRecord` value check (blog maps to `topic_hub` kind), collision sets over pool records plus every config-site sitemap plus pending ideas with deployed-`applied` replay exemption and emitted-set dedup by `planned_slug`, group-match parenting (modulo deleted), `record_id/subject/group` persisted (D5-D9, D11).
- `write-satellite-content/scripts/update-units.ts` + `scripts/prepare-briefs.ts`: `planned_slug ?? idea.slug` resolution, `fallbackFields` subject param (D5, D10).
- Tests: reshaped `update-cycle`, `ledger-schema` (+5 split assertions), `network-plan` (+7 cases), `update-units` (+`ideaSlug`), `prepare-briefs` (+differing-slug/subject) suites.
- New `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts`: 3 tests, 46 expects, real chain on the `page-records` fixture network (D12).
- Docs: `suggest-new-article.md`, cadence `quickref.md`, `arch-plan-satellite-network/SKILL.md` (content docs proven claim-free by grep).

## Commands run with results and artifact paths

Lane-final verification (all with `AKROGON_BASE=22eab2e7…` exported):

- `bun test ./claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts`: exit 0, 3 pass, 0 fail, 46 expects. Temp runs: `/tmp/appended-page-records-e2e-H4HJCa`, `/tmp/appended-page-records-unplaceable-f7x70K`, `/tmp/appended-page-records-collision-rejwEg` (criterion 7 artifact; worker run at `/tmp/appended-page-records-e2e-GLdEeF`).
- Touched suites: update-cycle 14 pass, ledger-schema 13 pass, network-plan 21 pass (347 expects), update-units 11 pass, prepare-briefs 22 pass (1031 expects), prepare-briefs-live-plan 1 pass, cadence `run-fixture.ts` `drip fixture smoke: ok`.
- Regression: `page-records-e2e.test.ts` 7 pass (1686 expects), republish 5 pass, site-state 11 pass, discard edge-cases 4 pass, deploy-core 42 pass, redeploy-reconcile 17 pass, satellite-ledger-core 12 pass.
- `bun run hooks:parity`: 17 pass, 0 fail. `bun run contracts:verify`: `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- Grep: `slugifyTitle` zero hits repo-wide; `slugify(idea.title` zero hits; `slugify(idea` only the two dilutor-choice lines (`slugify(idea.idea_id)`, `slugify(ideaId)`); `ordinal` zero hits in `network-plan.ts`.

Worker waves: U1 types+schemas, then U2 cadence + U3 planner + U4 briefs in parallel, then U5 e2e + U6 docs in parallel. Every return carried changed files, test results, limitations, and unverified criteria; all worker worktrees removed before the final suite.

## Plan mismatches for review

None. U3's missing-parent-rule halt and U2's fixture `topic_hub` page were pre-authorized by the plan's `## Implementation notes (2026-09-28)` refinements. U4's `slugify(idea.idea_id)` dilutor line and U2's `drip-suggestions.example.json` touch are within-plan exceptions (protected use, schema-required fixture).

## Known limitations

- Pre-`page-records` sections carry no persisted `group`, so they never match an appended article and are never backfilled (plan open limitation, unchanged).
- `cycleIdeas` is module-private, so the e2e runs the equivalent conversion (real drip-schema ajv validation, verbatim field mapping, real `updateNetworkLedger` write) rather than importing it; no source change was made to export it.
- The `page-records` fixture network has no `partner_business` site and `package.size` is enum-locked, so the e2e retypes `site-5` to `partner_business` in its temp config clone (with `entity_intake`, partner slug pools, Tucson neighborhoods); shared fixtures untouched.
- The e2e opens its cycle on all 5 sites (empty idea lists for non-idea sites) so peer exclusion keeps the redraw identical to the no-cycle plan; a partial cycle would redraw different groups.
- U4's lane run shows 11 pass in `update-units.test.ts` vs the worker's reported 12; the file holds 11 `test(` blocks and all pass (worker miscount, no false green).
- Collision detail names the first holder found (`record <id>`, `<site>/<slug>`, `pending idea <id>`, drawn/deployed/planned_slug labels).

## Unverified criteria

None. C1-C8 all exercised by the suites and gates above.

## Repair round 1 (check.fix)

- Before: `629de96f58d0525ab3f2d30496ffd564090f2dd2` (reviewed by A and B)
- After: `00240f8deebc00f0e990990b69ddc7b75482a634` (`appended-page-records u3f: span pending collision sets across all open cycle sites, fix sitemap read code and redundant cast`)
- Fixed: A-F1 (pending slug/title sets now span every open site in the cycle, rebuilt per site from the live ledger in config order; new cross-site test proves one records and one rejects `TITLE_COLLISION`, with fail-first evidence of both recording pre-repair), A-N2 (redundant `as string` removed from `ideaSlug`), B-N1 (affected-site sitemap reads halt `PLAN_SITEMAP_INVALID`, peers keep `PLAN_PEER_INPUT_MISSING`).
- No plan change: D7(c) already required cycle-wide pending scope; the repair aligns code to plan (see plan Repair notes). A-N1 left untouched as reviewer-scoped-out.
- Verification: network-plan 22 pass (351 expects), update-units 11 pass, appended e2e 3 pass, page-records-e2e 7 pass, prepare-briefs 22 pass, cadence fixture ok, parity 17 pass, contracts ok.
