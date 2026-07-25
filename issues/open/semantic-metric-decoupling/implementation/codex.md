# Position

The planning decision is executable, but the current implementation brief is still a scaffold and cannot yet serve as the implementation contract. The safest implementation is one coordinated contract migration in dependency order: establish the new typed payload and pure overlap primitives, switch both producer and consumer, add explicit old-payload rejection, remove the embedding branch, then migrate schemas, wrappers, contracts, docs, examples, and fixtures before running the full verification gates.

The core change should remain concentrated in `audit-core.ts`. That file already owns the payload type and builder, network payload loading, pairwise rollup, threshold registry, preflight, readiness provenance, check ids, and CLI dispatch; splitting the metric into a new module would add an abstraction boundary without removing one from the existing owner. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `Payload`, `buildPayload`, `runNetworkComparison`, `pairwiseResults`, `requiredThresholdFields`, `resolvePreflight`, `perSiteCheckIds`, `runCli`)

The implementation should introduce three small pure helpers in that owner:

1. `contentShingles(text: string): string[]` for normalized five-word fingerprints.
2. A site-level transformation that removes only hashes present on every page when the site has at least two pages.
3. `maxContentContainment(leftPages, rightPages): number` for the maximum non-empty cross-page containment score.

This preserves the existing functional shape and reuses the established `sha256` primitive. The emitted arrays must be explicitly sorted because `stableJson` sorts object keys but deliberately preserves array order. (`.claude/skills/test-audit-satellite-network/scripts/audit-io.ts`: `sha256`, `stableJson`, `sortValue`)

The payload migration must be strict at the read boundary. `runNetworkComparison` currently casts JSON directly to `Payload`, while `verifyPayloadFreshness` immediately relies on typed fields and rebuilds the payload; therefore the version assertion belongs immediately after each `readJson` and before freshness verification or pairwise work. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `runNetworkComparison`, `verifyPayloadFreshness`)

The gate behavior must not be softened during the migration. Pair status already fails only when `value > threshold`, and the approval gate rejects every readiness value other than `pass`; the new overlap metric therefore fits the existing monotone comparison and retains terminal blocking authority without touching the resolver. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `pair`; `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`: `approveSatelliteGate`)

# Recommended Direction

Rewrite `implementation/plan.md` into the following ordered execution contract during synthesis:

1. **Lock the new internal contract.** Change `AuditConfig`, `Payload`, `NetworkPairwiseResult`, readiness/report provenance types, and schema-version constants together. Use `content_shingles: Array<{ page_slug: string; shingle_hashes: string[] }>` and `cross_site_content_overlap` as the only new vocabulary. The live type surface currently carries the old threshold, provider fields, payload vectors, metric union, and readiness provenance in one file, so this is one coherent type migration rather than parallel compatibility types. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `AuditConfig`, `Readiness`, `Payload`, `NetworkPairwiseResult`, `PreflightContext`)
2. **Implement and fixture the pure metric behavior.** Add shingling, invariant-chrome suppression, and maximum containment before deleting the old helpers. Cover exact duplicates, distinct same-topic prose, shared chrome, two-page sites, sub-five-token text, sorted/deduplicated sixteen-hex output, and threshold equality. The old fixture only proves that identical text blocks under the content-insensitive cosine path, so it must be replaced rather than retained. (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: network semantic similarity case)
3. **Switch producer and consumer atomically.** Make `buildPayload` emit the new page fingerprints and make `pairwiseResults` consume them under the renamed threshold. Once both compile and fixtures exercise them, delete `textVector`, `centroid`, `cosine`, and the already-dead site-wide locals. Their live call graph is confined to payload construction and the first pairwise metric. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `buildPayload`, `textVector`, `pairwiseResults`, `centroid`, `cosine`)
4. **Enforce the migration boundary.** Bump the three affected artifact contracts to `2.0.0`, update all matching TypeScript/write-site literals, and add `PAYLOAD_SCHEMA_VERSION_MISMATCH` before freshness checking with path, expected, and received versions. The current three schemas still pin `1.0.0`, and the per-site schema still requires `paragraph_embeddings`. (`.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json`: `_schema_version`, `paragraph_embeddings`; `.claude/skills/test-audit-satellite-network/data/network-comparison.schema.json`: `_schema_version`, metric enum; `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json`: `_schema_version`, embedding properties)
5. **Delete embedding behavior and provenance in one pass.** Remove provider/model config handling, preflight fixture validation, readiness and payload provenance, bootstrap/provider scripts, fixture data, halt codes, and halt fixtures. Do not retain deprecated aliases or compatibility reads: the approved migration explicitly requires rejection and re-audit. The live provider branch is isolated in preflight/bootstrap machinery and does not feed `pairwiseResults`. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `resolvePreflight`, `embeddingFixtureHash`, `embeddingProvider`, `modelByProvider`, `bootstrapEmbeddingFixture`, `liveEmbeddingHashForProvider`, `pairwiseResults`)
6. **Rename every dispatch and documentation surface.** Rename both wrappers and both subroutine contracts, then update `runCli`, `perSiteCheckIds`, `SKILL.md`, quickref, config schema, and both config examples. The wrappers contain no behavior beyond dispatch, so filesystem rename plus dispatch/contract updates is sufficient. (`.claude/skills/test-audit-satellite-network/scripts/check-cross-site-semantic-deferred.ts`; `.claude/skills/test-audit-satellite-network/scripts/network-paragraph-embedding-pairwise.ts`; `.claude/skills/test-audit-satellite-network/SKILL.md`: `## Subroutines`; `.claude/skills/test-audit-satellite-network/kit/quickref.md`: `## Threshold Reference`, `## Embedding Bootstrap`)
7. **Finish with deletion-oriented verification.** Run the fixture suite and `bun run hooks:typecheck`, then perform a scoped repository grep for `cross_site_semantic` and `embedding`, excluding this issue's artifacts. Update the reference index for each renamed or materially changed live surface; its satellite-audit section currently describes the skill and `audit-io.ts` but omits the central comparison core and the wrappers being renamed. (`.claude/docs/reference-index.md`: `test-audit-satellite-network` rows)

