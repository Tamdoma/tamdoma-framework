# Review A: noindex-deploy

Base: `ead88a1771f93144035299920451266ebdd3d63d`
Reviewed head: `6f690a2daf31746cc5c478a5cc95cff45c7f9d67` (fc9ed805f + 87a954bf2 + 6f690a2da)

## Criteria trace

- C1 (one detector): `detectAllNoindexDist` (deploy-core.ts:475) is the only noindex decision source; prep :1165 and bring-up :1585 are its only callers. Recursive `.html` walk, case-insensitive extension, empty dist → `{allNoindex: false, pageCount: 0}`, missing dir → same without halt (ENOENT/ENOTDIR only). Robots meta: case-insensitive `name === robots`, content split on `/[,\s]+/`, case-insensitive `noindex` token. Read errors halt `INVALID_CONFIG` in caller phase with path. Matches D1–D4.
- C2: prep runs detector before artifact authority; all-noindex skips only `assertSitemapFinalizerPair`, `assertAstroBuildScript` still runs; stamped authority omits `finalizer_contract_version`; evidence carries `sitemap_skip {reason, page_count}` and validates (prep variant `3.0.0`, project config `4.0.0`, schemas bumped, `finalizer_contract_version` optional). Bring-up ternary preserves verbatim `verifyDeployedSitemap` call and dry_run precedence with no dist read. Confirmed at deploy-core.ts:1165–1167, 349, 1189–1197, 1585–1589.
- C3: indexable/empty/mixed dists keep `SITEMAP_FINALIZER_STALE` prep halt and live `SITEMAP_MISSING` bring-up path; covered by tests.
- C4: 8 new tests map to D9 list (all-noindex incl. nested/UPPER.HTML/ROBOTS/multiple metas, indexable cases, read-error halt, prep skip + non-astro script still enforced, prep negatives indexable+empty, bring-up skip w/ zero sitemap fetches, bring-up indexable `SITEMAP_MISSING`, dry-run precedence). Bring-up goes through `installLiveBringUpStubs` non-dry-run. No `as unknown` casts against contract types, no mocks of the unit under test.
- C5: `bun run test:cf-workers-deploy` rerun by reviewer in this worktree: 162 pass / 0 fail / 827 expects, exit 0.
- C6: `bun run hooks:parity` 17/0 exit 0; `bun run contracts:verify` `contracts: ok` exit 0 (warns pre-existing in test-audit-backlink-portfolio, unrelated). `bun run hooks:typecheck` clean.

## Surface checks

- No `AREA.md` in diff. No other repo code reads `finalizer_contract_version` or `sitemap_verification.reason` (grep whole tree). No stale `3.0.0` deploy-config seeds outside the skill; remaining `3.0.0`/`2.0.0` literals are other schema variants.
- Docs: SKILL.md invariants, emit-deploy-config.md step 1 (incl. L1 build-before-prep), quickref bring-up/seed-version/artifact-authority claims all match the new behavior. No documented behavior left wrong.
- B repair (6f690a2da): robots `name` match made case-insensitive; correct direction (a `ROBOTS`/`NoIndex` page is intended hidden — counting it indexable would wrongly disable the skip; the inverse would wrongly enable it).

## Findings

- N1 (nit, non-blocking): read-error and dry-run tests deny reads via `chmod 0o000`; under uid 0 the deny is a no-op and the read-error test passes for the wrong reason. Env runs uid 1000; recorded as a lesson (learnings/history/2026-09-28-chmod-000-test-passes-as-root.md).
- N2 (nit, non-blocking): quickref.md:105 says authority is "required and fixed to mode plus the current finalizer contract version" before the omission exception; accurate overall, slightly load-bearing phrasing.

## Verdict: ready

No wrong behavior, broken contract, or concrete defect found. All done-criteria evidenced by green reruns in this worktree.

## Merge evidence (slot A)

- Rebase target: `origin/main` `bc79ad7599be5013b17390199509088f3b72fb16`; prior reviewed head `6f690a2daf31746cc5c478a5cc95cff45c7f9d67`; resolved head `3dad2f91713ee8170090f4eb0fa66a5b139eed18`. No conflicts (clean rebase, no range-diff required).
- AKROGON_BASE refreshed post-rebase: `bc79ad7599be5013b17390199509088f3b72fb16`.
- `bun run hooks:parity`: 17 pass / 0 fail, exit 0.
- `bun run contracts:verify`: `contracts: ok`, exit 0 (pre-existing warns in test-audit-backlink-portfolio, unrelated).
- `bun run hooks:selftest`: 1885 pass / 0 fail, exit 0.
- `test_changed` (AKROGON_BASE set): parity + contracts green, exit 0.
- `bun run test:cf-workers-deploy`: 162 pass / 0 fail, exit 0.
