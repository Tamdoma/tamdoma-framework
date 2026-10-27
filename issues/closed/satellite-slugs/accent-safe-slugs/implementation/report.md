# Report: accent-safe-slugs (implement, slot A)

Serial-solo run (plan waves each hold one unit; `implement: subagents` config but no delegation under the serial-solo rule).

## Refresh

`git fetch origin` at pass start: `origin/main` = `9a1a71726`, identical to `AKROGON_BASE` and the leaf's parent. No rebase needed; branch unchanged.

## Changed files

- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` — private `slugify` exported; body gains `value.normalize('NFKD').replace(/\p{M}/gu, '')` ahead of the unchanged lowercase/ASCII/trim/50-chain (plan D1). `geoKey` inherits the fold for the city (D2).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — local `slugify` deleted; all 9 call sites now resolve to the shared import `{ geoKey, slugify }` from pool-paths (D3). `titleize` stays local.
- Test files were already committed at plan.synthesis (`e07e71789`): new `pool-paths.test.ts` and `validateAccentFoldSlugs()` + D5 literal in `acceptance.test.ts`.

## Criterion proofs (head `1ff11a923`)

| Criterion | Command | Result | Log |
|---|---|---|---|
| 1, 4 (unit) | `bun test ./.claude/workspaces/seo/satellite-network/test/pool-paths.test.ts` | `check slug-unit: 0` — 5 pass, including `aroe-health`, `s-ren-clinic`, `wei`, `odz`, `sao-paulo-sp`, `phoenix-az` literals | `implementation/check-slug-unit-1793044590801-3548267.log` |
| 1, 2, 3 (sitemap surfaces) | `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` | `check accent-acceptance: 0` — `validateAccentFoldSlugs` green: `Arōe Health`→`aroe-health`, `Québec …` service cities→`quebec-…`, `München …` geo scopes→`munchen-…`, `Señor …` topics→`senor-…`, `site_id` literal unchanged, no local `function slugify`, shared import present; `validateSourcedTitles` green with the D5 literal and unchanged ASCII oracle | `implementation/check-accent-acceptance-1793044593121-3548622.log` |

Planning-era red evidence (pre-product commits) is recorded in `plan.md` § Red status: missing `slugify` export, `ar-e-health-wellness-co`/`ar-e-health` under the old rule, and per-condition violation reds C1/C3/C4 plus a green sanity run under the temporary implementation.

## Checks

`akrogon verify` on `1ff11a923`: `verify cheap: 0` — leaf green. Log `implementation/check-cheap-1793044620338-3549724.log`. No other `checks` commands configured; `merge_checks` runs at merge.

## Docs

None stale: no doc names the old rule; plan § Doc checklist confirmed no prose surface teaches the slug function.

## Known limitations

- Design-stated: two names folding to one slug still refuse via `PROVIDER_SLUG_COLLISION` / duplicate `url_path`; an existing drawn network with accented names sees `STALE pages`/`PLAN_FIT_STALE` and identity-binding mismatches (schema-mapper/audit) with no automatic rename — accepted by Q2 → 2a.
- Bun's NFKD table leaves ø/ß/ł atomic, which is what criterion 4 depends on; a Unicode-data change in a future Bun would flip those literals, by design pinned as literals so the drift is loud.

No unverified criteria, no blockers, no worker returns to fold.

## check.fix round (2026-10-26, review-B F1)

Rejected merge run `eaa05f60-37a2-40e1-aac8-7606fa6143ab` on tested top `35747c745` (rebase target `8b583fd39`): `bun run framework:verify` exit 1 via `test:satellite-network-plan` — `network-plan.test.ts` `fresh plan titles provider_review, service_city and geo_cluster pages from their source fields` expected `ar-e-health-wellness-co` from its test-local old-rule `slugFor`.

Reproducing command: `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'fresh plan titles provider_review, service_city and geo_cluster pages from their source fields'`.

- Red on rejected head `35747c745`: `check accent-planner-expectation: 1`, `implementation/check-accent-planner-expectation-1793049211788-1735072.log` (`provider_review slug is unchanged slugify(provider_name)` → false at :1246).
- Repair `2049542fc`: the accented provider's expectation becomes the literal `aroe-health-wellness-co` (same shape as plan D5); `slugFor` stays the ASCII oracle for the other providers — no expectation weakened.
- Green rerun on `2049542fc`: `check accent-planner-expectation: 0`, `implementation/check-accent-planner-expectation-1793049219801-1740632.log` (52 expects pass).
- Sibling sweep: the only other `Arōe` fixtures (`render-frozen-titles`, `render-page`) already expect `aroe-health-wellness-co` or never slug the name; excluded-rule copies (`update-units`, `prepare-briefs`) untouched by design.
- Rerun proofs on `2049542fc` (product diff unchanged; reran for the new head): `check slug-unit: 0` `check-slug-unit-1793049232474-1753012.log`, `check accent-acceptance: 0` `check-accent-acceptance-1793049233168-1753716.log`.
- `akrogon verify` on `2049542fc`: `verify cheap: 0`, leaf green, `implementation/check-cheap-1793049257336-1755801.log`.
