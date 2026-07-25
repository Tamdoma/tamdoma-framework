# Planning Brief

Seed: `issues/open/semantic-metric-decoupling.md`

## User Intent Snapshot

**Requested change** — Replace the satellite-network audit's fake semantic check with an honest, content-sensitive word-shingle overlap metric that keeps full gate-blocking authority, and delete the embedding provider surface that advertises a capability the audit never used.

**Outcome sought** — A satellite network whose real anti-footprint signals are clean (`dom_structural_similarity`, `url_slug_jaccard`, `design_system_uniqueness` all passing) and whose prose is genuinely distinct reaches `overall_status: pass` at `network-human-gate` without artifact hand-editing or threshold inflation — while a network carrying copy-pasted prose is still hard-blocked.

**Why this matters now** — The gate resolver at `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (`approveSatelliteGate`, L5-8) throws `SATELLITE_APPROVAL_BLOCKED` unless `readiness.overall_status === 'pass'`. There is no acknowledged-override path, so a false `blocked` is terminal for a blueprint's only human checkpoint. Every topically-coherent network hits this identically, and the audit simultaneously provides false assurance against the duplication it is supposed to catch.

**Constraints and exclusions** — No threshold inflation, no artifact forging, no change to the three sound structural metrics, no change to the gate resolver, no per-network local edit as the fix (framework-owned surface; a local edit is overwritten by `admin-factory-update`).

**Decision trigger** — Planning is complete when both consultants have converged on the execution shape for the operator-locked direction below. The direction itself is settled and is not re-opened by planning. Both independent positions and both rebuttals are on disk; every fork is resolved and this brief is the merged decision.

## Scope

Named live surfaces this issue touches.

Metric computation and rollup:

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  - `buildPayload` (~L511-538) — currently assigns `paragraph_embeddings[].vector = textVector(stripHtml(html))`; becomes the shingle-fingerprint emit. Its site-wide `text` / `vector` locals (L513-514) are already dead and go with it.
  - `textVector` (L661-669) — the lexical 4-tuple `[words.length, unique.size, averageWordLength, sentences.length]`; deleted (its token rule is carried forward into shingling).
  - `pairwiseResults` (L1294-1305) — the `paragraph_embedding_cosine` entry becomes the renamed content-overlap entry.
  - `centroid` (L1311-1314) and `cosine` (L1316-1321) — sole caller is `pairwiseResults`; deleted.
  - `pair` (L1307-1309) — `status: value > threshold ? 'fail' : 'pass'`; unchanged, and the new metric stays monotone in that direction (higher overlap = worse). Note equality passes.
  - `runNetworkComparison` (L540-574) — rollup keeps full blocking authority for the renamed metric; gains the ingest version assert.
  - `verifyPayloadFreshness` (L1191-1198) — compares only `source_artifact_hashes`; unchanged, but the version assert must run before it.
  - `requiredThresholdFields` (L269-274) and `resolvePreflight` (L306-309) — the threshold key is a literal in that array and the sentinel check is a string equality; the rename moves both.
  - `perSiteCheckIds` (L1358-1361) — carries the renamed per-site check id.
  - `preflight` embedding block (~L319-345), `embeddingFixtureHash` (L294-299), `embeddingProvider` (L493), `modelByProvider` (L1337-1343), `EmbeddingProvider` type (L50), `bootstrapEmbeddingFixture` / `liveEmbeddingHashForProvider` (L1385-1409) — deleted.
  - `validateNetworkReadiness` (~L1035) — carries a hardcoded `'1.0.0'` literal that is not covered by any schema file.
  - Type surfaces: `Payload.paragraph_embeddings` (L207), `NetworkPairwiseResult.metric` (L218), readiness/report `embedding_*` fields (L183-185, L229-231) — renamed or deleted.
  - `runCli` dispatch table (~L1363) — updated for renamed subroutine ids.
- `.claude/skills/test-audit-satellite-network/scripts/network-paragraph-embedding-pairwise.ts` — renamed wrapper.
- `.claude/skills/test-audit-satellite-network/scripts/check-cross-site-semantic-deferred.ts` — renamed wrapper.

Deleted embedding machinery:

- `.claude/skills/test-audit-satellite-network/scripts/provider-embedding-hash.ts` — deleted.
- `.claude/skills/test-audit-satellite-network/scripts/bootstrap-embedding-fixture.ts` — deleted.
- `.claude/skills/test-audit-satellite-network/data/embedding-fixture.json` — deleted.
- Halt codes `EMBEDDING_PROVIDER_DRIFT`, `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`, `EMBEDDING_MODEL_MISMATCH`, `EMBEDDING_PROVIDER_UNREACHABLE` and every registry, doc, and fixture referencing them — deleted.
- `.claude/skills/test-audit-satellite-network/test/fixtures/EMBEDDING_PROVIDER_DRIFT/`, `.../EMBEDDING_MODEL_MISMATCH/`, `.../EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED/` — deleted.

Contract, schema, config, and operator-doc surfaces:

- `.claude/skills/test-audit-satellite-network/data/network-comparison.schema.json`, `.../data/per-site-comparison-payload.schema.json`, and `.../data/audit-report.schema.json` — all three pin `_schema_version` as a `const`.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-cross-site-semantic-deferred.md` and `.../network-paragraph-embedding-pairwise.md` — renamed and rewritten.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/preflight.md` — `## Halt Conditions` lists `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`.
- `.claude/skills/test-audit-satellite-network/scripts/preflight.ts` — header comment enumerates three embedding halt codes.
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` — `## Threshold Reference` row for the renamed key, `## Embedding Bootstrap` section, and two embedding rows in the halt-code fixture table.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — subroutine table rows (L33, L46) and any embedding wording.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `cross_site_semantic_similarity_threshold` (L764-776) renamed; `embedding_model_id` / `embedding_provider` (L895-907) removed.
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json` and `.../satellite-network-config.local-qa.example.json`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the semantic case (L978-988), the calibration case (L1032-1037), the embedding preflight cases (L1038-1050), the model-mismatch case (L1254), and the hardcoded fixture `_schema_version` literals.
- `.claude/docs/reference-index.md` — rows for every added, renamed, or materially re-described file.

Read-only consumer context, not edited: `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`.

## Non-Goals

- Computing real embeddings. Paraphrase-level duplication is knowingly out of scope for this issue; copied prose is the targeted failure mode.
- Changing `dom_structural_similarity`, `url_slug_jaccard`, or `design_system_uniqueness` behavior, values, or thresholds.
- Changing the existing `jaccard` helper. It keeps serving `structuralSimilarity` and `url_slug_jaccard` untouched.
- Adding an operator override or acknowledged-failure path to `resolve-gate.ts`.
- Raising any threshold to swallow the current proxy's scores.
- Shipping a calibrated threshold number. The sentinel stays the shipped default.
- Remediating any one consumer network's already-written artifacts; that is separate remediation tracked separately.
- Retaining provider plumbing "for a future embeddings pass" — the operator chose deletion; a later embeddings feature rebuilds its own surface.
- Renaming or removing the skill's `test-audit-pbn-network` alias.
- Expanding tokenization beyond the existing ASCII vocabulary; that is a separate change with its own fixtures.
- Broader audit-engine refactors unrelated to the content-similarity path.

## Deliverables

- A word-shingle content-overlap metric in `audit-core.ts` replacing the lexical 4-tuple, retaining full blocking authority in the rollup.
- Per-page shingle fingerprints in the per-site comparison payload, with site-internal invariant-chrome suppression applied at build time.
- A `PAYLOAD_SCHEMA_VERSION_MISMATCH` halt raised at network-comparison ingest before any freshness or field-dependent work.
- Complete removal of the embedding provider/model/fixture surface: config keys, artifact provenance fields, preflight drift-gate, hash script, bootstrap script, fixture data, halt codes, halt-code fixtures, and operator-facing quickref sections.
- Renamed metric, payload field, config threshold key, per-site check id, subroutine ids, subroutine contract files, and script filenames — no surviving identifier claiming "semantic" or "embedding" for this check.
- `_schema_version` bump to `2.0.0` on the per-site comparison payload, the network comparison artifact, and the audit report/readiness artifact.
- Updated artifact schemas, subroutine contracts, `SKILL.md` rows, `kit/quickref.md`, config schema, and both example configs.
- Regression fixtures replacing the current semantic case in both directions, plus boundary, boilerplate, two-page, empty-corpus, and old-version cases, plus fixture cleanup for every deleted halt code.
- `.claude/docs/reference-index.md` rows for every added, renamed, or materially re-described file.

## Inputs Reviewed

- `issues/open/semantic-metric-decoupling.md` (seed report).
- The live surfaces enumerated under `## Scope`, read during the materialization, position, rebuttal, and synthesis grounding passes.
- `.claude/docs/reference-index.md` (partial: satellite-network audit rows).
- Operator grill answers recorded under `## Decision Framing`.
- `planning/claude.md` and `planning/codex.md` — both independent positions and both rebuttal addendums.