The implementation brief should name the exact audit fixture-runner command after confirming it from project configuration during synthesis. It should not invent a command from memory.

# Risks

1. **Highest — accidental empty corpora.** Chrome suppression implemented as a percentage or applied to single-page sites can erase all signal. Keep the approved all-pages-and-at-least-two-pages predicate as a pure transformation and prove it with both two-page and single-page fixtures.
2. **High — version check placed too late.** If old payloads reach freshness or metric code, the migration still leaks raw field errors. Assert the version during payload-path mapping, before constructing the typed `Payload[]`. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `runNetworkComparison`)
3. **High — partial rename outside TypeScript.** JSON Schema enums, markdown subroutine ids, wrapper filenames, quickref text, and example config keys are not protected by TypeScript. The current old vocabulary exists across all of those surfaces. (`.claude/skills/test-audit-satellite-network/data/network-comparison.schema.json`; `.claude/skills/test-audit-satellite-network/subroutines/validation/network-paragraph-embedding-pairwise.md`; `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`; `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json`)
4. **Medium — nondeterministic payload arrays.** Sets and page discovery must be projected to sorted arrays before artifact emission; `stableJson` will not repair array ordering. (`.claude/skills/test-audit-satellite-network/scripts/audit-io.ts`: `sortValue`)
5. **Medium — fixture false confidence.** Testing only duplicated content can still pass with a constant high score. The distinct same-topic pass case and direct score ordering assertion are mandatory companions.
6. **Medium — over-broad cleanup.** A blanket search for `semantic` would capture unrelated framework vocabulary. Limit the deletion gate to `cross_site_semantic` and `embedding`, as planning decided.
7. **Low — unnecessary architecture.** Moving the metric into a new library would increase the rename and registration surface for three local pure helpers. Keep it in `audit-core.ts` unless implementation reveals an existing shared primitive with the exact contract.

# Simpler Alternative

The smallest acceptable implementation is the ordered in-place migration above. Do not add a compatibility adapter, dual-read payload union, feature flag, alternate advisory metric, or second comparison module. Those paths contradict the approved atomic schema break and would preserve the vocabulary and failure modes this issue exists to remove.

If schedule pressure forces scope reduction, reduce only fixture duplication or prose repetition after preserving every behavioral case and contract surface. Do not reduce the version boundary, two-direction content fixtures, chrome/two-page cases, deletion grep, or blocking-authority assertion.

# Checklist

- [ ] Rewrite `implementation/plan.md` from its pending scaffold into a complete execution brief inheriting every settled planning decision.
- [ ] Keep metric helpers pure and local to `audit-core.ts`; reuse `sha256` from `audit-io.ts`.
- [ ] Update types first without introducing legacy/new union compatibility.
- [ ] Add direct fixture coverage for five-word hashing, deduplication, sorting, and sixteen-hex width.
- [ ] Add direct fixture coverage for all-page chrome suppression with one-page and two-page preservation cases.
- [ ] Add direct fixture coverage for maximum symmetric containment, empty-pair skipping, all-empty `0`, and threshold equality.
- [ ] Switch `buildPayload` and `pairwiseResults` together; then delete `textVector`, `centroid`, `cosine`, and dead locals.
- [ ] Assert payload schema version before freshness verification and prove the structured halt details.
- [ ] Bump all three affected artifact schemas and every matching runtime/fixture literal to `2.0.0`.
- [ ] Delete provider/model/fixture code, files, config properties, provenance fields, halt codes, and halt fixtures with no compatibility path.
- [ ] Rename wrappers, contracts, dispatch ids, metric enum, payload property, threshold property, `SKILL.md`, quickref, schemas, examples, and index rows.
- [ ] Preserve the three structural metrics, `jaccard`, freshness behavior, minimum-site behavior, approval resolver, no-bypass posture, and PBN alias.
- [ ] Replace the defective semantic fixture with paired duplicate/distinct assertions and all approved edge cases.
- [ ] Run the audit fixture runner and `bun run hooks:typecheck`.
- [ ] Run scoped stale-vocabulary and deleted-file checks; inspect `git --no-pager diff` and run `git diff --check`.

