# Planning Brief

Seed: `issues/open/semantic-metric-decoupling.md`

## User Intent Snapshot

**Requested change** — Replace the satellite-network audit's fake semantic check with an honest, content-sensitive word-shingle overlap metric that keeps full gate-blocking authority, and delete the embedding provider surface that advertises a capability the audit never used.

**Outcome sought** — A satellite network whose real anti-footprint signals are clean (`dom_structural_similarity`, `url_slug_jaccard`, `design_system_uniqueness` all passing) and whose prose is genuinely distinct reaches `overall_status: pass` at `network-human-gate` without artifact hand-editing or threshold inflation — while a network carrying copy-pasted prose is still hard-blocked.

**Why this matters now** — The gate resolver at `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (`approveSatelliteGate`, L5-8) throws `SATELLITE_APPROVAL_BLOCKED` unless `readiness.overall_status === 'pass'`. There is no acknowledged-override path, so a false `blocked` is terminal for a blueprint's only human checkpoint. Every topically-coherent network hits this identically, and the audit simultaneously provides false assurance against the duplication it is supposed to catch.

**Constraints and exclusions** — No threshold inflation, no artifact forging, no change to the three sound structural metrics, no change to the gate resolver, no per-network local edit as the fix (framework-owned surface; a local edit is overwritten by `admin-factory-update`).

**Decision trigger** — Planning is complete when both consultants have converged on the execution shape for the operator-locked direction below. The direction itself is settled and is not re-opened by planning.

## Scope

Named live surfaces this issue touches.

Metric computation and rollup:

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  - `buildComparisonPayload` (~L527-531) — currently assigns `paragraph_embeddings[].vector = textVector(stripHtml(html))`; becomes the shingle-fingerprint emit.
  - `textVector` (L661-669) — the lexical 4-tuple `[words.length, unique.size, averageWordLength, sentences.length]`; deleted unless another caller exists.
  - `pairwiseResults` (L1294-1305) — the `paragraph_embedding_cosine` entry becomes the renamed content-overlap entry.
  - `centroid` (L1311-1314) and `cosine` (L1316-1321) — used only by the semantic path; delete if no other caller remains.
  - `pair` (L1307-1309) — `status: value > threshold ? 'fail' : 'pass'`; unchanged, and the new metric must stay monotone in that direction (higher overlap = worse).
  - `runNetworkComparison` (L540-574) — rollup keeps full blocking authority for the renamed metric; `_schema_version` bumps here and on the payload.
  - `preflight` embedding block (~L319-345), `embeddingFixtureHash` (L294-299), `embeddingProvider` (L493), `modelByProvider` (L1337-1343), `EmbeddingProvider` type (L50) — deleted.
  - Type surfaces: `Payload.paragraph_embeddings` (L207), `NetworkPairwiseResult.metric` (L218), readiness/report `embedding_*` fields (L183-185, L229-231) — renamed or deleted.
  - `runCli` dispatch table (~L1363) — updated for renamed subroutine ids.
- `.claude/skills/test-audit-satellite-network/scripts/network-paragraph-embedding-pairwise.ts` — renamed wrapper.
- `.claude/skills/test-audit-satellite-network/scripts/check-cross-site-semantic-deferred.ts` — renamed wrapper.

Deleted embedding machinery:

- `.claude/skills/test-audit-satellite-network/scripts/provider-embedding-hash.ts` — deleted.
- `.claude/skills/test-audit-satellite-network/scripts/bootstrap-embedding-fixture.ts` and `bootstrapEmbeddingFixture` / `liveEmbeddingHashForProvider` in `audit-core.ts` (L1385-1409) — deleted.
- `.claude/skills/test-audit-satellite-network/data/embedding-fixture.json` — deleted.
- Halt codes `EMBEDDING_PROVIDER_DRIFT`, `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`, `EMBEDDING_MODEL_MISMATCH`, `EMBEDDING_PROVIDER_UNREACHABLE` and every registry, doc, and fixture referencing them — deleted.

Contract, schema, and config surfaces:

- `.claude/skills/test-audit-satellite-network/data/network-comparison.schema.json` and `.../data/audit-report.schema.json`.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-cross-site-semantic-deferred.md` and `.../network-paragraph-embedding-pairwise.md` — renamed and rewritten.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — subroutine table rows (L33, L46) and any embedding wording.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `cross_site_semantic_similarity_threshold` (L764-776) renamed; `embedding_model_id` / `embedding_provider` (L895-907) removed.
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json` and `.../satellite-network-config.local-qa.example.json`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the semantic case (L978-988), the calibration case (L1032-1037), the embedding preflight cases (L1038-1050), and the model-mismatch case (L1254).
- `.claude/docs/reference-index.md` — rows for every added, renamed, or materially re-described file.

Read-only consumer context, not edited: `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`.

## Non-Goals

- Computing real embeddings. Paraphrase-level duplication is knowingly out of scope for this issue; copied prose is the targeted failure mode.
- Changing `dom_structural_similarity`, `url_slug_jaccard`, or `design_system_uniqueness` behavior, values, or thresholds.
- Adding an operator override or acknowledged-failure path to `resolve-gate.ts`.
- Raising any threshold to swallow the current proxy's scores.
- Remediating any one consumer network's already-written artifacts; that is separate remediation tracked separately.
- Retaining provider plumbing "for a future embeddings pass" — the operator chose deletion; a later embeddings feature rebuilds its own surface.
- Renaming or removing the skill's `test-audit-pbn-network` alias.
- Broader audit-engine refactors unrelated to the content-similarity path.

## Deliverables

- A word-shingle content-overlap metric in `audit-core.ts` replacing the lexical 4-tuple, retaining full blocking authority in the rollup.
- Complete removal of the embedding provider/model/fixture surface: config keys, artifact provenance fields, preflight drift-gate, hash script, bootstrap script, fixture data, halt codes, and their fixtures.
- Renamed metric, payload field, config threshold key, subroutine ids, subroutine contract files, and script filenames — no surviving identifier claiming "semantic" or "embedding" for this check.
- `_schema_version` bump on the per-site comparison payload and the network comparison artifact.
- Updated artifact schemas, subroutine contracts, `SKILL.md` rows, config schema, and both example configs.
- Two-direction regression fixtures replacing the current semantic case, plus fixture cleanup for every deleted halt code.
- `.claude/docs/reference-index.md` rows for every added, renamed, or materially re-described file.

## Inputs Reviewed

- `issues/open/semantic-metric-decoupling.md` (seed report).
- The live surfaces enumerated under `## Scope`, read during the materialization grounding pass.
- `.claude/docs/reference-index.md` (partial: satellite-network audit rows).
- Operator grill answers recorded under `## Decision Framing`.