## Findings

- **The seed's core claim is confirmed against live code.** `audit-core.ts:529` calls `textVector(...)` to populate `paragraph_embeddings[].vector`. `textVector` (L661-669) returns four scalars derived from word and sentence counts. `pairwiseResults` (L1295) cosines the centroids of those 4-vectors. No embedding model is loaded anywhere in the comparison path.
- **The proxy is structurally near-degenerate.** All four components are non-negative and grow together with page length, so every page vector lands in a narrow cone of the positive orthant. Centroid cosines near `1.0` are the expected output for *any* page set, duplicated or not — the observed `0.996`–`0.9999` band is the metric's normal range, not a signal.
- **The metric is blind in both directions.** It cannot distinguish distinct same-topic corpora (false-fail, the reported symptom) and would not separate genuinely duplicated prose from varied prose either (false assurance) — which is why de-blocking alone was rejected.
- **Word-shingle overlap is the host-appropriate replacement.** Near-duplicate text detection is classically shingling; it is deterministic, dependency-free under Bun, requires no credentials, and sends no audited page content off-box. It measures exactly the copy-paste failure mode that deindexes a network.
- **A site-union rollup cannot see partial duplication.** Two twenty-page sites at roughly five hundred words per page carry about ten thousand unique five-word shingles each. Two pages copied verbatim yield a shared set of about one thousand shingles, so union Jaccard is roughly `1000 / 19000 ≈ 0.053` — inside the band two clean same-topic sites reach from shared trade phrasing. No threshold separates those. Union Jaccard measures *what fraction of the corpus was copied*; the gate's question is *whether any page is a duplicate*. Maximum symmetric containment over cross-site page pairs returns roughly `1.0` for that pair and leaves clean pairs low.
- **Dilution is one behavior, not two.** The argument that site-union safely dilutes shared navigation chrome is the same mechanism that hides copied pages. Chrome suppression is therefore not an independent question; it is required precisely because the chosen rollup is per-page.
- **A half-of-own-pages chrome rule is unsafe.** `runNetworkComparison` enforces `network_comparison_min_sites`, never a minimum number of pages per site. On a two-page site every shingle on either page meets a `>= 50%` ratio and the whole corpus is erased. Suppressing only shingles present on *every* page of a site with at least two pages removes invariant chrome without touching prose repeated across a subset of pages.
- **The provider config reaches only the preflight drift-hash.** `preflight` (L319-345) resolves provider/model, reads `data/embedding-fixture.json`, and compares `fixtureEntry.embedding_sha256` to `liveEmbeddingHashForProvider(provider, modelId, fixture.fixture_string)`. `provider-embedding-hash.ts` embeds a single fixed fixture string; the local branch calls no model at all (`sha256("provider|model|fixtureString")`, L38). The provider value never enters `pairwiseResults`. Nothing survives deletion as a live dependency of the comparison.
- **The version bump alone rejects nothing.** `runNetworkComparison` reads payloads with a bare `readJson<Payload>` and passes them to `verifyPayloadFreshness` and `buildPairwiseResults` with no shape or version check. `validatePostAudit`'s network-comparison branch validates only the outputs, never the incoming payloads. `verifyPayloadFreshness` compares only `source_artifact_hashes`, so an unchanged site tree with an old-shaped payload passes it and then reaches `pairwiseResults`, where the renamed field is `undefined` and `.map` throws a raw `TypeError` instead of an `AuditHalt`. The ingest assert is build work, not a confirmation item.
- **`stableJson` does not sort arrays.** It sorts object keys and maps arrays without reordering (`audit-io.ts` `stableJson` / `sortValue`), and the payload feeds `audit_run_id` via `sha256(stableJson({ payloads, config }))`. Emitted hash arrays must be sorted at build time or run-id determinism breaks.
- **Payload size is decided now or never cheaply.** Hash width is a shipped artifact contract inside a migration locked as one atomic change, so narrowing it later costs a second `_schema_version` bump and a second forced re-audit. At two-space pretty-print a nested array element costs about seventy-six bytes at sixty-four hex characters versus about twenty-eight at sixteen — roughly 760 KB versus 280 KB for a twenty-page site, multiplied across the network, serialized again for `audit_run_id`, and rebuilt in full by `verifyPayloadFreshness`. Sixty-four bits against roughly `10^4` shingles per site is negligible collision risk.
- **The gate is terminal.** `resolve-gate.ts:5-8` throws `SATELLITE_APPROVAL_BLOCKED` unless `readiness.overall_status === 'pass'`. No override branch exists, which is why the fix must land in what the audit reports, and why a guessed threshold default is not acceptable.
- **The threshold is explicitly uncalibrated by design.** The config schema defaults the threshold to the sentinel `"RECOMMENDED_DEFAULT_PENDING_CALIBRATION"`, and `resolvePreflight` halts `THRESHOLDS_NOT_CALIBRATED` on string equality against that sentinel for every entry in `requiredThresholdFields` (fixture at `run-fixtures.ts:1032-1037`). The renamed key inherits this sentinel and halt behavior unchanged.
- **Existing regression coverage locks in the defect.** `run-fixtures.ts:978-988` asserts a `blocked` verdict on two sites built from *identical* body text with the threshold forced to `0.1`. Because the proxy fails everything above a low threshold, this fixture passes for the wrong reason, would keep passing after a correct fix, and would also pass against a hardcoded `return 1.0`. It must be replaced by a two-direction content-sensitivity pair, not extended.
- **The comparison direction is unchanged, and equality passes.** `pair` fails on `value > threshold`, and shingle overlap rises with duplication, so no inversion is required — but an exactly-equal score passes, which needs a boundary fixture.
- **Rename blast radius is only partly typecheck-covered.** The metric string lives in a TypeScript union, a JSON Schema `enum`, the subroutine ids, the `runCli` dispatch table, `perSiteCheckIds`, `SKILL.md`, and `kit/quickref.md`. Only the union is caught by `bun run hooks:typecheck`; a missed JSON site surfaces as a runtime `POST_AUDIT_VALIDATION_FAILED`.
- **A blanket `semantic` grep is not a usable acceptance gate.** `scripts/contrast-core.ts` alone carries twenty unrelated hits from design-token paths such as `semantic.colors.<scheme>.surface`. The gate must be scoped to `cross_site_semantic` and `embedding`.

