# Planning — PBN Quality Audit

## User Intent Snapshot

- **Requested change**: Stand up the per-site and cross-site automated audit that runs every Quality Gate from the seed (lines 376–389) and emits the artifacts the orchestrator gates network deploy on.
- **Outcome sought**: A single deterministic audit pass per site that (a) collapses every Quality-Gate check into one pass/fail decision per site, (b) writes a machine-readable `deploy-readiness.json` the orchestrator polls, (c) writes a human-readable `audit-report.md` the operator spot-checks at the human gate, and (d) writes a network-wide comparison artifact that holds the cross-site similarity matrix so a single failure can be traced back to the exact pair.
- **Why this matters now**: Every Quality Gate listed in the seed is currently either an open contract or owned by a different skill. Without a single auditing skill that consumes those skills' manifests and applies the seed thresholds, the orchestrator cannot make the halt-on-failure decision deterministically; the network either ships unaudited or relies on the operator to read raw artifacts.
- **Constraints and exclusions**: Audit is read-only — never modifies `dist/`, `01-persona/`, `06-images/`, or any per-site deliverable. Audit owns no thresholds inline; every threshold is read from `pbn-network-config.json` so Leaves 2, 4, and 8 can inherit the canonical values. Audit halts the network on any per-site failure per the seed halt-on-failure contract — never warns and continues.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when the orchestrator (Leaf 17) can call this skill as the gate before the human approval step and read `deploy-readiness.json` to decide network-deploy vs network-halt.

## Scope

This issue produces a new sibling skill at `.claude/skills/test-audit-pbn-network/` that runs the full Quality Gate matrix per site, composes a small cross-site comparison pass at the end of the network's audit batch, and emits three artifacts under each site's `08-audit/` plus one network-level artifact under `09-network/`.

In scope:

- New skill `.claude/skills/test-audit-pbn-network/` with two modes: `mode: per-site` (single-site full check matrix) and `mode: network-comparison` (cross-site matrix once every site has passed per-site).
- Per-site audit consumes: persona, IA sitemap, link plan, dilutors, image manifest from Leaf 6, `chosen-ds.json` + `layout-plan.json` from Leaf 7, anonymizer manifest + summary from Leaf 8, the built `dist/` directory.
- Network-comparison audit consumes: every site's per-site audit artifact + the per-site DOM structural-hash digests + the per-site paragraph embeddings + the per-site URL slug set, all from the per-site audit outputs.
- Per-site outputs: `08-audit/audit-report.md`, `08-audit/deploy-readiness.json`, `08-audit/per-site-comparison-payload.json`.
- Network outputs: `09-network/network-comparison.json`, `09-network/network-deploy-readiness.json`.
- Composes `test-audit-deliverable` for file-presence checks against the per-site folder layout from Leaf 1.
- Composes `test-audit-technical-seo` for sitemap/robots presence and JSON-LD parse validity.
- Owns the canonical thresholds for cross-site semantic similarity (consumed by Leaf 2), URL slug Jaccard (consumed by Leaf 4), and DOM structural similarity (consumed by Leaf 8). Adds the threshold fields to `pbn-network-config.schema.json` defined in Leaf 1.
- Owns LLM-tic detection (banned words + sentence-length variance) and emits the canonical banned-word list at `data/llm-tic-bans.json`.
- Owns EXIF-strip detection and runs it against every raster under `06-images/pages/<slug>/` and any raster ingested into `dist/`.
- Owns Lighthouse sampling: chooses N pages per site by deterministic hash, runs Lighthouse via the local Chrome `browser-core` connection, parses the JSON output, asserts the seed's configured per-category floors.
- Owns dilutor liveness: drives `browser-core` against every URL in `04-content/dilutors.json` and asserts HTTP 200 with non-empty `<title>`.
- Owns generator-metadata absence check (composes Leaf 8's anonymizer summary as the primary signal; runs an independent grep against `dist/**/*.html` as the cross-check).

Out of scope:

- The thresholds themselves (calibration); only the threshold *contract* is fixed in this brief. Calibration values are open decisions.
- Backlink-portfolio audit, competitor scoring, off-network signals — owned by `test-audit-backlink-portfolio` and unrelated.
- Re-running failed checks; resume is operator-driven via Leaf 17 and is not this skill's responsibility.
- The orchestrator-side halt-on-failure logic; this skill only emits `deploy-readiness.json`. The orchestrator reads it and halts.
- The human-gate UX (HTML status report) — owned by Leaf 13 (`pbn-status-html-report`).

## Non-Goals

- Subroutine on `test-audit-deliverable`. Rejected because PBN audit's primary value is cross-site comparison + network ledger writes + browser-core liveness; bolting that onto the parameterized rule-pack model pollutes the stable production audit surface, and the audit's PBN-specific config fields (banned-word list, similarity thresholds, dilutor URLs) have no place in `test-audit-deliverable`'s schema.
- Subroutine on `test-audit-technical-seo`. Rejected for the same reason — the PBN audit needs to read the network ledger and emit network-wide comparison artifacts, neither of which fits a per-site SEO audit's contract.
- Owning the human-gate decision. The seed is explicit that the operator approves at the human gate; this skill emits `deploy-readiness.json` and stops.
- Modifying any deliverable. Audit is purely read-only; if a check fails, the failure surfaces in the report and `deploy-readiness.json` only.

## Deliverables

1. `.claude/skills/test-audit-pbn-network/SKILL.md` — heavyweight production skill, `disable-model-invocation: true`, `workspace: testing`, two modes (`per-site`, `network-comparison`).
2. `.claude/skills/test-audit-pbn-network/data/llm-tic-bans.json` — versioned banned-word list. Schema includes `_list_version`, `bans: [{ word, mode: "anywhere"|"sentence-start", weight, max_per_1k_words }]`.
3. `.claude/skills/test-audit-pbn-network/data/lighthouse-floors.schema.json` — JSON Schema for the per-category floor object the audit reads from `pbn-network-config.json`.
4. `.claude/skills/test-audit-pbn-network/subroutines/run/per-site-checks/` — the ten Quality-Gate checks as discrete subroutine files (one per check).
5. `.claude/skills/test-audit-pbn-network/subroutines/run/network-comparison/` — the cross-site comparison subroutines (semantic, structural, URL Jaccard).
6. `.claude/skills/test-audit-pbn-network/subroutines/verify/post-audit/` — verifies that `deploy-readiness.json` is present and well-formed, and that the network ledger was updated with the audit run.
7. New schema file `.claude/skills/test-audit-pbn-network/data/audit-report.schema.json` defining `08-audit/audit-report.md`'s embedded JSON header + `08-audit/deploy-readiness.json` shape.
8. New schema file `.claude/skills/test-audit-pbn-network/data/network-comparison.schema.json` defining `09-network/network-comparison.json` shape.
9. Additions to `pbn-network-config.schema.json` (owned by Leaf 1, edited here): `cross_site_semantic_similarity_threshold`, `url_slug_jaccard_threshold`, `dom_structural_similarity_threshold`, `banned_word_threshold_per_1k_words`, `sentence_length_variance_min`, `sentence_length_variance_max`, `lighthouse_floors: { performance, seo, accessibility, best_practices }`, `lighthouse_sample_size_per_site`, `sitemap_lastmod_band_days_min`, `sitemap_lastmod_band_days_max`, `dilutor_liveness_concurrency`, `embedding_model_id`, `embedding_provider`.
10. Operator quickref at `kit/quickref.md` documenting the per-site invocation, the network-comparison invocation, the failure-trace lookup ("which sites + which pages caused the network halt"), and the threshold reference.

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 376–392 (Quality Gates + human gate), 394–398 (halt-on-failure semantics), 500–508 (Leaf 9 spec).
- `.claude/skills/test-audit-deliverable/SKILL.md` — confirmed heavyweight production surface with parameterized rule packs; not a fit for PBN-specific cross-site logic.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — confirmed multi-mode skill (planning, validation, SEO Spider) with its own variant table; not a fit for adding network-wide audit modes.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — confirmed unrelated (off-network signals).
- Sibling Leaf 8 `planning/claude.md` — confirmed `07-build/anonymizer-report.json` (full manifest) + `07-build/anonymizer-summary.json` (slim digest) shapes for the structural-similarity input.
- Sibling Leaf 6 `planning/plan.md` — confirmed image manifest at `06-images/image-manifest.json` is the canonical image-slot contract for the EXIF check. Completeness is verified by resolving every slot's declared raster drop path and checking the dropped file, not by reading a `state` field from the manifest.
- Sibling Leaf 7 `planning/claude.md` — confirmed `chosen-ds.json` + `layout-plan.json` shape for variance-floor cross-checks.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `test-audit-pbn-network/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 10 per-site check subroutines, network-comparison subroutines, schemas, data files (banned-word list, Lighthouse floors), and quickref body are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `test-audit-pbn-network`
- **description** (40-80 words): "Two-mode quality audit for satellite-network sites (`per-site` + `network-comparison`). Owns canonical thresholds for cross-site semantic similarity, URL-slug Jaccard, DOM structural similarity, and banned-word frequency. Runs the 10 Quality Gate checks per site (link payload, dilutor liveness via browser-core, LLM-tic detection, schema validity, sitemap, EXIF strip via ExifTool, image-slot completeness, Lighthouse sample, generator-metadata absence, NAP plausibility) and the network-wide comparison matrix. Halts the network on any failure per halt-on-failure semantics."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): mode dispatch (`per-site` or `network-comparison`); preflight (browser-core, Lighthouse, ExifTool installed; thresholds calibrated; embedding model fixture hash unchanged); per-site mode runs the 10 checks against the site's deliverables in lockstep; network-comparison mode reads N per-site comparison payloads and computes pairwise matrices; on per-site failure halt the entire network before network-comparison runs; emit `08-audit/audit-report.md` + `08-audit/deploy-readiness.json` + `08-audit/per-site-comparison-payload.json` per site; emit `09-network/network-comparison.json` + `09-network/network-deploy-readiness.json`; advance audit history in network ledger; on resume re-run the entire audit.
- **validation-checks** (distilled from Acceptance Criteria): known-bad inputs (e.g., site with client link missing) reliably halt the network; known-good inputs pass; threshold calibration halt fires when any threshold is at the placeholder value; cross-site collision tests pass on synthetic 10-site fixtures; LLM-tic, EXIF, Lighthouse, dilutor-liveness, generator-strip, schema-validity, sitemap-presence, NAP-plausibility checks each have positive and negative fixture cases.
- **subroutines**: partition on. Suggested mapping using recognized partitions:
  - `phases/per-site` — entry for the per-site mode dispatch.
  - `phases/network-comparison` — entry for the network-comparison mode dispatch.
  - `validation/check-link-payload`, `validation/check-dilutor-liveness`, `validation/check-llm-tic`, `validation/check-schema-validity`, `validation/check-sitemap`, `validation/check-exif`, `validation/check-image-slots`, `validation/check-lighthouse`, `validation/check-generator-metadata`, `validation/check-nap-plausibility` — 10 per-site quality checks.
  - `validation/network-semantic-similarity`, `validation/network-url-jaccard`, `validation/network-dom-structural` — 3 network-comparison checks.
  - `validation/preflight` — peer-dependency + threshold-calibration + fixture-embedding-hash check.
  - `validation/post-audit` — verifies `deploy-readiness.json` is well-formed and ledger was updated.

### Direct-authored enrichment files (post-generation edits)

- `data/llm-tic-bans.json` — versioned banned-word list with `_list_version`.
- `data/lighthouse-floors.schema.json` — JSON Schema for the per-category floor object.
- `data/audit-report.schema.json`, `data/network-comparison.schema.json`, `data/per-site-comparison-payload.schema.json` — JSON Schemas, draft 2020-12, strict.
- `data/embedding-fixture.json` — known fixture for embedding-model drift detection (per Risk #1 from claude.md).
- `data/idempotency-exclusions.json` — exclusion list for tree-hash computation.
- The 10 per-site check scripts and 3 network-comparison check scripts under the subroutine folders — TypeScript modules.
- Acceptance harness under `test/` with positive/negative fixtures per check.
- `kit/quickref.md` template-stub filled with: per-site invocation, network-comparison invocation, failure-trace lookup, threshold reference + recommended calibration ranges, expected duration per network size, the threshold-calibration halt workflow.

### Cross-skill considerations

- Network-config additions (Leaf 1): `cross_site_semantic_similarity_threshold`, `url_slug_jaccard_threshold`, `dom_structural_similarity_threshold`, `banned_word_threshold_per_1k_words`, `sentence_length_variance_min`, `sentence_length_variance_max`, `lighthouse_floors`, `lighthouse_sample_size_per_site`, `sitemap_lastmod_band_days_min/max`, `dilutor_liveness_concurrency`, `dilutor_liveness_max_age_seconds`, `dilutor_liveness_failure_mode`, `network_comparison_min_sites`, `embedding_model_id`, `embedding_provider`. Direct edits at this leaf's implementation phase.
- Browser-core hard peer dependency (asserted at preflight).
- Lighthouse + ExifTool version-pinned (recorded in audit report; halt on drift).
- Tokenizer + sentence-segmenter pinned (`node-html-parser` 6.x + `sentence-splitter` 4.x, per claude.md C3+C4).
- Audit consumes Leaf 8's `anonymizer-summary.json` (slim) primarily, full manifest on forensics.
- Audit consumes Leaf 6's `06-images/image-manifest.json` as the canonical image-slot and EXIF source-of-truth.
- Audit consumes Leaves 7, 5, 10's per-site artifacts.
- Audit-skill version pinned per claude.md M1; halt with `AUDIT_SKILL_VERSION_DRIFT` on resume drift.
- No existing-skill extensions: `test-audit-deliverable` and `test-audit-technical-seo` are left untouched.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: assert browser-core + Lighthouse + ExifTool peer dependencies installed; compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (partitioned-skill template applies given the large `subroutines` array — ~17 entries); verify the generated folder; direct-author the schemas, data files, and per-check script bodies; fill the quickref stub; coordinate Leaf 1 schema additions (~16 fields); coordinate threshold values with consumer leaves (2, 4, 8, 10) at synthesis; run framework verification.

## Findings

1. **The seed lists ten Quality-Gate checks; this skill must own all ten in one pass.** Splitting them across multiple sibling skills (one per check) was considered and rejected — the orchestrator needs one decision per site, and the per-site audit pass needs to consume related artifacts in lockstep (e.g., the EXIF check and the image-manifest completeness check both read `06-images/image-manifest.json`).

2. **The audit sits in two passes: per-site, then network-comparison.** Per-site checks can run concurrently across sites (parallel batch); network-comparison runs once after every per-site pass succeeds. The seed's halt-on-failure semantics mean a per-site failure halts the entire network *before* network-comparison runs — so the comparison pass only ever runs against fully-passing per-site sets.

3. **Three thresholds are network-wide invariants this skill canonicalizes.** Leaf 2 (persona-generator) needs to know the cross-site semantic similarity threshold before it generates the Nth persona (the persona-generator's acceptance test cites a "below threshold" pairwise score). Leaf 4 (randomize-page-anatomy) needs the URL slug Jaccard threshold for the same reason. Leaf 8 (dom-anonymizer) needs the DOM structural similarity threshold. All three skills would otherwise hard-code or re-invent thresholds — making this skill the canonical owner is the only way to keep the values consistent across the network.

4. **Browser-core is a hard peer dependency.** Two checks require it: dilutor liveness verification (HTTP 200 + non-empty `<title>`) and Lighthouse sampling (the Lighthouse CLI talks to a Chrome instance). Browser-core lives at `~/.claude/skills/browser-core/` (global, CDP control surface). The skill must declare browser-core as a peer dependency in `SKILL.md` and halt early with a clear error if it's not installed.

5. **Lighthouse needs a CLI binary, version-pinned.** Lighthouse versions change scoring weights between major releases; the skill must record `_lighthouse_version` in the audit report and halt with `LIGHTHOUSE_VERSION_MISMATCH` if the installed version differs from the recorded one across resume runs (the network's byte-determinism contract requires this).

6. **The embedding model for semantic similarity is an open decision.** Choices: (a) local sentence-transformers via Python, (b) OpenAI embeddings, (c) a built-in lightweight embedder. Each has trade-offs. The brief locks the *contract* (the network config carries `embedding_model_id` + `embedding_provider`, the audit halts if either changes between runs); calibration is for synthesis to decide.

7. **EXIF detection is tighter than "no EXIF block".** Some image processors strip the EXIF block but leave fragments in XMP or IPTC. The check needs to scan all three metadata blocks (EXIF, XMP, IPTC) and assert all are absent. Use ExifTool 12+ as the canonical scanner; halt with `EXIFTOOL_VERSION_MISMATCH` on resume runs if version differs.

8. **The per-site comparison payload is the network-comparison's input.** Each per-site audit emits `08-audit/per-site-comparison-payload.json` containing: every page's structural hash, every page's paragraph embedding vector (or a digest if too large), the URL slug set, the persona archetype + voice_seed, the design system slug. The network-comparison pass reads N of these and computes pairwise matrices.

9. **The audit must write the network ledger.** Every audit run records: ISO timestamp, site IDs audited, per-site pass/fail, network-level pass/fail, list of failed checks per failure, the audit-skill version, the lighthouse version, the exiftool version, the embedding model id. Resume runs (re-audit after a re-build) append a new entry; the latest entry is the network state.

10. **Banned-word detection is per-1k-words, not absolute count.** Sites of different page counts would otherwise get unfair penalties. The skill computes total word count from `dist/**/*.html` (extracted text only, ignoring scripts/styles), then asserts each banned word's frequency-per-1k is below `banned_word_threshold_per_1k_words`. Sentence-start matches use a separate window.

## Decision Framing

Sibling skill at `.claude/skills/test-audit-pbn-network/` is the chosen direction. Two modes (`per-site` + `network-comparison`) keep the contract simple. Subroutines are split per-check so an open decision on a single check (e.g., embedding provider) doesn't ripple through the rest. Existing audit skills are composed for the cheap shared parts (file presence, JSON-LD parse) and not extended.

Open forks for synthesis:

1. **Embedding model + provider.** Local sentence-transformers (no API cost, deterministic, but adds Python peer dependency) vs OpenAI embeddings (network-call dependency, fast, version-pinned via model id) vs Cloudflare Workers AI embeddings (lower latency, version-pinned).
2. **Lighthouse sample size.** All pages (slow but exhaustive) vs random N per site (default 5? 10?) vs one per page-kind (covers structural variance but misses page-count effects).
3. **Lighthouse Chrome instance.** Reuse the global `browser-core` connection (faster, but coupling) vs spawn a fresh headless Chrome per audit run (slower, but isolated and reproducible).
4. **Banned-word list source.** Built-in default at `data/llm-tic-bans.json` only vs network-config override (`banned_word_overrides_path`) vs both (override appends to default).
5. **Sentence-length variance method.** Standard deviation of sentence-word-count vs coefficient of variation (stddev/mean) vs Gini coefficient. Coefficient of variation is the most robust to short pages.
6. **Failure granularity.** A single failed check halts the site (current default) vs a configurable severity per check (warn vs fail) — operator-tunable.
7. **Network-comparison failure attribution.** A single pair-violation halts the network (strict) vs N% of pairs allowed to violate (lenient) — affects how easy it is to ship a borderline network.
8. **Audit history retention.** Keep every audit run in the ledger forever vs keep last N (default 10) vs keep only the latest passing run + every failed run since.
9. **Per-page vs per-site Lighthouse halt.** A single page below floor halts the site vs site-average below floor halts.
10. **Embedding-vector storage.** Store the raw vector (verbose, exact) vs store the SHA-256 of the vector (compact, doesn't allow recompute) vs store both. Affects the size of `per-site-comparison-payload.json`.
11. **Resume granularity.** Re-run the entire audit on resume (simple, deterministic) vs re-run only the failed checks (fast, but more complex). Halt-on-failure semantics suggest "entire audit" is correct.

## Detailed Checklist

### Workstream A — Skill scaffolding

- [ ] Create `.claude/skills/test-audit-pbn-network/SKILL.md` with `disable-model-invocation: true`, `workspace: testing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash, WebFetch`.
- [ ] Declare two modes via `inputs.required: mode (enum: per-site|network-comparison)` and the variant table.
- [ ] Declare browser-core as a peer dependency in `SKILL.md` (documented in front-matter `peer_dependencies` block + checked at runtime via the `verify/preflight` subroutine).
- [ ] Declare Lighthouse CLI version range as a peer dependency (`>= 11.0.0 < 13.0.0`); record `_lighthouse_version` in every audit artifact.
- [ ] Declare ExifTool version range as a peer dependency (`>= 12.0`); record `_exiftool_version` in every audit artifact.
- [ ] Declare embedding model + provider as inputs read from `pbn-network-config.json`; halt with `EMBEDDING_MODEL_MISMATCH` if mismatch on resume.
- [ ] Add operator quickref at `kit/quickref.md` covering: per-site invocation, network-comparison invocation, failure-trace lookup, threshold reference table.

### Workstream B — Per-site checks (one subroutine per Quality Gate)

- [ ] `subroutines/run/per-site-checks/01-client-link-payload/` — read `04-content/link-plan.json`, walk `dist/**/*.html`, count footer + body anchors per the configured `link_payload` rate, assert anchor distribution within configured tolerance per network.
- [ ] `subroutines/run/per-site-checks/02-dilutor-liveness/` — read `04-content/dilutors.json`, drive browser-core against each URL with `dilutor_liveness_concurrency` parallelism, assert HTTP 200 + non-empty `<title>`.
- [ ] `subroutines/run/per-site-checks/03-llm-tic-detection/` — extract text from `dist/**/*.html`, count banned-word occurrences from `data/llm-tic-bans.json`, compute per-1k frequency, assert below threshold; compute sentence-length variance, assert within human band.
- [ ] `subroutines/run/per-site-checks/04-cross-site-semantic-deferred/` — placeholder; per-site pass only emits this site's paragraph embeddings into `per-site-comparison-payload.json`. Actual pairwise comparison happens in network-comparison.
- [ ] `subroutines/run/per-site-checks/05-dom-uniqueness-deferred/` — placeholder; per-site pass only emits this site's structural-hash digest into `per-site-comparison-payload.json`. Pairwise happens in network-comparison.
- [ ] `subroutines/run/per-site-checks/06-generator-metadata-absent/` — read `07-build/anonymizer-summary.json` for the primary signal; cross-check with `grep -ri 'name="generator"' dist/`. Halt if either signal disagrees.
- [ ] `subroutines/run/per-site-checks/07-image-slots-and-exif/` — read `06-images/image-manifest.json`, resolve every slot's declared raster drop path, assert a conforming raster exists for every slot, then run ExifTool against every populated raster + every raster ingested into `dist/`, assert no EXIF/XMP/IPTC blocks.
- [ ] `subroutines/run/per-site-checks/08-lighthouse-sample/` — pick N pages by `sha256(site.id|"lighthouse"):pick` deterministic hash, drive Lighthouse via browser-core's Chrome connection, parse JSON, assert each category score `>= floor`.
- [ ] `subroutines/run/per-site-checks/09-schema-validity/` — compose `test-audit-technical-seo`'s schema-validation subroutine for JSON-LD parse; cross-check `@id` and `name` against `01-persona/persona.json`; assert no schema-payload mismatches (e.g., `LocalBusiness` only on `fake_business` and per-provider review pages).
- [ ] `subroutines/run/per-site-checks/10-sitemap-and-robots/` — read `dist/sitemap.xml` and `dist/robots.txt`, parse `<lastmod>` distribution, assert all entries fall within `[sitemap_lastmod_band_days_min, sitemap_lastmod_band_days_max]` from now.

### Workstream C — Network-comparison checks

- [ ] `subroutines/run/network-comparison/01-paragraph-embedding-pairwise/` — read every site's `per-site-comparison-payload.json`, compute pairwise cosine similarity between paragraph-vector centroids, assert no pair exceeds `cross_site_semantic_similarity_threshold`.
- [ ] `subroutines/run/network-comparison/02-dom-structural-pairwise/` — compute pairwise structural-hash similarity (defined in Leaf 8 as the digest over tag-name + class-list-shape + nesting-depth), assert no pair exceeds `dom_structural_similarity_threshold`.
- [ ] `subroutines/run/network-comparison/03-url-slug-jaccard/` — compute pairwise Jaccard on URL slug sets, assert no pair exceeds `url_slug_jaccard_threshold`.
- [ ] `subroutines/run/network-comparison/04-design-system-uniqueness/` — read every site's `chosen-ds.json` slug, assert all distinct (this is an invariant from Leaf 7 but cross-checked here for safety).

### Workstream D — Output artifacts

- [ ] Schema file `data/audit-report.schema.json` defining the embedded JSON header in `audit-report.md` and the standalone `deploy-readiness.json`. Required fields: `_schema_version`, `audit_skill_version`, `_lighthouse_version`, `_exiftool_version`, `embedding_model_id`, `iso_timestamp`, `site_id`, `network_id`, `mode`, `checks: [{ id, name, status: pass|fail, severity, details, evidence_paths }]`, `overall_status: pass|fail`.
- [ ] Schema file `data/network-comparison.schema.json` defining `network-comparison.json`. Required fields: `_schema_version`, `iso_timestamp`, `network_id`, `pairwise: [{ site_a, site_b, semantic_score, structural_score, jaccard_score, decisions: [...] }]`, `overall_status: pass|fail`, `failed_pairs: [...]`.
- [ ] Schema file `data/per-site-comparison-payload.schema.json` defining the digest format each per-site audit emits. Required fields: `_schema_version`, `site_id`, `paragraph_embeddings: [{ page_slug, vector | vector_sha256 }]`, `structural_digests: [{ page_slug, hash }]`, `url_slugs: [...]`, `archetype`, `voice_seed`, `design_system_slug`.
- [ ] Per-site `08-audit/audit-report.md` Markdown template with sections: Header (skill+lighthouse+exiftool+embedding versions), Per-Check Results (one heading per Quality Gate), Failed Checks Summary, Evidence Paths, Resume Hints.
- [ ] Per-site `08-audit/deploy-readiness.json` written from the embedded JSON header. Orchestrator polls this.
- [ ] Network-level `09-network/network-comparison.json` written by network-comparison mode.
- [ ] Network-level `09-network/network-deploy-readiness.json` (aggregate of every site's `deploy-readiness.json` + the comparison result). Orchestrator polls this.

### Workstream E — Network config additions (coordinate with Leaf 1)

- [ ] Add to `pbn-network-config.schema.json`: `cross_site_semantic_similarity_threshold` (number, range 0–1, default left to synthesis).
- [ ] Add: `url_slug_jaccard_threshold` (number, range 0–1).
- [ ] Add: `dom_structural_similarity_threshold` (number, range 0–1).
- [ ] Add: `banned_word_threshold_per_1k_words` (number, default 0.5).
- [ ] Add: `sentence_length_variance_min` and `sentence_length_variance_max` (numbers, units = coefficient of variation).
- [ ] Add: `lighthouse_floors` (object: `{ performance, seo, accessibility, best_practices }`, each integer 0–100).
- [ ] Add: `lighthouse_sample_size_per_site` (integer, default 5).
- [ ] Add: `sitemap_lastmod_band_days_min` (integer, default 30 per seed).
- [ ] Add: `sitemap_lastmod_band_days_max` (integer, default 90 per seed).
- [ ] Add: `dilutor_liveness_concurrency` (integer, default 4).
- [ ] Add: `embedding_model_id` (string).
- [ ] Add: `embedding_provider` (enum: `local-sentence-transformers`|`openai`|`cf-workers-ai`).
- [ ] Cross-leaf write-up: open a coordination addendum in Leaf 1's planning (sync the schema additions); flag in Leaves 2, 4, 8 that thresholds are inherited from this skill.

### Workstream F — Verification & integrity

- [ ] `subroutines/verify/preflight/` — checks browser-core is installed, lighthouse CLI is installed at compatible version, exiftool is installed at compatible version, embedding provider is reachable. Halts before any audit work begins on failure.
- [ ] `subroutines/verify/post-audit/` — asserts `deploy-readiness.json` is well-formed, asserts the network ledger was updated with the audit run, asserts the per-site payload schema validates.
- [ ] Halt-on-failure renames the failed audit's output to `08-audit.failed.<ISO-timestamp>/` so resume runs don't conflict with the failed artifacts.
- [ ] `_audit_run_id` (random UUID per audit run) is written into every artifact and the ledger so multiple audit runs on the same network can be distinguished.

### Workstream G — Documentation

- [ ] `kit/quickref.md` covering: per-site invocation, network-comparison invocation, failure-trace lookup ("which sites + which pages caused the network halt"), threshold reference table.
- [ ] Inline in `SKILL.md`: 10 Quality-Gate check IDs + a one-line description per check.

## Acceptance Criteria

- A site with the client link missing (any one configured placement absent) reliably fails check 01 and the per-site `deploy-readiness.json` reports `overall_status: fail`.
- A site whose dilutor URLs return 404 reliably fails check 02.
- A site whose body text contains "delve" 3 times in a 1k-word page reliably fails check 03 (assuming default `banned_word_threshold_per_1k_words = 0.5`).
- A site whose persona archetype is identical to a sibling site's, run through Leaf 2's persona generator with bypassed archetype-blacklist, reliably fails network-comparison check 01 (semantic similarity).
- A site whose `dist/` was built without Leaf 8's anonymizer pass reliably fails network-comparison check 02 (DOM structural similarity).
- A site whose `06-images/image-manifest.json` declares any slot without a conforming dropped raster at the declared path reliably fails check 07.
- A site whose Lighthouse performance score is below floor reliably fails check 08.
- A site whose JSON-LD contains a `LocalBusiness` payload on a non-`fake_business` site reliably fails check 09.
- A site whose `sitemap.xml` lastmod entries cluster within 1 day reliably fails check 10.
- A 10-site network where one site fails any check halts the network at that site and the network-level `network-deploy-readiness.json` reports `overall_status: blocked`, `network_halt_reason` filled.
- A 10-site network where every site passes per-site, but two sites have pairwise structural similarity above `dom_structural_similarity_threshold`, halts the network at network-comparison and the failed-pair details appear in `network-comparison.json`.
- Resume of a failed audit: re-running the skill against the same inputs produces byte-identical artifacts (assuming pinned tool versions and fresh dilutor liveness checks return the same status). Different liveness results produce only delta in the dilutor-check evidence section.

## Done Means

- New skill folder + `SKILL.md` + subroutines + data + kit committed.
- Schema files for the three artifact types committed and reference-able from external tooling.
- `pbn-network-config.schema.json` extended with the threshold + tool-version + sample-size fields; Leaf 1's brief flagged with the coordination ask.
- Operator quickref documents the per-site and network-comparison invocations + the failure-trace lookup.
- All 10 acceptance bullets pass via deliberately-broken fixture sites (one per check).
- Cross-leaf flags filed: Leaves 2, 4, 8 told their thresholds are now read from `pbn-network-config.json`; Leaf 17 (orchestrator) told to gate network deploy on `network-deploy-readiness.json`; Leaf 13 (status report) told to render `08-audit/audit-report.md` excerpts in the operator-facing HTML.

## Addendum Log

- 2026-05-05: Leaf 6 coordination applied. Replaced stale `06-images/manifest.json` references with producer-owned `06-images/image-manifest.json`; removed the nonexistent `state == "fully-populated"` dependency and clarified that Leaf 9 verifies completeness by resolving each manifest slot's declared raster drop path and checking the dropped file.