## Rebuttal Addendum

Claude identifies two implementation details my independent position missed, and both should be promoted into the synthesized execution brief.

First, the fixture harness needs an additive per-page body-text capability before the metric fixtures are rewritten. `SiteOptions` currently exposes one `bodyText`, `siteFixtureHtml` consumes that one value, and `writeSiteDist` writes the resulting identical HTML to every generated page. Under the approved all-page suppression rule, every shingle in such a multi-page fixture is invariant and therefore removed; a verdict-only two-page fixture could pass with an empty corpus while proving nothing. (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: `SiteOptions`, `siteFixturePages`, `siteFixtureHtml`, `writeSiteDist`) I accept Claude's S0: extend the existing fixture builder to support per-page body text while retaining `bodyText` as the default, run the suite green, and make the suppression fixture inspect emitted non-empty `shingle_hashes` rather than only the network verdict.

Second, the schema-version edits must include `validateNetworkReadiness`'s hardcoded comparison in the same edit as the five write sites and two literal interface types. The validator parses `_schema_version` as an optional plain string, so TypeScript cannot identify a stale `'1.0.0'` comparison; moving write sites first would produce a misleading `POST_AUDIT_VALIDATION_FAILED` across network fixtures. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `Readiness`, `Payload`, `runPerSite`, `failedReadiness`, `buildPayload`, `runNetworkComparison`, `validateNetworkReadiness`) I accept Claude's S4 grouping and its recommendation to record expected intermediate fixture failures rather than treating an intentionally red atomic migration as unexplained noise.

Claude also correctly catches a preservation hazard in fixture cleanup. The readiness peer-version case checks Lighthouse and ExifTool versions in addition to `embedding_fixture_hash`; implementation must remove only the embedding assertion and preserve the unrelated tool-version coverage. (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: readiness peer-version case) This belongs in the regression checklist explicitly.

I also accept the concrete placement details: compute all per-page shingles once into a local above `buildPayload`'s return so suppression has site-wide scope without adding another HTML read pass, and perform the version assertion inside the existing payload read map so `payloadPath` is naturally available and freshness cannot precede the assertion. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `buildPayload`, `runNetworkComparison`)

Two parts of Claude's recommendation should not be carried forward unchanged.

**Do not add a `PAYLOAD_SCHEMA_VERSION_MISMATCH` marker directory.** Claude's own grounding establishes that the three existing `test/fixtures/EMBEDDING_*/setup.ts` files are inert markers and that `run-fixtures.ts` reads only `cross-leaf-enum-inventory.json` from that tree. The live halt contract is the `AuditHalt` throw, the executable regression case, the subroutine contract, and the quickref halt table; no code registry or fixture discovery consumes a marker directory. (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: `validateCrossLeafEnumInventory`; `.claude/skills/test-audit-satellite-network/test/fixtures/EMBEDDING_PROVIDER_DRIFT/setup.ts`; `.claude/skills/test-audit-satellite-network/kit/quickref.md`: halt-code fixture table) Creating a new inert marker while deleting the old inert markers adds a file with no verification value. Synthesis should resolve “register wherever other halt codes are registered” to the actual throw site, executable fixture, relevant contract/docs, and quickref row only.

**Do not require the distinct-content score to be strictly above zero.** The accepted metric compares exact five-word shingles, so genuinely distinct same-topic prose may correctly share no complete five-token sequence. Requiring `0 < score < threshold` would make a fixture's wording an accidental contract and could encourage artificial copied phrasing merely to exercise arithmetic. The required anti-constant proof is stronger and simpler: assert `nearDuplicateScore > distinctScore`, assert the near-duplicate case blocks, and assert the distinct case passes. Add a separate partial-overlap unit case only if the existing runner can expose the helper without broadening production exports; otherwise the cross-site behavior pair is sufficient.

With those corrections, the two positions converge on the same implementation shape: additive harness capability first; local pure helpers and producer/consumer switch in `audit-core.ts`; provider deletion; bounded rename; one synchronized version wave; fixture replacement that preserves unrelated coverage; then docs, index, scoped grep, `bun run hooks:typecheck`, and the confirmed `bun run test:audit-satellite-network` command. (`package.json`: `test:audit-satellite-network`)

## Addendum Log

- Independent implementation position grounded in the synthesized planning decision and current audit code, schemas, wrappers, fixtures, configuration, operator docs, and reference index.
- Implementation rebuttal round 1: accepted the per-page fixture-harness prerequisite, synchronized version-literal wave, preservation of peer-tool coverage, and concrete loop placement; rejected an inert new halt marker directory and a nonzero distinct-score requirement.