## Findings

- **The seed's core claim is confirmed against live code.** `audit-core.ts:529` calls `textVector(...)` to populate `paragraph_embeddings[].vector`. `textVector` (L661-669) returns four scalars derived from word and sentence counts. `pairwiseResults` (L1295) cosines the centroids of those 4-vectors. No embedding model is loaded anywhere in the comparison path.
- **The proxy is structurally near-degenerate.** All four components are non-negative and grow together with page length, so every page vector lands in a narrow cone of the positive orthant. Centroid cosines near `1.0` are the expected output for *any* page set, duplicated or not — the observed `0.996`–`0.9999` band is the metric's normal range, not a signal.
- **The metric is blind in both directions.** It cannot distinguish distinct same-topic corpora (false-fail, the reported symptom) and would not separate genuinely duplicated prose from varied prose either (false assurance) — which is why de-blocking alone was rejected.
- **Word-shingle overlap is the host-appropriate replacement.** Near-duplicate text detection is classically shingling/Jaccard; it is deterministic, dependency-free under Bun, requires no credentials, and sends no audited page content off-box. It measures exactly the copy-paste failure mode that deindexes a network.
- **The provider config reaches only the preflight drift-hash.** `preflight` (L319-345) resolves provider/model, reads `data/embedding-fixture.json`, and compares `fixtureEntry.embedding_sha256` to `liveEmbeddingHashForProvider(provider, modelId, fixture.fixture_string)`. `provider-embedding-hash.ts` embeds a single fixed fixture string; the local branch calls no model at all (`sha256("provider|model|fixtureString")`, L38). The provider value never enters `pairwiseResults`. Nothing survives deletion as a live dependency of the comparison.
- **The gate is terminal.** `resolve-gate.ts:5-8` throws `SATELLITE_APPROVAL_BLOCKED` unless `readiness.overall_status === 'pass'`. No override branch exists, which is why the fix must land in what the audit reports.
- **The threshold is explicitly uncalibrated by design.** The config schema defaults the threshold to the sentinel `"RECOMMENDED_DEFAULT_PENDING_CALIBRATION"`, and preflight halts `THRESHOLDS_NOT_CALIBRATED` on the sentinel (fixture at `run-fixtures.ts:1032-1037`). The renamed key inherits this sentinel and halt behavior unchanged, so calibrating the new metric is legitimate and structurally distinct from the forbidden inflation.
- **Existing regression coverage locks in the defect.** `run-fixtures.ts:978-988` asserts a `blocked` verdict on two sites built from *identical* body text with the threshold forced to `0.1`. Because the proxy fails everything above a low threshold, this fixture passes for the wrong reason and would keep passing after a correct fix, and would also pass against a hardcoded `return 1.0`. It must be replaced by a two-direction content-sensitivity pair, not extended.
- **Payload size is a real design constraint.** Storing raw shingle strings for every page across a ten-site network inflates `per-site-comparison-payload.json` substantially. Truncated shingle hashes preserve Jaccard while bounding payload growth; the exact encoding is an execution decision, but determinism and stable ordering are non-negotiable given `hashTree` / `audit_run_id` stability.
- **The comparison direction is unchanged.** `pair` (L1307-1309) fails on `value > threshold`, and shingle overlap rises with duplication, so no inversion of the comparison is required.

