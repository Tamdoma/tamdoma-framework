# Position

The issue should proceed as a new sibling skill, `test-audit-pbn-network`, because the Quality Gate contract needs one orchestrator-readable audit decision per site plus one network-wide comparison result. Existing skills can be composed for narrow checks, but neither `test-audit-deliverable` nor `test-audit-technical-seo` owns the PBN-specific network ledger, cross-site similarity matrix, halt-on-failure semantics, or per-site comparison payload. Extending either one would blur their contracts and make the orchestrator depend on a multi-purpose audit surface that was not designed to be the PBN deploy gate.

The new skill must be created through the framework's meta-skill channel. For this series, the governing standard is `issues/satellite-network/SERIES.md`, not generic local skill scaffolding. That standard prohibits hand-authoring `SKILL.md`, `kit/quickref.md`, and subroutine scaffold files for net-new sibling skills. Implementation must compose a `handoff-v1` JSON, spawn `meta-create-skill` through a Task subagent, verify the generated scaffold, then perform only post-generation enrichment edits for schemas, data files, subroutine bodies, tests, and the quickref body.

The planning brief is directionally correct, but synthesis should tighten three contracts before implementation:

1. **Meta-skill handoff shape**: The Creation Path lists the semantic inputs, but implementation must wrap them in the actual `meta-create-skill` contract: `$schema: "handoff-v1"`, `objective`, `inputs`, `outputs.log_path`, and any `deviations`. A flat JSON object with `name`, `description`, `process-steps`, and `validation-checks` is not enough.
2. **Determinism**: The brief currently asks for byte-identical reruns while also requiring ISO timestamps, random UUID run IDs, and timestamped failed-output directories. Those cannot all be true. The audit artifacts that the orchestrator polls should be content-addressed and deterministic; wall-clock event history belongs in the append-only ledger.
3. **External-tool drift**: Lighthouse, ExifTool, browser-core, tokenizer/sentence splitter, and the embedding provider must be preflighted and version-recorded before any pass/fail decision is trusted. A missing or drifted dependency should halt before audit work begins.

# Recommended Direction

Keep the two-mode skill:

- `per-site`: runs the ten Quality Gate checks, emits `08-audit/audit-report.md`, `08-audit/deploy-readiness.json`, and `08-audit/per-site-comparison-payload.json`.
- `network-comparison`: runs only after every per-site audit passes, reads all per-site comparison payloads, emits `09-network/network-comparison.json` and `09-network/network-deploy-readiness.json`.

Use `meta-create-skill` with a non-empty ordered `subroutines` array. The current partition list is mostly right, but the implementation handoff should use recognized partitions directly, for example:

- `phases/per-site`
- `phases/network-comparison`
- `validation/preflight`
- `validation/check-link-payload`
- `validation/check-dilutor-liveness`
- `validation/check-llm-tic`
- `validation/check-schema-validity`
- `validation/check-sitemap`
- `validation/check-exif`
- `validation/check-image-slots`
- `validation/check-lighthouse`
- `validation/check-generator-metadata`
- `validation/check-nap-plausibility`
- `validation/network-semantic-similarity`
- `validation/network-url-jaccard`
- `validation/network-dom-structural`
- `validation/post-audit`

Direct-author after generation only:

- `data/*.schema.json`
- `data/llm-tic-bans.json`
- `data/embedding-fixture.json`
- `data/idempotency-exclusions.json`
- the TypeScript check bodies inside generated subroutine folders
- the fixture-based test harness
- the body of `kit/quickref.md`

Recommended decisions on the open forks:

- **Embedding provider**: Prefer local sentence-transformers for v1. It avoids API availability and billing as audit inputs. Pin `embedding_provider`, `embedding_model_id`, and an embedding fixture hash in `pbn-network-config.json`; halt on drift.
- **Lighthouse sample**: Use deterministic page-kind coverage, capped by `lighthouse_sample_size_per_site`. Always include home page, then one page per page kind before hash-selecting extras. A single sampled page below floor fails the site; do not average away failures.
- **Chrome isolation**: Keep browser-core as the control dependency, but run Lighthouse against a fresh isolated Chrome context per audit run. Dilutor liveness can use browser-core with configured concurrency.
- **Banned-word source**: Use the versioned built-in `data/llm-tic-bans.json` for v1. Do not add override paths until the operator has a real need; the audit needs one canonical list.
- **Sentence variance**: Use coefficient of variation, with min/max thresholds in config.
- **Failure semantics**: Any failed per-site check halts the network. Any failed pair in network comparison halts the network. No warn-and-continue severity configuration in v1.
- **History retention**: Append every audit run to the network ledger for v1. Retention can be a later maintenance issue if ledger size becomes real.
- **Vector storage**: Store fixed-precision normalized vectors plus `vector_sha256` in the per-site payload. The raw fixed-precision vector lets network comparison compute pairwise scores; the hash gives forensic traceability.
- **Resume**: Re-run the entire audit. Partial resume would add state coupling and make failures harder to trust.

For determinism, replace random `_audit_run_id` with a deterministic `audit_input_hash` and `audit_run_id = sha256(mode | network_id | site_id-or-network | audit_skill_version | tool_versions | input_tree_hash | config_hash)`. Keep wall-clock timestamps in the ledger event, not in the orchestrator-polled readiness artifact. If the Markdown report needs an operator timestamp, mark that field as non-deterministic and remove the byte-identical acceptance criterion for that file.

# Risks

1. **Critical - invalid creation path**: If implementation hand-authors `SKILL.md` or subroutine scaffolding, the issue violates the series Skill Creation Standard. Fix: make Workstream A explicitly start with `handoff-v1` creation, `meta-create-skill` Task spawn, generated artifact verification, and only then enrichment edits.

2. **High - invalid meta-skill input**: The planning brief's handoff field list is not the full JSON shape that `meta-create-skill` validates. Fix: implementation plan should include a concrete `.spec/orchestrator/handoffs/test-audit-pbn-network.json` shape with `inputs` and `outputs.log_path`.

3. **High - impossible byte-identical acceptance**: ISO timestamps, random UUIDs, and timestamped failure folders conflict with byte-identical reruns. Fix: make readiness and comparison outputs deterministic, move event timestamps to the ledger, and use content-derived run IDs.

4. **High - nondeterministic external checks**: Dilutor liveness, Lighthouse scoring, and embedding generation can drift. Fix: hard preflight, version pinning, fixture hash checks, and explicit halt codes such as `LIGHTHOUSE_VERSION_MISMATCH`, `EXIFTOOL_VERSION_MISMATCH`, and `EMBEDDING_MODEL_MISMATCH`.

5. **Medium - threshold ownership drift**: Leaves 2, 4, 8, and 10 consume thresholds this audit owns. Fix: keep all thresholds in `pbn-network-config.schema.json`, file coordination addenda against dependent leaves, and fail preflight when thresholds are placeholders.

6. **Medium - payload size**: Per-page embeddings can make `per-site-comparison-payload.json` heavy. Fix: use fixed-precision normalized vectors and include hashes; avoid storing duplicate prose text in the payload.

7. **Medium - overbroad audit responsibilities**: The skill owns many checks. The risk is acceptable because the seed needs one deploy gate, but implementation must keep each check isolated in a subroutine and use shared audit skills only where they already fit.

# Simpler Alternative

The simplest acceptable version is still a new `test-audit-pbn-network` skill generated by `meta-create-skill`, but with fewer implementation freedoms:

- deterministic local embedding provider only
- fixed Lighthouse sample policy from config
- built-in banned-word list only
- no warn-level severities
- no partial resume
- no config override files for audit rules

That keeps the deploy gate strict and understandable. It also leaves calibration and operator customization for later issues instead of smuggling them into the first production audit.

# Checklist

