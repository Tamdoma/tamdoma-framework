# Implementation report: contact-pairs

Base: 23fe386316be7f45e4d79e3eb171c936653a109c
Head: be0ec2bf4 (5 commits on `contact-pairs`, all worker worktrees removed)

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — 5 new `CONTACT_FIELD_PROFILES` (callback, compact, service, review, commercial), each with a distinct field-id set; `contactPairs()` now returns 16. (U1)
- `.claude/skills/dev-render-satellite/test/package-pool-size.test.ts` — new: parses schema `package.size` enum, `contactPairs().length`, `editorial-identities.json` records; positive on shipped data + two negatives. (U2, done-criterion 2)
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` + `.fixtures.ts` — `peerCities`→12, `buildConfig` stamps `package.size`, `buildPreHaltInputs()` for the exhaustion test; 9-site test → 17 sites/16 pairs; new 15-site distinct-pairs test. (U3, criterion 1)
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` — `describe('contact field profiles')`: 5 profiles × 2 layouts assert every declared `id="contact-*"`/`for="contact-*"` and required flag, plus pairwise field-set distinctness. (U4, criterion 3)
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` + `.test.ts` + `fixtures/site-nav/extra-sites.json` — fixture network back to a real package size: 10 sites (9 affected + peer site-7), `package.size=10`, N=10 `EXPECTED_MIX`/quotas, `plan.contact_pairs_distinct` check, `layout_variance_seed_offset=175`, `neg.chrome_mix` 7 sheet peers > quota 3. (U5, criterion 4)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `modules.json`, `renderers/1.6.3/`, `test/fixtures/renderer-expectations/1.6.3.json` — renderer bump 1.6.2→1.6.3 + re-freeze. **Plan gap found by U3:** e2e renders spawn the frozen bundle, which embedded the old 3-profile snapshot; drawn pairs with new profiles halted `CONTACT_PAIR_INVALID`. Same bump pattern as 1.4.0→1.5.0 (86d495086). (U5 addendum)

## Findings resolved during implement

- F1 (U3): `local_qa` persona eligibility = 4 archetypes × 3 temperaments = 12 cells; a 17-site all-QA config is unprovisionable by build-pools. 17-site test uses real pre-halt inputs only (`execProviderBuild` + recorded `citations.json`), proving `CONTACT_PAIRS_EXHAUSTED` fires before persona/pool consumption — the criterion's actual guarantee.
- F2 (U3→U5): frozen-bundle vocabulary snapshot (above).
- U5 also found `site_type_distribution` acts as a per-type cap in the config schema; set to actual counts, and variant-assignment switched to an explicit map because `local_qa` sites always draw ≥5 nav roots that overflow shared-row headers. All three header variants still covered.

## Commands run with results

| Command | Result | Wall time |
|---|---|---|
| `bun test ./.claude/skills/dev-render-satellite/test/package-pool-size.test.ts` | 3 pass 0 fail | seconds |
| `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts` | 34 pass 0 fail (211 expects) | seconds |
| `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` | 5 pass 0 fail (429 expects) | ~9s |
| `bun test ./.claude/skills/dev-render-satellite/test/` (full suite, criterion 4) | 143 pass 0 fail (1905 expects), incl. site-nav e2e 10-site run (409 checks, all_pass) | 398s |
| `bun run test:satellite-vocabulary-enums` | `ENUM_CHECK PASS files=20 enums=76` | seconds |
| `bun run contracts:verify` | `contracts: ok` | seconds |
| `bun run hooks:parity` | 17 pass 0 fail | ~1s |

Criterion mapping: 1→contact-page-e2e (15 distinct pairs + 17-site halt naming 17/16); 2→package-pool-size.test.ts; 3→render-page contact field profiles describe; 4→full `test:render-satellite` green with 10-site network + enums PASS; 5→contracts:verify ok + hooks:parity 17/17.

## Worker summary

- U2 → `001166333` (package-pool-size test)
- U3 → `7d40c45ce` (contact-page e2e; surfaced F1/F2, resolved per replies above)
- U4 → `20940aeee` (render-page profile tests)
- U5 → `be0ec2bf4` (10-site nav e2e + 1.6.3 re-freeze)
- U1 + integration + proof runs by A.

## Known limitations

- `layout_variance_seed_offset=175` is coupled to the N=10 config; a seed/variant bump needs re-verification (worker-noted).
- The 17-site exhaustion test proves halt ordering, not full-pool behavior at scale (QA cell cap makes a 17-site all-QA config unprovisionable anyway).
- `bun install` was needed in the lane (worktree `node_modules` predated `markdown-it` in bun.lock); untracked, no lockfile diff.

## Unverified criteria

None — all five done-criteria verified on the committed head.