## Decision Framing

Five forks were resolved by the operator during the planning grill. They are settled inputs, not open questions.

- **What the metric computes — settled.** Word-shingle overlap over page text, renamed so it no longer advertises embeddings. Real-embedding computation was rejected: it requires either shipping model weights and an inference runtime into a framework-owned skill (this repo runs Bun with no ML stack) or an authenticated per-audit remote call that sends audited page content off-box. Accepted tradeoff: a competent sentence-by-sentence paraphrase across sites will not be detected.
- **Blocking posture — settled.** The renamed metric blocks whenever it is computed, with the same authority as the three structural metrics. Provider-conditional and advisory-only postures were rejected because both create a reachable path where a network deploys with no content check. Accepted tradeoff: a miscalibrated threshold can hard-block a network, so threshold calibration carries real weight.
- **Embedding provider surface — settled.** Deleted in full: both config keys, the `embedding_*` provenance fields on payload and readiness artifacts, the preflight drift-gate, `provider-embedding-hash.ts`, `bootstrap-embedding-fixture.ts`, `data/embedding-fixture.json`, the four embedding halt codes, and their fixtures. Accepted tradeoff: a breaking config change for any network config setting those keys, and full rebuild cost if embeddings are ever added later.
- **Renaming — settled.** Both the metric name and the config threshold key are renamed; no surviving identifier for this check may say "semantic" or "embedding". Working names: metric `cross_site_content_overlap`, config key `cross_site_content_overlap_threshold`, payload field replacing `paragraph_embeddings`, and matching subroutine ids, contract filenames, and script filenames. The exact identifier strings may be adjusted by the consultants only to resolve a real collision or an established naming convention in the host codebase; the no-"semantic"/no-"embedding" rule is not adjustable. Accepted tradeoff: the rename compounds the breaking config change from the deletion decision, so both land in one migration.
- **Migration posture — settled.** `_schema_version` bumps on the per-site comparison payload and the network comparison artifact, so old-shaped payloads are rejected outright rather than failing on a missing field. Accepted tradeoff: every site in every existing network needs a re-audit pass before its next network comparison.
- **Sequencing — settled.** One atomic change. An interim de-block step was rejected as costing more than it saves and leaving a window with no content check at all.

