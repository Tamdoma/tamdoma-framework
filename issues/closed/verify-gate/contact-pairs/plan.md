# Plan: contact-pairs

Debate off; synthesized from brief + design against live code.

## Context

- `CONTACT_FIELD_PROFILES` holds 3 profiles x 2 layouts = 6 pairs (`satellite-vocabulary.ts:36-71`), so `network-plan.ts:703-705` halts `CONTACT_PAIRS_EXHAUSTED` for the schema's 10- and 15-site packages.
- Commit `653e3c604` shrank the site-nav e2e from 7 to 6 sites to fit the 6-pair cap. Design: return it to a real package size — 10 sites (9 affected + read-only peer site-7).
- Identity pool: `.claude/skills/arch-define-entity/data/editorial-identities.json` = 20 records. Max package size = 15. Target: 8 profiles x 2 layouts = 16 pairs.
- `runInit`/`runPlan` schema-validate the config; `package.size` enum is `{5,10,15}`, so a 17-site config stays schema-valid with `package.size: 15` and hits the pairs halt first.
- Contact slug pool observation data already has 18 `contact/default` slugs; build-pools sizes the shared contact pool by summed site need (build-pools.ts:307-317).

## Decisions

- D1: Add 5 profiles to `CONTACT_FIELD_PROFILES`: `callback` (name req, phone req), `compact` (email req, message req), `service` (name req, phone opt, subject req, message opt), `review` (email opt, subject opt, message req), `commercial` (name req, company opt, email req, subject opt). Every profile differs from every other by field id set; field `type` stays in `'text'|'email'|'tel'|'textarea'`. New ids are the exact list `['callback','compact','service','review','commercial']` in that order.
- D2: Size-fits check is a test, not shipped code — new `package-pool-size.test.ts` under dev-render-satellite/test (picked up by `test:render-satellite`'s dir glob): max of `package.size` enum (parsed from `satellite-network-config.schema.json`) <= `contactPairs().length` and <= `editorial-identities.json` records length; negatives: contactPairs sliced to 14 fails, record count 14 fails.
- D3: contact-page-e2e gains a new test: `seedRoot(root, NETWORK_ID_15, extraPeers=10)` → real init+plan → 15 distinct contact pairs across sitemaps; plus `seedRoot(..., NETWORK_ID_MAX, extraPeers=12)` → `runPlan` halts `CONTACT_PAIRS_EXHAUSTED` (17 sites > 16 pairs), no persona written. The existing 9-site exhaustion test is updated to 17 sites/16 pairs (it is currently dead code: 9 <= 16).
- D4: `peerCities` in `contact-page-e2e.fixtures.ts` extends to 12 entries (Tucson/Albuquerque alternating, the only recorded geographies).
- D5: `extra-sites.json` gains sites 6, 8, 9, 10 inside existing geographies: site-6 review_or_comparison/Tucson, site-8 local_qa/Albuquerque, site-9 partner_business/Tucson (no `entity_intake`), site-10 info_or_blog/Albuquerque. `site-nav-e2e-run.ts` sets `config.package.size = 10`.
- D6: Chrome math for N=10 is deterministic: static quota 2 (filled by affected sites-1,2), pinned/pinned-bar 4/4, menus drawer/overlay/sheet 4/3/3. `EXPECTED_MIX` updates per-site; `plan.mix` asserts `{pinned:4,'pinned-bar':4,static:2,drawer:4,overlay:3,sheet:3}`; negative sheet-quota comment updates to N=10 (quota 3).
- D7: `layout_variance_seed_offset` is re-derived by running the runner once with a probe value and reading each site's section-root count vs header row; the final value keeps every site in the same 4-roots/5-roots band it had at N=6.
- D8: render-page.test.ts gains a `contact profiles` describe: for each new profile id (listed verbatim), `renderPage` with `contactForm: {field_profile:id, layout}` for both layouts emits `id="contact-<field>"`/`for="contact-<field>"` for every declared field and asserts the field-set literals.
- D9: `test:satellite-vocabulary-enums` needs no registration — `field_profile`/`layout` are free-form strings in both schemas; the check keeps passing untouched.
- D10: Renderer (`render-page.ts:404-428`), planner allocation and package sizes are unchanged; no docs or skills mention contact profiles — no doc updates needed.

## Read-first

- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (contactForm ~line 404)
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` + `fixtures/site-nav/`
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` + `.fixtures.ts`
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` (ctxA/sourceFor)
- `.claude/skills/arch-plan-satellite-network/scripts/chrome-plan.ts` (N=10 quotas)
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (package.size enum)
- `.claude/skills/arch-define-entity/data/editorial-identities.json` (20 records)

## Waves

### Wave 1

- U1: add 5 profiles per D1 to `satellite-vocabulary.ts`; keep `CONTACT_LAYOUTS` and `contactPairs()` untouched.
- U2: new `test/package-pool-size.test.ts` per D2 (independent file).
- U3: `contact-page-e2e.fixtures.ts` `peerCities` extension + add the two new tests + update the stale 9-site test in `contact-page-e2e.test.ts` per D3/D4.
- U4: `render-page.test.ts` new describe per D8 (independent file).

U1/U2/U3/U4 share no owned paths; U3/U4 only need the 16-pair pool to exercise, so they verify after U1 lands (sequenced inside the wave).

### Wave 2

- U5: `extra-sites.json` (D5) + `site-nav-e2e-run.ts` widening (D5-D7): `AFFECTED` → sites 1-6,8,9,10; `SENTINEL` entries; `package.size = 10`; `EXPECTED_MIX` and `plan.mix` per D6; counts 6→10 in `render.all`/`review_results`; comments/header; re-derive `layout_variance_seed_offset` (D7).
- U6: optional assertion of all-distinct `contact_pair` across the 10 sitemaps inside U5's file (same owner — folded into U5).

## Done-criteria → proof

| # | Criterion | Proof command | Catches | Size | Rerun trigger |
|---|-----------|---------------|---------|------|---------------|
| 1 | 15-site plan draws 15 distinct pairs; pool-one-smaller halts | `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` | pair-pool arithmetic, draw-without-replacement regressions | minutes | vocabulary/profiles, planner, fixture changes |
| 2 | size-fits check fails over real schema+pools | same command file `package-pool-size.test.ts` via `bun run test:render-satellite` | schema size cap outgrowing pools | seconds | schema, profiles, identity pool changes |
| 3 | each new profile renders its fields | `bun run test:render-satellite` (render-page.test.ts) | profile/renderer drift | seconds | profiles, render-page.ts |
| 4 | `test:render-satellite` green with 10-site nav e2e; `test:satellite-vocabulary-enums` green | `bun run test:render-satellite && bun run test:satellite-vocabulary-enums` | e2e pipeline regressions | minutes (e2e ~3-8 min) | any satellite surface |
| 5 | `bun run contracts:verify && bun run hooks:parity` | those two | contract/parity drift | minutes | config/test edits |

## Notes

- No env vars needed; `akrogon status` shows no `Missing:` entries; design states no auth/secrets involved.
- Restart boundary for the slow e2e: the runner is one `spawnSync` from `site-nav-e2e.test.ts`; iteration can run `bun site-nav-e2e-run.ts <dir>` directly and read `result.json` for the failing check id.
- Limitation kept: pair draw determinism under peer reservations is already covered by the existing e2e; the 15-site test verifies count/distinctness, not byte-stability across replans.