## Decision Framing

Six forks were resolved by the operator during the planning grill. They are settled inputs, not open questions.

- **What the metric computes — settled.** Word-shingle overlap over page text, renamed so it no longer advertises embeddings. Real-embedding computation was rejected: it requires either shipping model weights and an inference runtime into a framework-owned skill (this repo runs Bun with no ML stack) or an authenticated per-audit remote call that sends audited page content off-box. Accepted tradeoff: a competent sentence-by-sentence paraphrase across sites will not be detected.
- **Blocking posture — settled.** The renamed metric blocks whenever it is computed, with the same authority as the three structural metrics. Provider-conditional and advisory-only postures were rejected because both create a reachable path where a network deploys with no content check. Accepted tradeoff: a miscalibrated threshold can hard-block a network, so threshold calibration carries real weight.
- **Embedding provider surface — settled.** Deleted in full: both config keys, the `embedding_*` provenance fields on payload and readiness artifacts, the preflight drift-gate, `provider-embedding-hash.ts`, `bootstrap-embedding-fixture.ts`, `data/embedding-fixture.json`, the four embedding halt codes, and their fixtures. Accepted tradeoff: a breaking config change for any network config setting those keys, and full rebuild cost if embeddings are ever added later.
- **Renaming — settled.** Both the metric name and the config threshold key are renamed; no surviving identifier for this check may say "semantic" or "embedding". Accepted tradeoff: the rename compounds the breaking config change from the deletion decision, so both land in one migration.
- **Migration posture — settled.** `_schema_version` bumps so old-shaped payloads are rejected outright rather than failing on a missing field. Accepted tradeoff: every site in every existing network needs a re-audit pass before its next network comparison.
- **Sequencing — settled.** One atomic change. An interim de-block step was rejected as costing more than it saves and leaving a window with no content check at all.