Genuinely open for the consultants:

- Shingle size `n` and the overlap function (Jaccard over shingle sets versus containment), and the recommended calibrated threshold for the renamed key — including whether a defensible default exists or the sentinel stays as the shipped default.
- Shingle encoding in the payload: raw strings versus truncated hashes, precision, and ordering, weighed against payload size and `audit_run_id` determinism.
- Whether page-level shingle sets are unioned per site or compared page-to-page then aggregated, and how that interacts with the existing centroid-style per-site rollup.
- Text normalization before shingling: casing, punctuation, whitespace, boilerplate such as navigation and footer text that is legitimately shared within a site.
- Whether `textVector`, `centroid`, and `cosine` have surviving callers or are dead after the swap.
- Exact subroutine id and filename strings, confirmed against `SKILL.md`, the `runCli` dispatch table, and `reference-index.md` conventions.

## Detailed Checklist

### W1 — Content-overlap metric

- [ ] Implement deterministic text normalization and shingle extraction over `stripHtml` output, reusing existing helpers in `audit-core.ts` / `audit-io.ts` rather than adding a parallel module.
- [ ] Replace the vector emit at `audit-core.ts:527-531` with the shingle fingerprint emit; rename the payload field.
- [ ] Replace the `paragraph_embedding_cosine` entry in `pairwiseResults` (L1294-1305) with the renamed content-overlap computation.
- [ ] Confirm the score is monotone with duplication so `pair`'s `value > threshold` semantics (L1307-1309) need no inversion.
- [ ] Confirm fixed precision, stable ordering, and no wall-clock or locale dependence.
- [ ] Delete `textVector` (L661-669), and `centroid` / `cosine` (L1311-1321), after confirming no surviving callers.

### W2 — Delete the embedding surface

- [ ] Remove the embedding block from `preflight` (L319-345), `embeddingFixtureHash` (L294-299), `embeddingProvider` (L493), `modelByProvider` (L1337-1343), `bootstrapEmbeddingFixture` / `liveEmbeddingHashForProvider` (L1385-1409), and the `EmbeddingProvider` type (L50).
- [ ] Delete `scripts/provider-embedding-hash.ts`, `scripts/bootstrap-embedding-fixture.ts`, and `data/embedding-fixture.json`.
- [ ] Remove the `embedding_*` fields from the `Payload`, readiness, and report types (L183-185, L207, L229-231) and from every artifact they are written into.
- [ ] Remove `EMBEDDING_PROVIDER_DRIFT`, `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`, `EMBEDDING_MODEL_MISMATCH`, and `EMBEDDING_PROVIDER_UNREACHABLE` from every halt-code registry, subroutine contract, and doc.
- [ ] Grep the repo for `embedding` and confirm no orphaned reference survives outside this issue's own artifacts.

### W3 — Rename and re-contract

- [ ] Rename the metric in `pairwiseResults`, the `NetworkPairwiseResult.metric` union (L218), and both artifact schemas.
- [ ] Rename the two wrapper scripts and their `runCli` subroutine ids, and update the dispatch table (~L1363).
- [ ] Rename and rewrite `subroutines/validation/check-cross-site-semantic-deferred.md` and `.../network-paragraph-embedding-pairwise.md`, including their Inputs and Halt Conditions blocks.
- [ ] Update the `SKILL.md` subroutine table rows (L33, L46) and any embedding wording in the skill body.
- [ ] Rename `cross_site_semantic_similarity_threshold` in `satellite-network-config.schema.json` (L764-776); remove `embedding_model_id` / `embedding_provider` (L895-907).
- [ ] Update both `examples/satellite-network-config*.json`.
- [ ] Preserve the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel and the `THRESHOLDS_NOT_CALIBRATED` preflight halt on the renamed key.

