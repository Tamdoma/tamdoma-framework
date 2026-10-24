# Implementation report: network-build-audit-repairs

Serial-solo run (plan D9: every wave held one unit). Base `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`, head `85944dbb4c6a3c4b6dfaf39155cebfd8395f6e3c`. Refresh: `origin/main` unchanged at `c71f316ec` at implement start and end; no rebase needed.

## Changed files

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `cross_site_content_overlap_threshold` `default` → `0.3` (marker still accepted by `oneOf`).
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config{,.local-qa}.example.json` — carry `0.3`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `satelliteConfigSchemaDefault(field)` export reading the schema's `default` + `$id`.
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` — `siteOverrideFor` + `effectiveSiteGeography`, the one effective-site rule.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `effectiveSite` consumes `effectiveSiteGeography`.
- `.claude/skills/_shared/scripts/site-draws.ts` — `effectivePreviewSite` consumes `effectiveSiteGeography`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `resolveOverlapThreshold` (marker → schema default; missing/non-numeric halt); preflight drops the overlap marker check and the `LIGHTHOUSE_SAMPLE_TOO_SMALL` refusal; `sampledPageFiles` treats the count as a minimum; `pageKindEntries`/`SitemapDocument` carry `noindex`; `checkLighthouse` exempts `seo` for flagged pages that render the meta, halts `LIGHTHOUSE_NOINDEX_META_MISSING` when they don't; `identityBindingFor` uses `effectiveSiteGeography`; pairwise rows record `threshold_source`/`threshold_source_version`; comparison `_schema_version` `2.1.0`.
- `.claude/skills/test-audit-satellite-network/data/network-comparison.schema.json` — `2.1.0`; provenance fields, required on `cross_site_content_overlap` rows.
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` + `subroutines/validation/{preflight,check-lighthouse,network-content-overlap-pairwise}.md` — policy, halt-table and output wording.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` + `test/fixtures/lighthouse-12.8.2-noindex.json` — planned tests (red committed at `919a3cf01`, green at head).

## Proof results (all via `akrogon run-check`, worktree, head `85944dbb4`)

| criterion | command | log |
|---|---|---|
| 1 shipped defaults | `--only 'shipped overlap policy'` | `check green-shipped-overlap-policy: 0` check-green-shipped-overlap-policy-1792445400100-603449.log |
| 1 marker resolves / provenance | `--only 'overlap marker passes per-site'` | `check green-marker-resolves: 0` check-green-marker-resolves-1792445402160-607851.log |
| 1 missing/non-numeric halts | `--only 'missing or non-numeric'` | `check green-overlap-invalid-halts: 0` check-green-overlap-invalid-halts-1792445404085-610026.log |
| 1 explicit threshold used | `--only 'content overlap is text-sensitive'` | `check green-explicit-threshold: 0` check-green-explicit-threshold-1792445513796-635658.log |
| 1 marker keeps halting elsewhere | `--only 'THRESHOLDS_NOT_CALIBRATED'` | `check green-thresholds-marker: 0` check-green-thresholds-marker-1792445514079-636079.log |
| 2 sample minimum | `--only 'lighthouse sample is a minimum'` | `check green-sample-minimum-4: 0` check-green-sample-minimum-4-1792445510118-634367.log |
| 3 noindex seo exemption | `--only 'sitemap noindex flag exempts'` | `check green-noindex-seo-2: 0` check-green-noindex-seo-2-1792445570432-652659.log |
| 4 identity geography | `--only 'identity binding re-derives'` | `check green-identity-geography-2: 0` check-green-identity-geography-2-1792445569866-652352.log |
| 5 red-first | base runs | recorded in `plan.md` Red-run record (all seven red at base) |

Regression sweeps: `check audit-fixtures-full: 0` (all fixture cases), `check audit-bun-test: 0` (30 tests), `check plan-suite: 0` (174 tests), `check satellite-network-suite: 0` (78 tests), `check fixture-network: 0` (contract, boundary, negative and rendered-pairs suites).

`akrogon verify` on head `85944dbb4`: `verify leaf …: green` (check-cheap-1792445756554-699297.log). merge_checks left to merge per plan.

## Implementation notes / corrections

- The planned criterion-2 test's extras ordering could not be computed statically (the sampler sorts sha256 of absolute file paths inside a per-run temp root). The case now records the expected list per leg and asserts the direct `sampledPageFiles` call (resolved site root, same as the audit sees) matches required-first-then-extras to the configured count. Same result, same runner, deliberate break still fails: removing the fill slice leaves a `LIGHTHOUSE_SAMPLE_DRIFT` red.
- Pairwise provenance lands on `cross_site_content_overlap`, `dom_structural_similarity` and `url_slug_jaccard` rows (`config`/`schema_default`); `design_system_uniqueness` carries none (hardcoded 0, not config-sourced). Schema requires `threshold_source` on overlap rows only.

## Repair pass: check.fix (review-B F1)

Prior reviewed head `85944dbb4c6a3c4b6dfaf39155cebfd8395f6e3c`; repaired head `57bdaeaa18ba36920d3a93c23a9ea603a7936940`. Base unchanged (`c71f316ec`, refresh fetched clean).

**F1** — `threshold_source_version` carried the schema `$id`, an unversioned identity; design 1a requires the default policy's version. Repaired: `satelliteConfigSchemaDefault` returns `schemaVersion` (the schema's `_schema_version` const, `0.6.0`); `resolveOverlapThreshold` propagates it; the marker case's expectation corrected to the `_schema_version` const; `network-content-overlap-pairwise.md` names the version field; plan.md records the dated note.

- Test correction first (own commit `d2ffd219c`, Test-Change trailer citing design 1a + F1), shown red on head: `check f1-red-version: 1` check-f1-red-version-1792446040091-726870.log.
- Product fix commit `57bdaeaa1` (ledger + audit-core + doc wording), green: `check f1-green-version: 0` check-f1-green-version-1792446055979-729842.log.
- Changed-input reruns: `check f1-fixtures-full: 0` (all audit fixture cases), `check f1-ledger-suite: 0` (78 tests).
- `akrogon verify` on `57bdaeaa1`: green (check-cheap-1792446197495-752698.log).

## Known limitations

- The noindex seo floor is proven by replaying the recorded Lighthouse 12.8.2 output (`test/fixtures/lighthouse-12.8.2-noindex.json`, source `issues/chart/satellite-audit-blockers/proofs/`); no fresh Lighthouse run exists on this machine. Recorded-output rerun trigger: the `runLighthouse` command form, the recorded-output schema, or the sitemap-flag/meta contract changing.
- `build-pools.ts` and `prepare-briefs.ts` keep their own geography copies (outside the leaf's owned surface; design scoped the shared rule to planner/draws/audit).
- No unverified criteria; all five done-criteria green on head.
