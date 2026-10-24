# Review A: neutral-identities

Base `e074c1a1a`, reviewed head `fb8cb8a2f` (4 content commits + 1 trailer-only). Diff: two data files re-prosed, one new fixture root, one new test file.

## Evidence

- `bun test .claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` — 2 pass (`check fixture-bookstore-tests: 0 …-1792348827977-2922525.log`): pins identical to HEAD-state draws, real `buildProviders` + `poolsMain` green on the fixture.
- `bun test .claude/skills/arch-define-entity/test/` — 27 pass (`check arch-define-entity: 0 …-1792348817879-2911750.log`).
- `git diff --name-only origin/main...HEAD -- '**/persona.json'` — empty (`check frozen-personas-unchanged: 0 …-1792348828106-2922707.log`).
- Config schema: `assertValidSatelliteConfig` on the bookstore config — `check bookstore-config-schema: 0 …-1792349076083-3030897.log`.
- `akrogon verify` — green on `fd7f11623` (`check-cheap-1792348862789-2924538.log`); head since then is trailer-only.
- Live surface traced: `seedFixtureNetwork` copies exactly the three `00-network` files + config; preflight requires `control/satellite-network-config.json` + `00-network/`; the fixture carries both. Test draw mirrors `previewSiteDraws` (`site-draws.ts:608-613`: `assignPersonaCell` over `city + ', ' + region`, config-order blacklist) and `generatePersona`'s identity seed — production-equivalent.
- Neutral audit: zero home/trade noun hits across both rewritten files; provider/pool fixtures carry zero trade or homeowner leakage; every host is `*.example`; ranking matches observations with the client strictly first; `geo_key`s match `geoKey` for both cities.

## Criteria

1. Same seed → same IDs/cells: pinned draw test green post-rewrite. Proven.
2. No trade reader framing: diff is prose-only; audit clean; judged here — holds.
3. Non-trade replay writes niche content: **accepted by operator decision O1 without live proof** (plan Implementation notes, report). Offline boundary evidence: builders green, config schema-valid, all `checkConfig` invariants (4 site types, ≥2 cities, industry ≠ hvac) hold.
4. Plumbing replay still fits: same O1 acceptance; the rewrite's production-visible change ("a reader") is trade-neutral by construction and the pins prove selection untouched.
5. Frozen personas unchanged: empty diff proven.

## Findings

N1 (Nit). `ed-20` keeps "workmanship standards" / "how the work should be done" — a craftsmanship-leaning phrase that still reads home-improvement-adjacent in a non-trade persona. Deferred: C2 is judged-not-word-listed, and a bookstore site's neutral identity text still reads fine; promote to a Fix only if a reviewer judges this phrasing trade-specific on its face.

N2 (Nit). Bookstore slug pools cover only the 8 groups the current config hash draws; a future config change that flips a drawn cell hits `POOL_COUNT_INSUFFICIENT`. Deferred: the fixture is pinned to this config by `network_id`; the seed test fails loudly naming the missing group.

Docs: no documented behavior changed; `runbook.md:107` already documents `--fixture-root` and no index enumerates fixture roots, so no doc update was due.

## Verdict

`nits`