The six items the brief left open for the consultants are now resolved below and are no longer open.

## Judge Synthesis

Both consultants converged from opposite starting points onto the same execution shape, and the two rebuttals independently reached the same corrections. What follows records where the resolution came from, so nothing reads as authorship deference.

**Rollup — per-page maximum symmetric containment.** Claude proposed it; Codex initially preferred site-union Jaccard on symmetry and host-reuse grounds, then withdrew that recommendation in rebuttal after the partial-copy arithmetic. Union Jaccard's defense — that containment can flag a small site as fully copied from a large one — describes a satellite that lifted its entire corpus verbatim, which is the clearest footprint the audit exists to catch, not a false positive. Deindexing is adjudicated per URL and the donor's corpus size is not mitigating. The route-alignment objection also does not apply: the maximum is taken over *every* cross-site page pair, never slug-matched, so it assumes no route correspondence and reads `page_slug` only as a diagnostic label. **Decision: per-page sets, `max` over cross-site page pairs of `|A ∩ B| / min(|A|, |B|)`, empty-set page pairs skipped, `0` when no comparable pair exists.**

**Chrome suppression — all-page recurrence, not a ratio.** Claude's independent position proposed dropping shingles present on at least half of a site's own pages; Codex's independent position forbade chrome heuristics entirely on dilution grounds. Both rebuttals landed in the same place: the dilution argument collapses because the mechanism that hides chrome is the mechanism that hides copied pages, and the `>= 50%` ratio erases the entire corpus of a two-page site since nothing upstream enforces a minimum page count. **Decision: suppress only shingles present on *every* page of a site that has at least two pages, applied at payload build time where all of one site's pages are already in scope. A two-page fixture must prove suppression does not empty the corpus.**

**Hash width — truncate to sixteen hex characters.** Codex's independent position kept full hashes and deferred truncation to measured evidence, which is the right default ordering in general. It does not apply inside a migration locked as one atomic change: hash width is a shipped artifact contract, so narrowing later costs a second version bump and a second forced re-audit. The byte arithmetic is available without measurement and the collision margin at sixty-four bits against `10^4` shingles is wide. Codex accepted this in rebuttal. **Decision: `sha256(shingle).slice(0, 16)`, deduplicated and lexically sorted.**

**Ingest version assert — build work, agreed by both.** Neither position disputed it once the `readJson<Payload>` gap was on the table. **Decision: `PAYLOAD_SCHEMA_VERSION_MISMATCH` raised in `runNetworkComparison` immediately after each payload read and before `verifyPayloadFreshness`, carrying the payload path, expected version, and received version.**

**Threshold default — sentinel, agreed by both.** Independent positions matched: shipping a guessed number into a veto with no override branch is how the current defect reached production. **Decision: keep `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` and the `THRESHOLDS_NOT_CALIBRATED` halt on the renamed key. Fixtures use explicit thresholds to prove ordering, never to imply a calibrated population value.**

