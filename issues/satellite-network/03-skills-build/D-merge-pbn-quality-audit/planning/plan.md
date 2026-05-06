# Planning — PBN Quality Audit

## User Intent Snapshot

- **Requested change**: Stand up the per-site and cross-site automated audit that runs every Quality Gate from the seed (lines 376–389) and emits the artifacts the orchestrator gates network deploy on.
- **Outcome sought**: A single deterministic audit pass per site that (a) collapses every Quality-Gate check into one pass/fail decision per site, (b) writes a machine-readable `deploy-readiness.json` the orchestrator polls, (c) writes a human-readable `audit-report.md` the operator spot-checks at the human gate, and (d) writes a network-wide comparison artifact that holds the cross-site similarity matrix so a single failure can be traced back to the exact pair.
- **Why this matters now**: Every Quality Gate listed in the seed is currently either an open contract or owned by a different skill. Without a single auditing skill that consumes those skills' manifests and applies the seed thresholds, the orchestrator cannot make the halt-on-failure decision deterministically; the network either ships unaudited or relies on the operator to read raw artifacts.
- **Constraints and exclusions**: Audit is read-only — never modifies `dist/`, `01-persona/`, `06-images/`, or any per-site deliverable. Audit owns no thresholds inline; every threshold is read from `pbn-network-config.json` so Leaves 2, 4, and 8 can inherit the canonical values. Audit halts the network on any per-site failure per the seed halt-on-failure contract — never warns and continues. The audit's pass/fail engine carries no operator bypass flags, no per-check severity tuning, and no soft modes; bypass authority lives outside the engine (human gate or future explicit override workflow).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when the orchestrator (Leaf 17) can call this skill as the gate before the human approval step and read `deploy-readiness.json` to decide network-deploy vs network-halt.

## Scope

This issue produces a new sibling skill at `.claude/skills/test-audit-pbn-network/` that runs the full Quality Gate matrix per site, composes a small cross-site comparison pass at the end of the network's audit batch, and emits three artifacts under each site's `08-audit/` plus two network-level artifacts under `09-network/`. The skill is generated through `meta-create-skill` invoked via Task subagent with a valid `handoff-v1` JSON; only post-generation enrichment edits (subroutine bodies, schemas, data files, tests, quickref body) are direct-authored.

In scope:

- New skill `.claude/skills/test-audit-pbn-network/` with two modes: `mode: per-site` (single-site full check matrix) and `mode: network-comparison` (cross-site matrix once every site has passed per-site).
- Per-site audit consumes: persona, IA sitemap, link plan, dilutors, image manifest from Leaf 6, `chosen-ds.json` + `layout-plan.json` from Leaf 7, anonymizer manifest + summary from Leaf 8, the built `dist/` directory.
- Network-comparison audit consumes: every site's per-site comparison payload, each carrying `source_artifact_hashes` so network-comparison can detect re-builds that happened between per-site audit and network-comparison.
- Per-site outputs: `08-audit/audit-report.md`, `08-audit/deploy-readiness.json`, `08-audit/per-site-comparison-payload.json`.
- Network outputs: `09-network/network-comparison.json`, `09-network/network-deploy-readiness.json`.
- Composes `test-audit-deliverable` for file-presence checks against the per-site folder layout from Leaf 1.
- Composes `test-audit-technical-seo` for sitemap/robots presence and JSON-LD parse validity.
- Owns the canonical thresholds for cross-site semantic similarity (consumed by Leaf 2), URL slug Jaccard (consumed by Leaf 4), and DOM structural similarity (consumed by Leaf 8). Adds the threshold fields to `pbn-network-config.schema.json` defined in Leaf 1.
- Owns LLM-tic detection (banned words + sentence-length variance via coefficient of variation) and emits the canonical banned-word list at `data/llm-tic-bans.json` (versioned via `_list_version`).
- Owns EXIF-strip detection and runs it against every raster under `06-images/pages/<slug>/` and any raster ingested into `dist/`.
- Owns Lighthouse sampling: page-kind-first selection (home page first, then one per page kind from Leaf 7's design system, then hash-selected extras up to `lighthouse_sample_size_per_site`); fresh isolated headless Chrome per Lighthouse run; per-page floor enforcement (single page below floor halts the site, no site-averaging).
- Owns dilutor liveness: drives `browser-core` against every URL in `04-content/dilutors.json` and asserts HTTP 200 with non-empty `<title>`. Strict halt-on-any-404 in v1; no freshness window, no soft-failure mode.
- Owns generator-metadata absence check (composes Leaf 8's anonymizer summary as the primary signal; runs an independent grep against `dist/**/*.html` as the cross-check).

Out of scope:

- The thresholds themselves (calibration); only the threshold *contract* is fixed in this brief. Calibration values are open decisions the operator sets in `pbn-network-config.json` before the first audit run.
- Backlink-portfolio audit, competitor scoring, off-network signals — owned by `test-audit-backlink-portfolio` and unrelated.
- Re-running failed checks; resume re-runs the entire audit and is operator-driven via Leaf 17.
- The orchestrator-side halt-on-failure logic; this skill only emits readiness artifacts.
- The human-gate UX (HTML status report) — owned by Leaf 13 (`pbn-status-html-report`).
- Any operator bypass flag (`--skip-checks`, `--accept-skill-version-drift`, etc.). The audit reports facts and halt states; bypass authority lives at the human gate or in a future explicit override workflow that records its own approval artifact.
- Banned-word override paths. v1 ships built-in only. Override path deferred to v1.x maintenance.
- Dilutor freshness window / softer re-audit modes. v1 ships strict only. Soft-mode re-audit deferred to a future maintenance issue.
- Per-check severity tuning (warn vs fail). Strict halt-on-any-failure is the only mode in v1.

## Non-Goals

- Subroutine on `test-audit-deliverable`. Rejected: PBN audit's primary value is cross-site comparison + network ledger writes + browser-core liveness; bolting that onto the parameterized rule-pack model pollutes the stable production audit surface.
- Subroutine on `test-audit-technical-seo`. Rejected for the same reason — PBN audit reads the network ledger and emits network-wide comparison artifacts, neither of which fits a per-site SEO audit's contract.
- Owning the human-gate decision. The seed is explicit that the operator approves at the human gate; this skill emits readiness artifacts and stops.
- Modifying any deliverable. Audit is purely read-only.
- Hand-authoring the skill scaffold. Per `issues/satellite-network/SERIES.md` Skill Creation Standard, `SKILL.md`, `kit/quickref.md` template-stub, `scripts/.gitkeep`, and the subroutine scaffold are generated by `meta-create-skill`; only post-generation enrichment is direct-authored.

## Deliverables

1. `.spec/orchestrator/handoffs/test-audit-pbn-network.json` — valid `handoff-v1` object with `$schema: "handoff-v1"`, `objective`, `inputs`, `outputs.log_path`, and any `deviations`. Authored by the implementation phase before the meta-create-skill spawn.
2. Generated by `meta-create-skill` (verified by implementation, not direct-authored): `.claude/skills/test-audit-pbn-network/SKILL.md`, `kit/quickref.md` template-stub, `scripts/.gitkeep`, and the subroutine folder scaffold for every entry in the `subroutines` array below.
3. `.claude/skills/test-audit-pbn-network/data/llm-tic-bans.json` — versioned banned-word list. Schema includes `_list_version`, `bans: [{ word, mode: "anywhere"|"sentence-start", weight, max_per_1k_words }]`.
4. `.claude/skills/test-audit-pbn-network/data/lighthouse-floors.schema.json` — JSON Schema for the per-category floor object the audit reads from `pbn-network-config.json`.
5. `.claude/skills/test-audit-pbn-network/data/audit-report.schema.json` — schema for the embedded JSON header in `audit-report.md` and the standalone `deploy-readiness.json`.
6. `.claude/skills/test-audit-pbn-network/data/network-comparison.schema.json` — schema for `09-network/network-comparison.json`.
7. `.claude/skills/test-audit-pbn-network/data/per-site-comparison-payload.schema.json` — schema for the per-site comparison payload, including `source_artifact_hashes` for cross-pass staleness detection.
8. `.claude/skills/test-audit-pbn-network/data/embedding-fixture.json` — known fixture string + expected embedding hash for embedding-provider drift detection.
9. `.claude/skills/test-audit-pbn-network/data/idempotency-exclusions.json` — exclusion list for tree-hash computation (timestamps, run IDs, build artifacts that legitimately vary).
10. The 10 per-site check TypeScript modules + 3 network-comparison check modules + preflight + post-audit modules, direct-authored into the generated subroutine folders.
11. Acceptance test harness under `test/` with positive and negative fixtures per check.
12. `kit/quickref.md` body filled with: per-site invocation, network-comparison invocation, failure-trace lookup, threshold reference + recommended calibration ranges, expected duration per network size, the threshold-calibration halt workflow, the embedding-provider override matrix.
13. Additions to `pbn-network-config.schema.json` (owned by Leaf 1, edited here): see Workstream E for the field list.

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 376–392 (Quality Gates + human gate), 394–398 (halt-on-failure semantics), 500–508 (Leaf 9 spec).
- `issues/satellite-network/SERIES.md` — Skill Creation Standard binding net-new sibling skills to `meta-create-skill` via `handoff-v1`.
- `.claude/skills/meta-create-skill/SKILL.md` — confirmed `handoff-v1` schema fields (`$schema`, `objective`, `inputs`, `outputs.log_path`, `deviations`).
- `.claude/skills/test-audit-deliverable/SKILL.md` — confirmed heavyweight production surface with parameterized rule packs; not a fit for PBN-specific cross-site logic.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — confirmed multi-mode skill (planning, validation, SEO Spider) with its own variant table; not a fit for adding network-wide audit modes.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — confirmed unrelated (off-network signals).
- Sibling Leaf 8 `planning/claude.md` — confirmed `07-build/anonymizer-report.json` (full manifest) + `07-build/anonymizer-summary.json` (slim digest) shapes for the structural-similarity input.
- Sibling Leaf 6 `planning/plan.md` — confirmed image manifest at `06-images/image-manifest.json` is the canonical image-slot contract for the EXIF check. Completeness is verified by resolving every slot's declared raster drop path and checking the dropped file. Per-slot `output_hash` is NOT a promised field; this leaf computes source + dist raster hashes locally.
- Sibling Leaf 7 `planning/claude.md` — confirmed `chosen-ds.json` + `layout-plan.json` shape for variance-floor cross-checks and for page-kind enumeration in the Lighthouse sample policy.

## Findings

1. **The seed lists ten Quality-Gate checks; this skill must own all ten in one pass.** Splitting them across multiple sibling skills was rejected — the orchestrator needs one decision per site, and the per-site audit pass needs to consume related artifacts in lockstep (e.g., the EXIF check and the image-manifest completeness check both read `06-images/image-manifest.json`).

2. **The audit sits in two passes: per-site, then network-comparison.** Per-site checks can run concurrently across sites; network-comparison runs once after every per-site pass succeeds. The seed's halt-on-failure semantics mean a per-site failure halts the entire network *before* network-comparison runs.

3. **Three thresholds are network-wide invariants this skill canonicalizes.** Leaf 2 needs the cross-site semantic similarity threshold; Leaf 4 needs the URL slug Jaccard threshold; Leaf 8 needs the DOM structural similarity threshold. All three skills would otherwise hard-code or re-invent thresholds — making this skill the canonical owner is the only way to keep values consistent.

4. **The original brief had a byte-identical-determinism conflict.** Random UUID `_audit_run_id`, ISO timestamps in every artifact, and timestamped failure-folder renames cannot coexist with the resume acceptance criterion that says "re-running against the same inputs produces byte-identical artifacts." The merged design uses a content-derived `audit_run_id`, keeps wall-clock timestamps in the append-only ledger only, and uses a ledger-event sequence number to differentiate failed-output directories.

5. **Browser-core is a hard peer dependency, but only for dilutor liveness.** Lighthouse spawns its own fresh isolated headless Chrome per audit run via Lighthouse-CLI's bundled chrome-launcher. The split: dilutor liveness uses browser-core (cheap, parallelizable, exact fit for HTTP fetch + `<title>` check); Lighthouse spawns its own Chrome (expensive but reproducible — performance scoring is sensitive to warm caches, service workers, and extensions that browser-core may carry from prior skills).

6. **External tooling drift is the dominant determinism risk.** Lighthouse versions change scoring weights between major releases; ExifTool varies field handling across platforms; tokenizers and sentence segmenters disagree on edge cases; embedding providers can silently retrain under stable model IDs. The merged design pins all of them by version in every artifact (`_lighthouse_version`, `_exiftool_version`, `_tokenizer_version`, `_sentence_segmenter_version`, `_audit_skill_version`, `embedding_model_id`) and runs an embedding-fixture-hash check at preflight to catch silent retraining the model ID alone cannot detect.

7. **The per-site comparison payload must be content-addressable to detect cross-pass drift.** Each per-site audit emits `08-audit/per-site-comparison-payload.json` containing `source_artifact_hashes: { dist_tree_hash, image_manifest_hash, anonymizer_summary_hash, link_plan_hash, persona_hash }`. Network-comparison's preflight re-computes each site's hashes; any mismatch halts with `STALE_PAYLOAD_DETECTED` and names the site + which subtree drifted. Without this, an operator who re-builds a site between per-site audit and network-comparison can ship a "passing network" whose per-site evidence is stale.

8. **Lighthouse sampling combines page-kind coverage with sample-size validation.** Selection is: home page first, then one page per distinct page kind (from Leaf 7's `layout-plan.json`), then hash-selected extras using `sha256(site.id || canonical-sorted-list-of-page-slugs || "lighthouse-v1"):pick`. If `lighthouse_sample_size_per_site < distinct-page-kind-count`, preflight halts with `LIGHTHOUSE_SAMPLE_TOO_SMALL` so the operator deliberately addresses the configuration mistake instead of silently shipping incomplete coverage. The resolved sample is recorded in the audit report header; on resume runs, sample drift halts with `LIGHTHOUSE_SAMPLE_DRIFT`.

9. **EXIF detection scans EXIF + XMP + IPTC blocks, all on the dist raster.** Some processors strip EXIF but leave fragments in XMP or IPTC. The check uses ExifTool 12+ as the canonical scanner against every dist raster (the file that actually ships); it also computes source-raster + dist-raster hashes and records them as evidence so an operator can trace re-encoding regressions. The skill does NOT depend on Leaf 6 emitting a per-slot `output_hash` field; if Leaf 6 later adds one, this leaf can switch to consuming it as a cross-check.

10. **The audit must write the network ledger.** Every audit run records: ISO timestamp (in the ledger event only, not in the deterministic readiness artifact), site IDs audited, per-site pass/fail, network-level pass/fail, list of failed checks per failure, the audit-skill version, the lighthouse version, the exiftool version, the tokenizer + segmenter versions, the embedding model id + provider + fixture hash. Resume runs append a new entry; the latest entry is the network state. v1 retains every audit run; retention policy is deferred to a future maintenance issue.

11. **Banned-word detection is per-1k-words, with a pinned tokenizer.** Sites of different page counts would otherwise get unfair penalties. The tokenizer is `node-html-parser` 6.x with explicit include/exclude rules (include `<body>`, `alt=""`, `aria-label`; exclude `<script>`, `<style>`, `<noscript>`, JSON-LD, HTML comments); HTML entities decoded before tokenizing; Unicode word boundaries; lowercased before matching. Sentence-start matches use a separate window keyed by the pinned segmenter (`sentence-splitter` 4.x).

12. **Sentence-length variance uses coefficient of variation.** `stddev(sentence_word_counts) / mean(sentence_word_counts)`, with sentences shorter than 3 words excluded from the calculation (heading-like content inflates variance artificially). The min/max bounds are read from `pbn-network-config.json`; recommended calibration-time defaults are `0.35` floor and `0.85` ceiling.

13. **Strict halt-on-any-failure is the only v1 failure mode.** Any per-site check failure halts the network; any pair violation in network-comparison halts the network; no per-check severity tuning, no warn-and-continue, no operator bypass flags inside the audit engine. The orchestrator's most important invariant is that the readiness artifact is trustworthy without further interpretation. Bypass authority — when legitimately needed — lives at the human gate or in a future explicit override workflow that records a separate approval artifact, not inside this skill.

## Judge Synthesis

Two independent positions (Claude, Codex) and one full rebuttal round each, then a user-authorized second-round reply on each side. Convergence is high: the architectural decisions (sibling skill, two-mode dispatch, meta-create-skill via Task with valid `handoff-v1`, content-addressed inputs, pinned tooling, fresh isolated Chrome for Lighthouse, page-kind-first sampling with `LIGHTHOUSE_SAMPLE_TOO_SMALL` halt, strict halt-on-any-failure, no operator bypass flags inside the engine, no dilutor freshness window in v1, no banned-word override path in v1, `network_comparison_min_sites: 2` mathematical floor only, deterministic `audit_run_id`, timestamps in the ledger only, EXIF check using `06-images/image-manifest.json` with locally-computed dist raster hashes) are all settled by mutual concession across the rebuttal rounds.

The judge's role here is not to break ties — there are almost none left — but to record what each side conceded and why, so the resulting brief is read as one document instead of three.

- **Codex won** on determinism (R1 in Claude's rebuttal): Claude's brief had random UUIDs and ISO timestamps inside the byte-identical contract. Codex's content-derived `audit_run_id` plus ledger-only timestamps fixes it cleanly; Claude conceded fully and added a small refinement (failed-output directories use ledger sequence number).
- **Codex won** on the meta-create-skill handoff (R2 in Claude's rebuttal): Claude's flat field bag became a valid `handoff-v1` JSON written to `.spec/orchestrator/handoffs/test-audit-pbn-network.json`. Claude conceded fully.
- **Codex won** on dilutor freshness window (Claude's rebuttal proposed M2; Codex rejected; Claude conceded in second round). v1 is strict halt-on-any-404; soft-mode re-audit becomes a separate future maintenance issue.
- **Codex won** on operator bypass flags. Claude floated `--skip-checks` and `--accept-skill-version-drift`; Codex's argument ("the audit reports facts and halt states; bypass authority lives outside the engine") prevailed; Claude conceded both flags. Audit-skill version recording (M1) stays; the override does not.
- **Codex won** on lenient thresholds for small networks. Claude's M4 originally allowed leniency tweaks; Codex pointed out this was calibration leak; Claude conceded. Only the mathematical floor (`< 2 sites = INSUFFICIENT_SITES`) survives.
- **Codex won** on banned-word override path. Claude's append-only override was conceded for v1 in favor of "built-in only, override deferred to v1.x maintenance."
- **Both corrected each other** on EXIF: Claude used the wrong filename (`manifest.json` instead of `image-manifest.json`) and invented an upstream `output_hash` field. Codex caught both. Claude conceded with a switch to locally-computed hashes; the dependency on a not-yet-promised upstream field was dropped.
- **Claude won** on sample-size preflight refinement. Codex's page-kind-first ordering needed a `LIGHTHOUSE_SAMPLE_TOO_SMALL` halt for the case where configured size < page-kind count; Codex accepted in the rebuttal-of-rebuttal.
- **Claude won** on cross-pass staleness (C1 `source_artifact_hashes`) and resource-adjacency preflight (M5). Codex agreed both are not redundant with `audit_input_hash` and accepted them.

The one decision that remained genuinely open after both rounds was the embedding provider (D1). Both sides agreed the framework should preserve it as a real choice in `pbn-network-config.json` and protect against drift via the embedding-fixture-hash check regardless of provider. The default — which is what synthesis must close — splits on framework-fit reasoning rather than on either consultant's preference (see Decision below).

## Decision

Adopt the merged direction described above as the canonical planning brief. The implementation phase consumes this brief as its inherited decision context.

**Embedding provider default: `cf-workers-ai`.** Operators retain `embedding_provider` as a `pbn-network-config.json` field with three supported values: `cf-workers-ai` (default), `local-sentence-transformers`, `openai`. The fixture-hash drift check protects all three equally.

Reasoning, weighed against framework fit rather than either consultant's preference:

- The framework's deploy stack is Cloudflare Pages (per the seed and the broader satellite-network architecture). Choosing cf-workers-ai keeps embedding generation inside the same provider account operators already maintain, with no new credential or billing surface.
- The framework's runtime is Bun (TypeScript via Bun, no Python). Local sentence-transformers requires Python 3.10+ and PyTorch (~2 GB install with platform-specific variance), which is a significant cross-platform install burden — particularly for Windows operators. The framework is operator-distributed across Windows, macOS, and Linux; the provider that minimizes install pain across all three wins on framework fit.
- The fixture-embedding-hash check (`data/embedding-fixture.json` plus the `verify/preflight` re-embedding step) catches silent provider drift for all three options, including cf-workers-ai's model updates and OpenAI's documented retraining-under-stable-IDs behavior. Determinism is therefore a property of the fixture check, not of the provider choice — which narrows the gap between local and hosted providers from "categorically different" to "one extra HTTP call per audit."
- Operators with offline-only requirements (air-gapped CI, no outbound HTTP at audit time) can switch to `local-sentence-transformers` in the network config; the implementation supports all three.
- Operators with existing OpenAI infrastructure can switch to `openai`; the implementation supports it.

Codex's preference for local was for offline determinism; the fixture-hash check makes hosted determinism comparable. Claude's preference for cf-workers-ai was for provider alignment and install footprint; both apply directly to the framework's actual operator population. Default to cf-workers-ai; document the override matrix in the operator quickref.

## Detailed Checklist

### Workstream A — Skill scaffolding (via meta-create-skill)

- [ ] Author `.spec/orchestrator/handoffs/test-audit-pbn-network.json` as a valid `handoff-v1` object: `$schema: "handoff-v1"`, `objective` (one paragraph from the Scope above), `inputs` (the per-site artifact paths + the network ledger path + `pbn-network-config.json`), `outputs.log_path` (per the orchestrator's log convention), `deviations` (empty array unless implementation discovers a constraint that requires one).
- [ ] Inside the handoff JSON, set `name: test-audit-pbn-network`, `description` (40–80 words covering both modes, owned thresholds, the 10 per-site checks, the 3 network-comparison checks, and the halt-on-failure contract), `output-type: artifact`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash, WebFetch`, `disable-model-invocation: true`, `workspace: testing`.
- [ ] Set `subroutines` to the 17-entry ordered list using recognized partitions: `phases/per-site`, `phases/network-comparison`, `validation/preflight`, `validation/check-link-payload`, `validation/check-dilutor-liveness`, `validation/check-llm-tic`, `validation/check-schema-validity`, `validation/check-sitemap`, `validation/check-exif`, `validation/check-image-slots`, `validation/check-lighthouse`, `validation/check-generator-metadata`, `validation/check-nap-plausibility`, `validation/network-semantic-similarity`, `validation/network-url-jaccard`, `validation/network-dom-structural`, `validation/post-audit`.
- [ ] Set `process-steps` distilled from this brief: mode dispatch; preflight (browser-core + Lighthouse + ExifTool + tokenizer + segmenter + embedding provider all installed at compatible versions; thresholds calibrated; embedding fixture hash unchanged; per-site input-adjacency check listing every missing input at once); per-site mode runs the 10 checks against the site's deliverables in lockstep; network-comparison mode reads N per-site comparison payloads (re-verifying each `source_artifact_hashes` against current site state) and computes pairwise matrices; on per-site failure halt the entire network before network-comparison runs; emit per-site + network artifacts; advance audit history in network ledger; on resume re-run the entire audit.
- [ ] Set `validation-checks` distilled from Acceptance Criteria below.
- [ ] Spawn `meta-create-skill` via Task subagent with the handoff JSON path as `$ARGUMENTS`. The partitioned-skill template applies (≥17 subroutine entries).
- [ ] Verify the generated `SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md` template-stub, and the 17 subroutine folders before any enrichment edit.
- [ ] Operator quickref body filled at `kit/quickref.md` covering: per-site invocation, network-comparison invocation, failure-trace lookup, threshold reference + recommended calibration ranges, expected duration per network size, the threshold-calibration halt workflow, the embedding-provider override matrix.

### Workstream B — Per-site checks (one subroutine per Quality Gate)

- [ ] `subroutines/run/per-site-checks/01-client-link-payload/` — read `04-content/link-plan.json`, walk `dist/**/*.html`, count footer + body anchors per the configured `link_payload` rate, assert anchor distribution within configured tolerance per network.
- [ ] `subroutines/run/per-site-checks/02-dilutor-liveness/` — read `04-content/dilutors.json`, drive browser-core against each URL with `dilutor_liveness_concurrency` parallelism, assert HTTP 200 + non-empty `<title>`. Strict halt-on-any-404; record per-URL `last_checked_at` in evidence for forensics; on browser-core CDP failure halt with `BROWSER_CORE_CONNECTION_LOST`.
- [ ] `subroutines/run/per-site-checks/03-llm-tic-detection/` — extract text from `dist/**/*.html` using the pinned `node-html-parser` 6.x tokenizer (include `<body>`, `alt=""`, `aria-label`; exclude `<script>`, `<style>`, `<noscript>`, JSON-LD `<script type="application/ld+json">`, HTML comments; HTML entities decoded; Unicode word boundaries; lowercased). Count banned-word occurrences from `data/llm-tic-bans.json`, compute per-1k frequency, assert below threshold; segment with `sentence-splitter` 4.x, exclude sub-3-word sentences, compute coefficient of variation, assert within `[sentence_length_variance_min, sentence_length_variance_max]`. Record `_tokenizer_version` and `_sentence_segmenter_version` in evidence.
- [ ] `subroutines/run/per-site-checks/04-cross-site-semantic-deferred/` — placeholder; per-site pass only emits this site's paragraph embeddings into `per-site-comparison-payload.json`. Pairwise comparison happens in network-comparison.
- [ ] `subroutines/run/per-site-checks/05-dom-uniqueness-deferred/` — placeholder; per-site pass only emits this site's structural-hash digest into `per-site-comparison-payload.json`. Pairwise happens in network-comparison.
- [ ] `subroutines/run/per-site-checks/06-generator-metadata-absent/` — read `07-build/anonymizer-summary.json` for the primary signal; cross-check with `grep -ri 'name="generator"' dist/`. Halt if either signal disagrees.
- [ ] `subroutines/run/per-site-checks/07-image-slots-and-exif/` — read `06-images/image-manifest.json`, resolve every slot's declared raster drop path, assert a conforming raster exists for every slot. Compute source-raster + dist-raster hashes locally and record both in evidence (do not depend on a Leaf 6 `output_hash` field). Run ExifTool 12+ against every populated raster + every raster ingested into `dist/`, assert no EXIF/XMP/IPTC blocks anywhere; record the actual ExifTool JSON output in evidence.
- [ ] `subroutines/run/per-site-checks/08-lighthouse-sample/` — page-kind-first selection: home page; then one page per distinct page kind in `layout-plan.json`; then hash-selected extras using `sha256(site.id || canonical-sorted-list-of-page-slugs || "lighthouse-v1"):pick` up to `lighthouse_sample_size_per_site`. Spawn fresh isolated headless Chrome via Lighthouse-CLI's bundled chrome-launcher (NOT browser-core's connection). Parse JSON output, assert each category score `>= floor` per page; per-page failure halts the site (no site-averaging). Record resolved sample in audit report header; on resume halt with `LIGHTHOUSE_SAMPLE_DRIFT` if recorded sample differs from freshly-computed sample.
- [ ] `subroutines/run/per-site-checks/09-schema-validity/` — compose `test-audit-technical-seo`'s schema-validation subroutine for JSON-LD parse; cross-check `@id` and `name` against `01-persona/persona.json`; assert no schema-payload mismatches (e.g., `LocalBusiness` only on `fake_business` and per-provider review pages).
- [ ] `subroutines/run/per-site-checks/10-sitemap-and-robots/` — read `dist/sitemap.xml` and `dist/robots.txt`, parse `<lastmod>` distribution, assert all entries fall within `[sitemap_lastmod_band_days_min, sitemap_lastmod_band_days_max]` from now.

### Workstream C — Network-comparison checks

- [ ] `subroutines/run/network-comparison/01-paragraph-embedding-pairwise/` — read every site's `per-site-comparison-payload.json`, re-verify each `source_artifact_hashes` against current site state (halt with `STALE_PAYLOAD_DETECTED` and named site/subtree on mismatch), compute pairwise cosine similarity between paragraph-vector centroids, assert no pair exceeds `cross_site_semantic_similarity_threshold`. Strict: any single pair violation halts the network.
- [ ] `subroutines/run/network-comparison/02-dom-structural-pairwise/` — compute pairwise structural-hash similarity (defined in Leaf 8 as the digest over tag-name + class-list-shape + nesting-depth), assert no pair exceeds `dom_structural_similarity_threshold`. Strict.
- [ ] `subroutines/run/network-comparison/03-url-slug-jaccard/` — compute pairwise Jaccard on URL slug sets, assert no pair exceeds `url_slug_jaccard_threshold`. Strict.
- [ ] `subroutines/run/network-comparison/04-design-system-uniqueness/` — read every site's `chosen-ds.json` slug, assert all distinct (cross-checked here for safety against Leaf 7's invariant).
- [ ] If `network_size < network_comparison_min_sites` (default `2`), emit `overall_status: skipped` with reason `INSUFFICIENT_SITES` and let the orchestrator handle the skipped state. No network halt for skipped state; the orchestrator decides.

### Workstream D — Output artifacts

- [ ] Schema file `data/audit-report.schema.json` defining the embedded JSON header in `audit-report.md` and the standalone `deploy-readiness.json`. Required fields: `_schema_version`, `audit_skill_version`, `_lighthouse_version`, `_exiftool_version`, `_tokenizer_version`, `_sentence_segmenter_version`, `embedding_model_id`, `embedding_provider`, `embedding_fixture_hash`, `audit_run_id` (sha256-derived), `audit_input_hash`, `site_id`, `network_id`, `mode`, `checks: [{ id, name, status: pass|fail, severity, details, evidence_paths }]`, `overall_status: pass|fail`. NO wall-clock timestamp inside this artifact.
- [ ] Schema file `data/network-comparison.schema.json`. Required fields: `_schema_version`, `audit_run_id`, `network_id`, `pairwise: [{ site_a, site_b, semantic_score, structural_score, jaccard_score, decisions: [...] }]`, `overall_status: pass|fail`, `failed_pairs: [...]`. NO wall-clock timestamp.
- [ ] Schema file `data/per-site-comparison-payload.schema.json`. Required fields: `_schema_version`, `site_id`, `audit_run_id`, `source_artifact_hashes: { dist_tree_hash, image_manifest_hash, anonymizer_summary_hash, link_plan_hash, persona_hash }`, `paragraph_embeddings: [{ page_slug, vector (fixed-precision normalized), vector_sha256 }]`, `structural_digests: [{ page_slug, hash }]`, `url_slugs: [...]`, `archetype`, `voice_seed`, `design_system_slug`.
- [ ] Per-site `08-audit/audit-report.md` Markdown template with sections: Header (skill+lighthouse+exiftool+tokenizer+segmenter+embedding versions + provider + fixture hash + audit_run_id + audit_input_hash), Per-Check Results (one heading per Quality Gate), Failed Checks Summary, Evidence Paths, Resume Hints. The Markdown body may carry a single explicitly-non-deterministic `audit_started_at` field — recorded but excluded from the byte-identical acceptance criterion.
- [ ] Per-site `08-audit/deploy-readiness.json` written from the embedded JSON header. Orchestrator polls this. Byte-identical for identical inputs.
- [ ] Network-level `09-network/network-comparison.json`. Byte-identical for identical inputs.
- [ ] Network-level `09-network/network-deploy-readiness.json` (aggregate of every site's `deploy-readiness.json` + the comparison result). Orchestrator polls this. Byte-identical for identical inputs.
- [ ] Network ledger event (append-only, owned by the orchestrator's ledger surface): contains the wall-clock ISO timestamp, the `audit_run_id`, the per-site + network statuses, the failed-check summary, the tool version recordings, and a sequence number. The sequence number is what differentiates failed-output directories: `08-audit.failed.event-<N>/`.

### Workstream E — Network config additions (coordinate with Leaf 1)

- [ ] Add to `pbn-network-config.schema.json`: `cross_site_semantic_similarity_threshold` (number, range 0–1).
- [ ] Add: `url_slug_jaccard_threshold` (number, range 0–1).
- [ ] Add: `dom_structural_similarity_threshold` (number, range 0–1).
- [ ] Add: `banned_word_threshold_per_1k_words` (number, default 0.5).
- [ ] Add: `sentence_length_variance_min` and `sentence_length_variance_max` (numbers, units = coefficient of variation).
- [ ] Add: `lighthouse_floors` (object: `{ performance, seo, accessibility, best_practices }`, each integer 0–100).
- [ ] Add: `lighthouse_sample_size_per_site` (integer, default 5).
- [ ] Add: `sitemap_lastmod_band_days_min` (integer, default 30 per seed).
- [ ] Add: `sitemap_lastmod_band_days_max` (integer, default 90 per seed).
- [ ] Add: `dilutor_liveness_concurrency` (integer, default 4).
- [ ] Add: `network_comparison_min_sites` (integer, default 2 — mathematical floor only).
- [ ] Add: `embedding_model_id` (string).
- [ ] Add: `embedding_provider` (enum: `cf-workers-ai` (default) | `local-sentence-transformers` | `openai`).
- [ ] Cross-leaf write-up: open a coordination addendum in Leaf 1's planning (sync the 13 schema additions); flag in Leaves 2, 4, 8 that thresholds are inherited from this skill.
- [ ] Explicitly NOT added in v1 (deferred): `dilutor_liveness_max_age_seconds`, `dilutor_liveness_failure_mode`, `banned_word_overrides_path`. Document deferral in the quickref's "future improvements" section.

### Workstream F — Verification & integrity

- [ ] `subroutines/verify/preflight/` — checks: browser-core installed; Lighthouse CLI `>= 11.0.0 < 13.0.0`; ExifTool `>= 12.0`; `node-html-parser` 6.x; `sentence-splitter` 4.x; embedding provider reachable (HTTP probe for cf-workers-ai/openai, model-load probe for local-sentence-transformers); embedding-fixture re-embed and hash compare against `data/embedding-fixture.json`; every threshold in `pbn-network-config.json` is non-placeholder (halt with `THRESHOLDS_NOT_CALIBRATED` if any equals `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`); per-site input-adjacency check (resolve every input file every check needs, list every missing one at once with `MISSING_INPUTS`). Halts before any audit work begins on any failure.
- [ ] `subroutines/verify/post-audit/` — asserts `deploy-readiness.json` is well-formed against schema; asserts the network ledger received the audit run event; asserts the per-site payload schema validates; asserts byte-identical-acceptance-applicable artifacts are byte-identical when re-audited against unchanged inputs (dev-time invariant check, not a runtime gate).
- [ ] Halt-on-failure renames the failed audit's output to `08-audit.failed.event-<N>/` (sequence number sourced from the ledger event) so resume runs don't conflict.
- [ ] Audit-skill version drift: on resume runs, halt with `AUDIT_SKILL_VERSION_DRIFT` if `_audit_skill_version` differs from `SKILL.md` version. The operator's correct response is a deliberate re-baseline run; there is no override flag.
- [ ] Embedding-fixture hash drift: on resume runs, halt with `EMBEDDING_PROVIDER_DRIFT` if the fixture re-embed produces a hash that differs from the recorded one — even when `embedding_provider` and `embedding_model_id` are unchanged. This catches silent provider retraining.

### Workstream G — Documentation

- [ ] `kit/quickref.md` covering: per-site invocation, network-comparison invocation, failure-trace lookup ("which sites + which pages caused the network halt"), threshold reference table, recommended calibration ranges (sentence variance `0.35`–`0.85`, banned-word `0.5/1k`, sitemap band `30`–`90` days), expected audit duration per network size (~5–10 min for a 10-site network with default sample), the threshold-calibration halt workflow, the embedding-provider override matrix, the "future improvements" deferral list (banned-word override path, dilutor freshness window, retention policy).
- [ ] Inline in `SKILL.md`: 10 Quality-Gate check IDs + a one-line description per check.

## Acceptance Criteria

- A site with the client link missing (any one configured placement absent) reliably fails check 01 and the per-site `deploy-readiness.json` reports `overall_status: fail`.
- A site whose dilutor URLs return 404 reliably fails check 02 with strict halt-on-any-404.
- A site whose body text contains "delve" 3 times in a 1k-word page reliably fails check 03 (assuming default `banned_word_threshold_per_1k_words = 0.5`) using the pinned tokenizer + segmenter.
- A site whose persona archetype is identical to a sibling site's, run through Leaf 2's persona generator with bypassed archetype-blacklist, reliably fails network-comparison check 01 (semantic similarity).
- A site whose `dist/` was built without Leaf 8's anonymizer pass reliably fails network-comparison check 02 (DOM structural similarity).
- A site whose `06-images/image-manifest.json` declares any slot without a conforming dropped raster at the declared path reliably fails check 07.
- A site whose Lighthouse performance score is below floor on any sampled page reliably fails check 08 (per-page halt; no site-averaging).
- A site whose configured `lighthouse_sample_size_per_site` is smaller than the design system's distinct page-kind count halts at preflight with `LIGHTHOUSE_SAMPLE_TOO_SMALL`.
- A site whose JSON-LD contains a `LocalBusiness` payload on a non-`fake_business` site reliably fails check 09.
- A site whose `sitemap.xml` lastmod entries cluster within 1 day reliably fails check 10.
- A 10-site network where one site fails any check halts the network at that site and the network-level `network-deploy-readiness.json` reports `overall_status: blocked`, `network_halt_reason` filled.
- A 10-site network where every site passes per-site, but two sites have pairwise structural similarity above `dom_structural_similarity_threshold`, halts the network at network-comparison and the failed-pair details appear in `network-comparison.json`.
- A 10-site network where one site is re-built between per-site audit and network-comparison halts with `STALE_PAYLOAD_DETECTED` naming the drifted site + which `source_artifact_hashes` subtree changed.
- A network where any threshold is at the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` placeholder halts at preflight with `THRESHOLDS_NOT_CALIBRATED` and lists every uncalibrated field.
- A network where the embedding-fixture re-embed produces a different hash than the recorded one halts at preflight with `EMBEDDING_PROVIDER_DRIFT`, even when `embedding_provider` and `embedding_model_id` are unchanged.
- A site missing any required input file (e.g., Leaf 6 image bootstrap not run) halts at preflight with `MISSING_INPUTS` listing every missing file at once.
- Resume of a failed audit: re-running against the same inputs produces byte-identical `deploy-readiness.json`, `network-deploy-readiness.json`, `network-comparison.json`, and `per-site-comparison-payload.json`. The Markdown `audit-report.md`'s `audit_started_at` field is explicitly excluded from byte-identical acceptance.
- A 1-site network skips network-comparison with `INSUFFICIENT_SITES` (`network_comparison_min_sites = 2` default) and the orchestrator decides whether to proceed.

## Done Means

- Implementation phase has authored `.spec/orchestrator/handoffs/test-audit-pbn-network.json` as a valid `handoff-v1` object.
- `meta-create-skill` has been spawned via Task subagent against that handoff and the generated scaffold has been verified before any enrichment edit.
- New skill folder + generated `SKILL.md` + 17 generated subroutine folders + enrichment edits (TypeScript check bodies, schemas, data files, fixtures, test harness, quickref body) committed.
- Schema files for the three artifact types committed and reference-able from external tooling.
- `pbn-network-config.schema.json` extended with the 13 threshold + tool-version + sample-size + embedding-provider fields; Leaf 1's brief flagged with the coordination ask; the three deferred fields explicitly NOT added with the deferral documented.
- Operator quickref documents the per-site and network-comparison invocations + the failure-trace lookup + the threshold reference table + the embedding-provider override matrix + the deferred-fields "future improvements" list.
- All acceptance criteria pass via deliberately-broken fixture sites (one per check, plus the deterministic-resume + stale-payload + threshold-calibration + embedding-drift + missing-inputs + sample-too-small fixtures).
- Cross-leaf flags filed: Leaves 2, 4, 8 told their thresholds are now read from `pbn-network-config.json`; Leaf 17 (orchestrator) told to gate network deploy on `network-deploy-readiness.json` and to handle the `INSUFFICIENT_SITES` skipped state; Leaf 13 (status report) told to render `08-audit/audit-report.md` excerpts in the operator-facing HTML; Leaf 1 told to absorb the 13 schema additions.
- `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` pass after meta-generation and again after enrichment.

## Addendum Log

- 2026-05-05: Leaf 6 coordination applied. Replaced stale `06-images/manifest.json` references with producer-owned `06-images/image-manifest.json`; removed the nonexistent `state == "fully-populated"` dependency and clarified that Leaf 9 verifies completeness by resolving each manifest slot's declared raster drop path and checking the dropped file.
- 2026-05-06: Planning synthesis applied after both consultants wrote independent positions, full rebuttal addendums, and user-authorized rebuttal-of-rebuttal addendums. Convergence on every architectural decision; one open fork (D1 embedding provider default) closed by synthesis on framework-fit reasoning. Brief rewritten as one coherent decision document; previous "open decisions" list collapsed into the Decision section since every decision is now closed (calibration values become operator-set network-config fields, not planning-phase decisions). All v1 strictness narrative absorbed into Findings + Detailed Checklist + Acceptance Criteria. The three deferred fields (banned-word override, dilutor freshness window, retention policy) recorded as explicit "not added in v1" entries in Workstream E with deferral documented.