### W4 — Version bump and migration

- [ ] Bump `_schema_version` on the per-site comparison payload and on `network-comparison.json`, and on `audit-report`/readiness artifacts if their shape changes.
- [ ] Confirm an old-shaped payload produces a clear version rejection, not a missing-field crash.
- [ ] Confirm `verifyPayloadFreshness` / `STALE_PAYLOAD_DETECTED` behavior is unchanged and does not mask the version rejection.
- [ ] Record the re-audit requirement in rollout notes for the implementation brief.

### W5 — Regression coverage

- [ ] Delete or rewrite `run-fixtures.ts:978-988`; the current case passes for the wrong reason.
- [ ] Add a near-duplicate-content case that must FAIL the content metric and drive `overall_status: blocked`.
- [ ] Add a distinct-content, same-topic case that must PASS the content metric with all structural metrics also passing and `overall_status: pass`.
- [ ] Add a case asserting the failing content metric alone drives `blocked` (blocking authority retained).
- [ ] Add a case asserting an old-shaped payload is rejected on version.
- [ ] Update the calibration case (L1032-1037) for the renamed key; delete the embedding preflight cases (L1038-1050) and the model-mismatch case (L1254).
- [ ] Run `bun run hooks:typecheck` and the audit skill's fixture runner.

### W6 — Index and docs

- [ ] Add or update `.claude/docs/reference-index.md` rows for every added, renamed, or materially re-described file, including the rows currently missing for `audit-core.ts` and the content-comparison scripts.
- [ ] Confirm no doc still describes a selectable embedding provider for this check.

### W7 — Preservation constraints (must not regress)

- [ ] `dom_structural_similarity`, `url_slug_jaccard`, `design_system_uniqueness` values, thresholds, and pass/fail semantics unchanged.
- [ ] `INSUFFICIENT_SITES` / `network_comparison_min_sites` behavior unchanged.
- [ ] `audit_run_id` determinism unchanged in shape; artifact writes remain byte-stable.
- [ ] `resolve-gate.ts` untouched; no override path introduced.
- [ ] No bypass flag, no soft-failure mode, consistent with the skill's stated no-bypass contract.

## Acceptance Criteria

- The blocking content metric is demonstrably a function of the audited page text: a near-duplicate-content pair scores materially higher than a distinct same-topic pair, asserted by fixtures in both directions.
- A network with clean structural metrics and genuinely distinct content reaches `overall_status: pass` with no artifact hand-editing and no threshold inflation.
- A network carrying copy-pasted prose across sites still reaches `overall_status: blocked` on the content metric alone.
- No identifier for this check — metric name, payload field, config key, subroutine id, filename, or schema property — contains "semantic" or "embedding".
- `embedding_provider` and `embedding_model_id` no longer exist in the config schema or example configs, and no `embedding_*` field appears in any emitted artifact.
- `provider-embedding-hash.ts`, `bootstrap-embedding-fixture.ts`, `data/embedding-fixture.json`, and the four embedding halt codes are gone, with no orphaned references anywhere in the repo.
- An old-shaped per-site payload is rejected on `_schema_version` with a clear error rather than a missing-field failure.
- The `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel and `THRESHOLDS_NOT_CALIBRATED` halt still guard the renamed threshold key.
- The replaced `run-fixtures.ts` case no longer passes for the wrong reason: a silent revert to a content-blind constant fails the suite.
- `bun run hooks:typecheck` and the audit fixture runner both pass.

## Done Means

The satellite-network audit's duplicate-content check reads the actual words on the pages, blocks a network only when those words genuinely overlap across sites, advertises nothing it does not compute, and lets a clean coherent-topic network clear its human gate without anyone editing an artifact.

## Grounding Anchors

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — the live payload builder, pairwise comparison, rollup, and preflight; the defect's actual home.
- `.claude/skills/test-audit-satellite-network/scripts/provider-embedding-hash.ts` — the only provider call site; confirms it hashes a fixed fixture string, not page content.
- `.claude/skills/test-audit-satellite-network/scripts/network-paragraph-embedding-pairwise.ts` — thin `runCli` wrapper; confirms no comparison logic lives outside `audit-core.ts`.
- `.claude/skills/test-audit-satellite-network/scripts/check-cross-site-semantic-deferred.ts` — thin `runCli` wrapper for the per-site payload emit.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-cross-site-semantic-deferred.md` — documents `embedding_provider` / `embedding_model_id` as inputs and the embedding halt codes.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — subroutine table, the `test-audit-pbn-network` alias, and the no-bypass contract.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — confirms the gate hard-requires `overall_status === 'pass'` with no override path.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — the advertised config knobs and the threshold's calibration sentinel.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — existing regression coverage, including the case that locks in the defect.
- `.claude/docs/reference-index.md` — configured grounding index (read partially: satellite-network audit rows).

