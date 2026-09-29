# Implementation report: verify-subject-allowlist (slot B)

## Outcome

Implemented. Verify checks each page against the same per-page allowlist prep writes, via one shared builder. All targeted suites green; the two repo-wide reds (4 write-satellite-content failures, framework:verify lint) reproduce identically on a clean base worktree and are pre-existing.

- Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`
- Committed head: `cded0abe2a54a0d865073ddc00060a1d05ad637d`
- Branch: `verify-subject-allowlist`, worktree clean at head. No files under `issues/` on the branch (briefs/report live only in the registered checkout).

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (U1): added exported `buildPageProperNounAllowlist(siteAllowlist, title, page)` — site list merged with `extractPageSubjectEntities(title, page)`, deduped, longest-first sorted. The single per-page rule both sides call (D1).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (U2): `briefJson` calls the shared builder instead of its inline merge; removed the now-unused `extractPageSubjectEntities` import. Byte-identical output (D2).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (U3): `loadSite` retains sitemap pages as `pagesBySlug` on `SiteCtx` (empty map when unreadable, no new reads); `checkPage` builds one per-page list from `site.allowlist` + prep-brief title (fallback frontmatter title, then slug) + sitemap page, feeding both the paragraph scan and review `ctx.allowlist`; both `repairBrief` fallbacks use the same builder (D3/D4/D5).
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (U1): 3 builder unit blocks (merge, dedup, blank-geo skip, empty-title passthrough, longest-first order).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (U4): 3 appended D6b gate tests — title-subject page verifies clean, foreign name fails, sibling isolation.
- `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` (U5): appended D6c equality test — every real-prep brief allowlist deep-equals the verify recomputation (4 sites × 8 pages in the fixture run).

## Commands run with results

Targeted suites (lane, after final pick):

```text
$ bun ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
ok - page proper-noun allowlist merges site entries with title and geo entities
ok - page proper-noun allowlist dedupes and skips blank geo fields
ok - page proper-noun allowlist sorts merged entries longest-first
exit=0
```

```text
$ bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts
36 pass, 0 fail (33 pre-existing + 3 D6b)
$ bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
26 pass, 0 fail
$ bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts
2 pass, 0 fail (B2.1/B2.2 + D6c, 1308 expects)
```

Fail-first (U4 worker, temporary revert of the `checkPage` builder call to `site.allowlist`): all 3 D6b tests fail — T1 yields a 14-item repair instead of `[]`, T2 flags the title subject alongside the foreign name, T3 yields 2 repairs. Restored to green.

Changed-test command after every pick: `AKROGON_BASE=67f9c6f... sh -c '... && bun run hooks:parity && bun run contracts:verify'` → parity 17/17, `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warnings).

AC4 suite:

```text
$ bun test ./.claude/skills/write-satellite-content/test/
191 pass, 4 fail, 0 error, 195 tests across 17 files
$ bun run test:satellite-fixture-network
exit=0 (CONTRACT_TEST / BOUNDARY_TEST / NEGATIVE_SUITE / POOLS_TEST / RENDERED_PAIRS all PASS)
$ bun run hooks:typecheck
exit=0
$ bun run framework:verify
fails at lint: Found 11 errors (all in .claude/hooks/infrastructure/* + biome.json)
```

Pre-existing-failure evidence (clean detached base worktrees at `67f9c6f64`, then removed):

- `phase-close.test.ts`: 1 pass / 3 fail at base, identical to head (pretool `effort-pin-missing` refusals).
- `readable-outbound-links-e2e.test.ts` AC5.1/AC5.3: same single failure at base and head (assembly `anchor_judgment_body_mismatch` on `best-tucson-hvac`, untouched code path).
- Full `biome lint`: 11 errors at base, identical 11 at head. The 6 touched files: 3 errors at base and 3 at head, all on pre-existing lines (verified line-by-line); warnings 30 → 30. No new lint error from this leaf.

Artifact paths: full-suite log `/tmp/wsc-full2.log`, fixture-network log `/tmp/fixture-network.log`, framework-verify log `/tmp/framework-verify.log`.

## Worker returns folded in

- U1: builder + unit tests, red (`not a function`) then green; commit `514421917`.
- U2: prep call swap, both targeted files green, no fixture updates; commit `501acab11`.
- U3: verify change, 33/33 pre-existing gate tests green with no fixture updates; noted the dilutor-choice fallback always resolves `{}` (no `dilutor-choice-*` slug is a sitemap page — correct, matches prep's `?? {}`); commit `777234bf8`.
- U4: 3 gate tests with fail-first evidence; noted the revert covered the `checkPage` call only; commit `0d6685569`.
- U5: equality test over live prep output; noted the fixture exercises both the geography and null-geography branches but not `per_site_overrides`/`supplied_facts` (absent from the fixture); commit `6c002c476`.

All five cherry-picked cleanly onto the lane in order; lane changed tests run after each pick; every worker worktree removed before the full suite.

## Known limitations

- Plan open limitation preserved: subjects named only in body copy (never in the title) still flag `unknown_proper_noun`.
- `bun install` was required in the lane worktree (missing `node_modules` broke the render-dependent e2e); its `bun.lock` reorder was reverted, not committed.
- The D6c equality fixture has no `per_site_overrides` or `supplied_facts`, so those recomputation branches go unexercised there (same gap as the producer path under this fixture).

## Unverified criteria

- AC4 in the strict "suite passes" sense: the write-satellite-content dir has 4 failures and `framework:verify` fails at lint — but all reproduce identically at base (evidence above), so the leaf-verifiable reading ("no new failures in touched code") holds: every test covering this leaf's change is green and lint shows no new error in the 6 touched files.
- AC1/AC2/AC3 fully verified by the D6b gate tests and the D6c equality test.