**Naming — one collision resolved by the judge.** Both agreed on metric `cross_site_content_overlap`, config key `cross_site_content_overlap_threshold`, payload field `content_shingles`, and subroutine `network-content-overlap-pairwise`. They differed only on the per-site check: Claude proposed `check-cross-site-content-deferred`, Codex `check-cross-site-content-overlap-deferred`. **Decision: `check-cross-site-content-overlap-deferred`** — it keeps the existing `check-cross-site-<thing>-deferred` shape while matching the metric and config-key stem exactly, so all five identifiers share one stem.

**Deletion scope — extended by four surfaces.** Claude's rebuttal found `kit/quickref.md`, the `scripts/preflight.ts` header comment, `subroutines/validation/preflight.md`'s `## Halt Conditions`, and the three `test/fixtures/EMBEDDING_*/` directories, none of which appeared in either checklist or the original scope. The quickref is the most consequential: operator-facing calibration guidance listing `0.82` for a metric that never computed embeddings. **Decision: all four are in scope, and the acceptance grep is scoped to `cross_site_semantic` and `embedding` rather than a blanket `semantic`.**

**Dead-code confirmation.** `buildPayload`'s site-wide `text` / `vector` locals are already dead today; `textVector` loses both call sites and `centroid` / `cosine` lose their single caller each. The brief's "confirm no surviving callers" item resolves to yes for all three.

## Decision

Replace `paragraph_embedding_cosine` with `cross_site_content_overlap`: per-page sets of sorted, deduplicated, sixteen-hex-character SHA-256 fingerprints over normalized five-word shingles, with site-invariant chrome suppressed at build time, rolled up as the maximum symmetric containment across every cross-site page pair, retaining full blocking authority against a threshold that ships as the calibration sentinel. Delete the entire embedding provider surface including its operator-facing documentation and halt-code fixtures. Bump all three artifact schemas to `2.0.0` and add a `PAYLOAD_SCHEMA_VERSION_MISMATCH` assert at network-comparison ingest so old payloads halt instead of crashing. One atomic change.

If calibration against a real network shows maximum containment is too noisy, the retreat is a rollup-only change to union Jaccard over the same payload contents — the payload contract does not move. That fallback is recorded, not planned.

## Dependencies

- No external dependencies are added or removed. The change is dependency-negative: it deletes the only outbound HTTP calls in the audit skill.
- `bun run hooks:typecheck` and the audit skill's fixture runner are the two verification gates.
- Consumer networks with already-written `1.0.0` payloads must re-run their per-site audits before their next network comparison. This is inherent to the operator-locked migration posture, not an incidental cost.

## Detailed Checklist

### W1 — Content-overlap metric

- [ ] Add `contentShingles(text: string): string[]` to `audit-core.ts` beside the existing text helpers: `stripHtml` output → lowercase → tokenize with the existing `/[a-z0-9]+/g` rule → slide a five-token window → `sha256(shingle).slice(0, 16)` reusing `sha256` from `audit-io.ts`.
- [ ] Deduplicate and lexically sort every emitted hash array. `stableJson` maps arrays without reordering and the payload feeds `audit_run_id`.
- [ ] Apply site-internal chrome suppression inside the payload build: when a site has at least two pages, drop shingles present on **every** page of that site. Never apply it to a single-page site.
- [ ] Replace `Payload.paragraph_embeddings` with `content_shingles: Array<{ page_slug: string; shingle_hashes: string[] }>`, mirroring the `structural_digests` shape.
- [ ] Delete the dead `text` / `vector` locals in `buildPayload`.
- [ ] Add `maxContainment` beside `jaccard` and `structuralSimilarity`: `max` over every cross-site page pair of `|A ∩ B| / min(|A|, |B|)`; skip pairs where either set is empty; return `0` when no comparable pair exists; round with the existing six-decimal convention.
- [ ] Leave `jaccard` untouched for `structuralSimilarity` and `url_slug_jaccard`.
- [ ] Swap the first entry of `pairwiseResults` to `cross_site_content_overlap` reading `config.cross_site_content_overlap_threshold`; confirm no inversion is needed against `pair`'s `value > threshold`.
- [ ] Delete `textVector`, `centroid`, and `cosine` after confirming all callers are gone.
- [ ] Confirm fixed precision, stable ordering, and no wall-clock or locale dependence.

### W2 — Delete the embedding surface

- [ ] Remove the embedding block from `preflight` (L319-345), `embeddingFixtureHash` (L294-299), `embeddingProvider` (L493), `modelByProvider` (L1337-1343), `bootstrapEmbeddingFixture` / `liveEmbeddingHashForProvider` (L1385-1409), and the `EmbeddingProvider` type (L50).
- [ ] Delete `scripts/provider-embedding-hash.ts`, `scripts/bootstrap-embedding-fixture.ts`, and `data/embedding-fixture.json`.
- [ ] Remove `embedding_model_id` / `embedding_provider` / `embedding_fixture_hash` from `Payload`, `Readiness`, `PreflightContext`, the report types (L183-185, L207, L229-231), and every artifact write site.
- [ ] Remove `EMBEDDING_PROVIDER_DRIFT`, `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`, `EMBEDDING_MODEL_MISMATCH`, and `EMBEDDING_PROVIDER_UNREACHABLE` from every halt-code registry, subroutine contract, and doc.
- [ ] Delete `test/fixtures/EMBEDDING_PROVIDER_DRIFT/`, `test/fixtures/EMBEDDING_MODEL_MISMATCH/`, and `test/fixtures/EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED/`.
- [ ] Strip the embedding halt codes from the `scripts/preflight.ts` header comment and from `subroutines/validation/preflight.md` `## Halt Conditions`.
- [ ] Remove the `## Embedding Bootstrap` section and the two embedding rows from the halt-code fixture table in `kit/quickref.md`.