## Doc/Code Tensions

- **Seed vocabulary vs. codebase vocabulary — resolved.** The seed names the skill `test-audit-pbn-network` and the config `pbn-network-config.json`. `test-audit-pbn-network` is a declared alias in the skill's frontmatter (`.claude/skills/test-audit-satellite-network/SKILL.md` `aliases:`), so the seed's name is legitimate but not canonical; `pbn-network-config.json` has no live counterpart. Canonical surfaces for this issue: `.claude/skills/test-audit-satellite-network/` and `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`. Canonical term: **satellite-network**.
- **Config schema vs. live comparison — diverged.** `satellite-network-config.schema.json` exposes `embedding_provider` (enum of three real providers) and `embedding_model_id`, and `subroutines/validation/check-cross-site-semantic-deferred.md` lists both as inputs to the semantic payload. `audit-core.ts` `pairwiseResults` (L1294-1305) uses neither; the vectors come from `textVector` (L661-669), a provider-independent lexical statistic. The advertised capability is not honored. Resolved by deletion.
- **Subroutine contract vs. implementation — diverged.** `check-cross-site-semantic-deferred.md` states its purpose as "write deterministic paragraph vectors for later network pairwise comparison" and names embedding halt codes. The implementation writes word/sentence-count tuples; the halt codes it names belong to `preflight`, not to the vector emit. Resolved by rewrite.
- **Operator-facing quickref vs. live comparison — diverged.** `.claude/skills/test-audit-satellite-network/kit/quickref.md` lists `cross_site_semantic_similarity_threshold` in its `## Threshold Reference` table with a calibration start of `0.82`, carries an `## Embedding Bootstrap` section invoking `bootstrap-embedding-fixture.ts`, and lists `EMBEDDING_PROVIDER_DRIFT` / `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED` in its halt-code fixture table. None of it survives the operator-locked deletion, and the `0.82` start is calibration guidance for a metric that never computed embeddings. The header comment in `scripts/preflight.ts` and the `## Halt Conditions` list in `subroutines/validation/preflight.md` carry the same dead halt codes. Resolved by adding these four surfaces, plus the three `test/fixtures/EMBEDDING_*/` directories, to the deletion scope.
- **Reference-index drift — observed.** `.claude/docs/reference-index.md` carries rows for `test-audit-satellite-network/scripts/audit-io.ts`, `contrast-core.ts`, and `check-rendered-contrast.ts`, but no row for `audit-core.ts`, `network-paragraph-embedding-pairwise.ts`, `provider-embedding-hash.ts`, `check-cross-site-semantic-deferred.ts`, or `subroutines/validation/check-cross-site-semantic-deferred.md`. The index under-covers the very files this issue edits; W6 closes the gap for files this issue changes.

## Addendum Log

- Imported from portable seed `issues/open/semantic-metric-decoupling.md`; every seed-asserted contract re-resolved against live code, seed's `pbn` naming resolved against the skill's declared alias.
- Planning grill round 1: operator locked the metric direction, blocking posture, embedding-surface deletion, renaming extent, migration posture, and sequencing; sharpened into scope, non-goals, decision framing, checklist, and acceptance criteria.