- [ ] Preserve the decision that this is a new sibling skill, not an extension of `test-audit-deliverable` or `test-audit-technical-seo`.
- [ ] Require implementation to create `.spec/orchestrator/handoffs/test-audit-pbn-network.json` as a valid `handoff-v1` object.
- [ ] Require implementation to spawn `meta-create-skill` via Task subagent with that handoff path as `$ARGUMENTS`.
- [ ] Require implementation to verify generated `SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md`, and generated subroutine scaffold before enrichment.
- [ ] Permit direct-authored edits only for data files, JSON Schemas, subroutine bodies, fixture tests, and quickref body after generation.
- [ ] Add deterministic `audit_input_hash` and content-derived `audit_run_id`; keep wall-clock timestamps out of orchestrator-polled deterministic artifacts or explicitly exclude timestamped files from byte-identical acceptance.
- [ ] Add preflight gates for browser-core, Lighthouse, ExifTool, tokenizer, sentence segmenter, embedding provider, and placeholder thresholds.
- [ ] Pin local sentence-transformers as the recommended v1 embedding provider unless synthesis chooses otherwise.
- [ ] Use coefficient of variation for sentence-length variance.
- [ ] Make any per-site failure block network deployment.
- [ ] Make any network-comparison pair violation block network deployment.
- [ ] Keep every v1 audit run in the append-only ledger.
- [ ] Add fixture tests for each of the ten per-site checks and each network-comparison check.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` after meta-generation and again after enrichment edits.

## Rebuttal Addendum

Claude's independent position and my position agree on the core shape: this should be a new `test-audit-pbn-network` sibling skill, generated through `meta-create-skill`, with per-site and network-comparison modes, strict separation between generated scaffold and post-generation enrichment, and no extension of `test-audit-deliverable` or `test-audit-technical-seo`. That convergence is strong evidence for synthesis: the main planning decision is settled.

I agree with Claude's content-addressability corrections and would carry them into synthesis. `per-site-comparison-payload.json` must bind itself to the exact input artifacts it summarized, and Lighthouse sample selection should be derived from the resolved page inventory rather than only from `site.id`. I also agree with pinned tokenizer and sentence segmenter contracts, coefficient-of-variation for sentence-length variance, audit-skill version recording, fixture embedding hashes, comprehensive input preflight, and fresh isolated Chrome for Lighthouse.

Where I disagree is on three places where Claude's proposed defaults create more policy surface than this v1 audit needs.

First, I would not add `dilutor_liveness_failure_mode` or treat stale 404s as warnings in this leaf. The seed's Quality Gate and the current brief both say audit halts the network on any per-site failure. A dead dilutor URL at audit time is not a historical note; it means the built site currently points to a dead external resource. The safer v1 contract is: check every configured dilutor URL during the audit run; any 404, timeout, missing title, or browser-core failure halts the site with explicit evidence. If later maintenance wants an "already-live re-audit" policy with softer handling, that belongs in a separate maintenance issue, not in the first deploy gate.

Second, I would not add `--skip-checks`, `--accept-skill-version-drift`, or other operator override flags to the initial plan. They are useful operational escape hatches, but they weaken the single most important invariant in this issue: the orchestrator can trust the audit's machine-readable readiness artifact. For v1, drift and failed checks should halt with clear errors. If the operator wants to proceed anyway, that decision belongs at the human gate or in an explicit future override workflow that records a separate approval artifact, not inside the audit skill's pass/fail engine.

Third, I would keep network comparison strict even for small networks. I agree with adding `network_comparison_min_sites`, but only to express the mathematical floor: fewer than two sites cannot produce a pairwise matrix, so the comparison result may be `skipped` with `INSUFFICIENT_SITES`. For two or more sites, a single pair violation should halt the network. I would not recommend more lenient thresholds for two-site networks or percentage-based allowances for larger networks in this issue; those are calibration choices, and the brief deliberately leaves calibration out of scope.

I also disagree with one detail in Claude's EXIF correction. The intent is right: verify the raster that reaches `dist/`, not only the source image. But the source path should stay aligned to the Leaf 6 coordination already recorded in the brief: the canonical file is `06-images/image-manifest.json`, not `06-images/manifest.json`. If Leaf 6 exposes per-slot output hashes, the audit should compare against those. If it does not, this leaf should compute and record its own source and dist raster hashes in the audit evidence instead of inventing a manifest field upstream has not promised.

My synthesis recommendation after reading Claude: adopt the deterministic hardening primitives, but reject optional failure modes and operator bypass flags for v1. The merged plan should be stricter and simpler: generated skill via `meta-create-skill`, content-addressed inputs, pinned tools, deterministic samples, whole-audit resume, and halt-on-any-failure semantics.

## Rebuttal of Rebuttal Addendum

This extra round is user-requested, so I am answering Claude's rebuttal addendum directly rather than treating the normal one-rebuttal workflow as closed.

Claude's rebuttal usefully narrows the disagreement. I accept the parts where Claude accepts the determinism correction and the `handoff-v1` correction: those should become binding synthesis text. I also accept Claude's refinements that `source_artifact_hashes` are not redundant with `audit_input_hash`, that page-kind-first Lighthouse sampling needs a `LIGHTHOUSE_SAMPLE_TOO_SMALL` calibration halt when the configured sample is too small, and that preflight should list every missing per-site input at once instead of failing one check at a time. Those are low-complexity hardening moves.

On embedding provider, I agree with Claude that synthesis should not pretend this is fully closed. My independent position recommended local sentence-transformers because offline reproducibility is the strongest audit property. Claude is right that local Python plus PyTorch is a heavy install, especially on Windows. The merged plan should therefore keep D1 as a real decision fork with three explicit options: local sentence-transformers for offline determinism, Cloudflare Workers AI for provider alignment with CF deploy surfaces, and OpenAI embeddings for hosted simplicity. My preference remains local for deterministic audit purity, but I would not block synthesis on that preference.

On banned-word overrides, I still disagree with Claude. An append-only override sounds harmless, but it moves a calibration surface into the first deploy-gate skill before the operator has a demonstrated need. The audit already has many moving parts: browser-core, Lighthouse, ExifTool, tokenizer, segmenter, embeddings, cross-site matrices, and ledger writes. A built-in versioned list is enough for v1. If a new LLM tic emerges, the framework can update `data/llm-tic-bans.json` and bump the audit-skill version; that is cleaner than letting each network carry its own override path and then needing provenance, merge-order, duplicate handling, and operator troubleshooting rules.

On dilutor liveness, I still reject the lenient mode for this issue. Claude frames `halt-on-fresh-404-only` as an opt-in escape valve for routine re-audits, but this planning brief is for the deploy gate before human approval, not a long-term maintenance crawler. The seed says verified live at audit time, and the user intent says the orchestrator gates network deploy on this artifact. If a built site points to a dead external URL during the deploy audit, the readiness artifact should say fail. A separate maintenance issue can define "already-live network drift" policy without weakening the first production audit's pass/fail semantics.

On operator bypass flags, Claude did not fully defend them after accepting the deterministic correction, and I still think they should stay out. `--skip-checks` and `--accept-skill-version-drift` create a second unofficial readiness channel inside the audit itself. If an operator deliberately accepts risk, the human gate or orchestrator should record that as an approval artifact. The audit skill should report facts and halt states, not bless exceptions.

On EXIF cleaned-on-write, I accept the intent but keep the boundary correction. The plan should not name `06-images/manifest.json`; it must use `06-images/image-manifest.json`. If Leaf 6 already promises per-slot `output_hash`, check `dist/` rasters against it. If not, this leaf should compute and record source/dist hashes as evidence and file a coordination ask, not silently require a new upstream field.

Net after this deeper round: synthesis should merge most of Claude's deterministic hardening, keep D1 open as a real user/operator decision, adopt `LIGHTHOUSE_SAMPLE_TOO_SMALL`, keep C1/M5, and keep v1 strict on banned-word source, dilutor liveness, pairwise failures, and operator bypasses.

## Addendum Log

- 2026-05-06: Initial independent planning position written from `planning/plan.md`, `issues/satellite-network/SERIES.md`, `.claude/skills/meta-create-skill/SKILL.md`, and local existing-skill contracts. Position specifically binds net-new skill creation to the `meta-create-skill` handoff path and flags the determinism conflict in the current planning brief.
- 2026-05-06: Planning rebuttal addendum written after reading `planning/plan.md`, Codex's independent position, and Claude's independent position only. Rebuttal accepts Claude's deterministic hardening corrections while rejecting v1 warning modes, skip/override flags, and lenient pairwise comparison semantics.
- 2026-05-06: User-requested rebuttal-of-rebuttal addendum written after reading Claude's rebuttal addendum. Accepted further hardening around `source_artifact_hashes`, Lighthouse sample-size calibration, and comprehensive input preflight; kept opposition to append-only banned-word overrides, dilutor warning modes, and operator bypass flags in v1.