### W3 — Rename and re-contract

- [ ] Rename the metric in `pairwiseResults`, the `NetworkPairwiseResult.metric` union (L218), and the `metric.enum` in `network-comparison.schema.json` together.
- [ ] Rename `scripts/check-cross-site-semantic-deferred.ts` → `check-cross-site-content-overlap-deferred.ts` and `scripts/network-paragraph-embedding-pairwise.ts` → `network-content-overlap-pairwise.ts`.
- [ ] Update the `runCli` dispatch table (~L1363) and the per-site check id in `perSiteCheckIds` (L1358-1361).
- [ ] Rename and rewrite the two subroutine contract files, including their Inputs blocks (which currently list `embedding_provider` / `embedding_model_id`) and Halt Conditions blocks (which currently list three embedding codes).
- [ ] Update the `SKILL.md` subroutine table rows (L33, L46), the `## Validation Checklist` line mentioning missing embedding fixtures, and any remaining embedding wording.
- [ ] Rename `cross_site_semantic_similarity_threshold` → `cross_site_content_overlap_threshold` in `satellite-network-config.schema.json` (L764-776); remove `embedding_model_id` / `embedding_provider` (L895-907).
- [ ] Move the threshold literal in `requiredThresholdFields` (L269-274); confirm the sentinel string equality in `resolvePreflight` still guards the renamed key.
- [ ] Update the `## Threshold Reference` row in `kit/quickref.md` to the renamed key and remove the `0.82` calibration start, which was guidance for a metric that never computed embeddings.
- [ ] Update both `examples/satellite-network-config*.json`.

### W4 — Version bump and migration

- [ ] Bump `_schema_version` to `2.0.0` in `per-site-comparison-payload.schema.json`, `network-comparison.schema.json`, and `audit-report.schema.json`.
- [ ] Move the matching TypeScript string-literal types and every write site.
- [ ] Move the hardcoded `'1.0.0'` literal in `validateNetworkReadiness` (~L1035), which no schema file covers.
- [ ] Add the `PAYLOAD_SCHEMA_VERSION_MISMATCH` assert in `runNetworkComparison` immediately after each payload read and before `verifyPayloadFreshness`; include the payload path, expected version, and received version in the halt detail; register the code wherever the other halt codes are registered.
- [ ] Move the hardcoded `_schema_version` literals in `run-fixtures.ts` fixture builders.
- [ ] Confirm `verifyPayloadFreshness` / `STALE_PAYLOAD_DETECTED` behavior is unchanged and does not mask the version rejection.
- [ ] Record the re-audit requirement in rollout notes for the implementation brief.

### W5 — Regression coverage

- [ ] Delete `run-fixtures.ts:978-988`; the current case passes for the wrong reason.
- [ ] Near-duplicate content across two sites → content metric FAILS → `overall_status: blocked`.
- [ ] Distinct same-topic content with clean structural metrics → content metric PASSES → `overall_status: pass`.
- [ ] Shared navigation/footer chrome with genuinely distinct body prose, including at least one thin page → `pass`. This is the fixture that guards against re-creating the reported symptom under a new name.
- [ ] Two-page site → chrome suppression does not empty the corpus.
- [ ] Empty / sub-five-token corpus → deterministic `0`, no division or `undefined` error.
- [ ] Threshold equality → `value === threshold` passes, matching `pair`.
- [ ] Failing content metric alone drives `blocked` with all three structural metrics passing (blocking authority retained).
- [ ] `1.0.0`-shaped payload fed to network comparison → `PAYLOAD_SCHEMA_VERSION_MISMATCH`, not a `TypeError`.
- [ ] Retarget the calibration case (L1032-1037) to the renamed key; delete the embedding preflight cases (L1038-1050) and the model-mismatch case (L1254).
- [ ] Confirm the near-duplicate and distinct cases together fail any content-blind constant implementation.
- [ ] Run `bun run hooks:typecheck` and the audit skill's fixture runner.

### W6 — Index and docs

- [ ] Add `.claude/docs/reference-index.md` rows for `audit-core.ts`, both renamed scripts, and both renamed subroutine contracts — the index currently omits all of them.
- [ ] Update rows for every other renamed or materially re-described file.
- [ ] Confirm no doc still describes a selectable embedding provider for this check.
- [ ] Run the scoped acceptance grep for `cross_site_semantic` and `embedding` across the repo; a blanket `semantic` grep is not usable because `scripts/contrast-core.ts` carries unrelated design-token matches.

### W7 — Preservation constraints (must not regress)

