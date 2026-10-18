# Brief 1 — U1: shared offerRoutes + reserve-offer (wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/landing-composition-u1 (detached at leaf HEAD)

## 1. Goal

Plan D4 + D6's shared route half: the offer route calculation lives once as `offerRoutes(slug, variants)` in `.claude/skills/_shared/scripts/offer-routes.ts`; `reserve-offer.ts` consumes it and writes the same routes as before (done-criterion 6).

## 2. Acceptance criteria

- `.claude/skills/_shared/scripts/offer-routes.ts` exists, exporting `offerRoutes(slug: string, variants: string[]): { routes: string[]; optional_routes: string[]; sitemap_urls: string[] }` producing exactly the arrays `reserve-offer.ts buildEntry` produced inline: `routes = [/<slug>, .../<slug>/v/<variant> each, /<slug>/disclaimer, /<slug>/thank-you]`, `optional_routes = [/<slug>/privacy]`, `sitemap_urls` = routes without thank-you.
- `reserve-offer.ts` calls `offerRoutes` in `buildEntry`; reserved `OfferEntry` output identical for the same slug+variants.
- Planned test: `bun test ./.claude/hooks/tests/landing-composition.test.ts` — its `criterion 6` describe goes green; the other describes may stay red (they belong to other units).

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` — `buildEntry` (~:71-83), `OfferEntry` interface.
- `.claude/skills/_shared/scripts/family-membership.ts` — style precedent for a `_shared/scripts/*.ts` module.
- `.claude/skills/_shared/libraries/landing-census.ts` — export style.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

Owns: `.claude/skills/_shared/scripts/offer-routes.ts` (new), `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (edit).

- `offerRoutes` is pure: no fs, no env, deterministic for (slug, variants). Keep the exact array order and trailing-slash-free routes the current code emits.
- `reserve-offer.ts`: `import { offerRoutes } from '../../_shared/scripts/offer-routes'` (match sibling import style); `buildEntry` destructures the three arrays. No other change; `formsKeyEnvFor`, collision logic, CLI untouched.

## 5. Do-not

- Do not change route values or add routes (thank-you stays in routes but out of sitemap_urls).
- Do not edit tests (landing-composition.test.ts is planned; red elsewhere is a mismatch).
- Do not add flags, config, or validation the current code lacks.
- Mismatch path: return a mismatch with evidence to the plan author; the exception is a revised brief from A.

## 6. Ordered steps

1. Create `offer-routes.ts` with the three arrays verbatim from `buildEntry` (AC1).
2. Refactor `buildEntry` to consume it (AC2).
3. Run the targeted test command (section 7); `criterion 6` green.

Advisory: 2 files, under 12 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/landing-composition.test.ts` (only `criterion 6` must pass; note the rest can stay red).
- `bun run hooks:typecheck` if it exists as a script alias — check `package.json` for the name the repo uses (`framework:typecheck` or similar) and run the typecheck that covers `.claude/skills/_shared/scripts/`.
- `bun .claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts` — the reservation fixture runner; must stay green.

## 8. Done-when / report

All three commands show the expected results. Commit the two files with a `feat(landing-composition):`-style message naming the shared route function.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