- [ ] `dom_structural_similarity`, `url_slug_jaccard`, `design_system_uniqueness` values, thresholds, and pass/fail semantics unchanged.
- [ ] `jaccard` and `structuralSimilarity` unchanged.
- [ ] `INSUFFICIENT_SITES` / `network_comparison_min_sites` behavior unchanged.
- [ ] `audit_run_id` determinism unchanged in shape; artifact writes remain byte-stable.
- [ ] `verifyPayloadFreshness` semantics unchanged.
- [ ] `resolve-gate.ts` untouched; no override path introduced.
- [ ] No bypass flag, no soft-failure mode, consistent with the skill's stated no-bypass contract.
- [ ] The `test-audit-pbn-network` alias is preserved.

## Acceptance Criteria

- The blocking content metric is demonstrably a function of the audited page text: a near-duplicate-content pair scores materially higher than a distinct same-topic pair, asserted by fixtures in both directions.
- A network with clean structural metrics and genuinely distinct content reaches `overall_status: pass` with no artifact hand-editing and no threshold inflation.
- A network carrying copy-pasted prose across sites still reaches `overall_status: blocked` on the content metric alone.
- Two sites sharing navigation and footer chrome, including a thin page, but carrying distinct body prose, reach `overall_status: pass`.
- A two-page site retains a non-empty shingle corpus after chrome suppression.
- An empty or sub-five-token corpus yields a deterministic `0` with no error.
- A score exactly equal to the threshold passes, matching `pair`'s `value > threshold` semantics.
- No identifier for this check — metric name, payload field, config key, per-site check id, subroutine id, filename, or schema property — contains "semantic" or "embedding".
- `embedding_provider` and `embedding_model_id` no longer exist in the config schema or example configs, and no `embedding_*` field appears in any emitted artifact.
- `provider-embedding-hash.ts`, `bootstrap-embedding-fixture.ts`, `data/embedding-fixture.json`, the three `test/fixtures/EMBEDDING_*/` directories, and the four embedding halt codes are gone.
- A scoped repo grep for `cross_site_semantic` and `embedding` returns no orphan outside this issue's own artifacts.
- `kit/quickref.md` carries no embedding bootstrap section, no embedding halt-code rows, and a `## Threshold Reference` row naming only the renamed key.
- A `1.0.0`-shaped per-site payload fed to network comparison raises `PAYLOAD_SCHEMA_VERSION_MISMATCH` naming the path, expected version, and received version — not a `TypeError` and not a missing-field failure.
- The `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel and `THRESHOLDS_NOT_CALIBRATED` halt still guard the renamed threshold key, and no calibrated number ships as a schema default.
- Emitted `shingle_hashes` arrays are sorted, deduplicated, and sixteen hex characters wide.
- The replaced `run-fixtures.ts` case no longer passes for the wrong reason: a silent revert to a content-blind constant fails the suite.
- `bun run hooks:typecheck` and the audit fixture runner both pass.

## Residual Risks

- **A wholly-boilerplate page can still trip max containment.** Chrome suppression is site-internal, so a page whose entire body is legal or CTA text shared across sites may score near `1.0` against its peer. The thin-page requirement inside the boilerplate fixture is the guard; if calibration against a real network shows this is common, the recorded fallback is a rollup-only retreat to union Jaccard over the same payload.
- **Threshold miscalibration remains terminal.** Full blocking authority plus no override in `approveSatelliteGate` means the operator must calibrate against real scores before the gate can block. The sentinel forces that, but it does not make calibration easy.
- **Rename blast radius outside the type system.** JSON Schema enums, subroutine ids, dispatch entries, and markdown rows are not typecheck-covered; a missed site surfaces as a runtime `POST_AUDIT_VALIDATION_FAILED`. The scoped grep is the compensating gate.
- **Shingling runs twice per network comparison.** `verifyPayloadFreshness` rebuilds every site's full payload to compare `source_artifact_hashes`. Acceptable at ten sites with single-pass normalization; it rules out any normalization step that is quadratic in page length.
- **Paraphrase is out of scope by decision.** A competent sentence-by-sentence rewrite across sites passes this metric. That is the accepted cost of not shipping an inference runtime.

## Done Means

The satellite-network audit's duplicate-content check reads the actual words on the pages, blocks a network only when those words genuinely overlap across sites, advertises nothing it does not compute, and lets a clean coherent-topic network clear its human gate without anyone editing an artifact.

## Grounding Anchors

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — the live payload builder, pairwise comparison, rollup, preflight, threshold resolution, and check registry; the defect's actual home.
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` — `sha256` and `stableJson`; establishes that arrays are not reordered and that output is two-space pretty-printed.
- `.claude/skills/test-audit-satellite-network/scripts/provider-embedding-hash.ts` — the only provider call site; confirms it hashes a fixed fixture string, not page content.
- `.claude/skills/test-audit-satellite-network/scripts/network-paragraph-embedding-pairwise.ts` — thin `runCli` wrapper; confirms no comparison logic lives outside `audit-core.ts`.
- `.claude/skills/test-audit-satellite-network/scripts/check-cross-site-semantic-deferred.ts` — thin `runCli` wrapper for the per-site payload emit.
- `.claude/skills/test-audit-satellite-network/scripts/preflight.ts` — header comment enumerating the halt codes the preflight subroutine can raise.
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — establishes that repo-wide `semantic` matches include unrelated design-token paths.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-cross-site-semantic-deferred.md` — documents `embedding_provider` / `embedding_model_id` as inputs and the embedding halt codes.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/preflight.md` — `## Halt Conditions` listing an embedding halt code.
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` — operator-facing threshold reference, embedding bootstrap instructions, and halt-code fixture table.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — subroutine table, the `test-audit-pbn-network` alias, and the no-bypass contract.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — confirms the gate hard-requires `overall_status === 'pass'` with no override path.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — the advertised config knobs and the threshold's calibration sentinel.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — existing regression coverage, including the case that locks in the defect and the hardcoded schema-version literals.
- `.claude/docs/reference-index.md` — configured grounding index (read partially: satellite-network audit rows).

## Doc/Code Tensions

- **Seed vocabulary vs. codebase vocabulary — resolved.** The seed names the skill `test-audit-pbn-network` and the config `pbn-network-config.json`. `test-audit-pbn-network` is a declared alias in the skill's frontmatter (`.claude/skills/test-audit-satellite-network/SKILL.md` `aliases:`), so the seed's name is legitimate but not canonical; `pbn-network-config.json` has no live counterpart. Canonical surfaces for this issue: `.claude/skills/test-audit-satellite-network/` and `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`. Canonical term: **satellite-network**.
- **Config schema vs. live comparison — diverged.** `satellite-network-config.schema.json` exposes `embedding_provider` (enum of three real providers) and `embedding_model_id`, and `subroutines/validation/check-cross-site-semantic-deferred.md` lists both as inputs to the semantic payload. `audit-core.ts` `pairwiseResults` (L1294-1305) uses neither; the vectors come from `textVector` (L661-669), a provider-independent lexical statistic. The advertised capability is not honored. Resolved by deletion.
- **Subroutine contract vs. implementation — diverged.** `check-cross-site-semantic-deferred.md` states its purpose as "write deterministic paragraph vectors for later network pairwise comparison" and names embedding halt codes. The implementation writes word/sentence-count tuples; the halt codes it names belong to `preflight`, not to the vector emit. Resolved by rewrite.
- **Operator-facing quickref vs. live comparison — diverged.** `kit/quickref.md` lists `cross_site_semantic_similarity_threshold` in its `## Threshold Reference` table with a calibration start of `0.82`, carries an `## Embedding Bootstrap` section invoking `bootstrap-embedding-fixture.ts`, and lists `EMBEDDING_PROVIDER_DRIFT` / `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED` in its halt-code fixture table. None of it survives the operator-locked deletion, and the `0.82` start is calibration guidance for a metric that never computed embeddings. The header comment in `scripts/preflight.ts` and the `## Halt Conditions` list in `subroutines/validation/preflight.md` carry the same dead halt codes. Resolved by adding these four surfaces, plus the three `test/fixtures/EMBEDDING_*/` directories, to the deletion scope.
- **Post-audit validation vs. network-comparison ingest — diverged.** `validatePostAudit` validates the per-site payload after a per-site run, and validates only `network-comparison.json` plus the network readiness file on the network-comparison branch. No surface validates *incoming* payloads, so the schema-version bump rejects nothing on its own. Resolved by adding the `PAYLOAD_SCHEMA_VERSION_MISMATCH` ingest assert.
- **Schema files vs. hardcoded version literals — diverged.** Three JSON Schemas pin `_schema_version` as a `const`, but `validateNetworkReadiness` compares against a hardcoded `'1.0.0'` string and `run-fixtures.ts` carries literal versions in its fixture builders. Neither is covered by the schema files. Resolved by naming both as explicit checklist items in W4.
- **Reference-index drift — observed.** `.claude/docs/reference-index.md` carries rows for `test-audit-satellite-network/scripts/audit-io.ts`, `contrast-core.ts`, and `check-rendered-contrast.ts`, but no row for `audit-core.ts`, `network-paragraph-embedding-pairwise.ts`, `provider-embedding-hash.ts`, `check-cross-site-semantic-deferred.ts`, or `subroutines/validation/check-cross-site-semantic-deferred.md`. The index under-covers the very files this issue edits; W6 closes the gap for files this issue changes.

## Addendum Log

- Imported from portable seed `issues/open/semantic-metric-decoupling.md`; every seed-asserted contract re-resolved against live code, seed's `pbn` naming resolved against the skill's declared alias.
- Planning grill round 1: operator locked the metric direction, blocking posture, embedding-surface deletion, renaming extent, migration posture, and sequencing; sharpened into scope, non-goals, decision framing, checklist, and acceptance criteria.
- Planning synthesis: merged both independent positions and both rebuttals; settled the rollup on per-page maximum symmetric containment, chrome suppression on all-page recurrence, hash width at sixteen hex characters, the per-site check id on `check-cross-site-content-overlap-deferred`, and extended the deletion scope by four operator-doc and fixture surfaces. No fork left open.
