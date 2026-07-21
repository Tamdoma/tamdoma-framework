# Seeded Issue

## User Intent Snapshot

An operator ran a satellite-network (PBN) build to its single human checkpoint,
the `network-human-gate`, expecting the network-comparison audit to tell them
whether the sites look like a duplicated network. The audit halted the gate with
a duplicate-content failure. The operator wants the blocking metric to actually
measure the thing it names — or, if it cannot, to not hold the gate shut on a
signal it never computed.

## Observed Symptom

The `network-comparison` audit halts with `NETWORK_COMPARISON_FAILED` /
`overall_status: blocked` on a topically-coherent network. Every cross-site pair
fails the `paragraph_embedding_cosine` metric with values clustered at
`0.996`–`0.9999` against a `0.98` threshold, while the three metrics that
actually measure cross-site footprint pass on every pair by wide margins:
`dom_structural_similarity` = `0.000`, `design_system_uniqueness` = `0`,
`url_slug_jaccard` in the `0.07`–`0.35` band.

The failing metric is presented as a semantic embedding comparison. The audit
config exposes `embedding_provider` and `embedding_model_id` naming real models
(`sentence-transformers/all-MiniLM-L6-v2`, `cf-workers-ai` `bge-base`, `openai`
`text-embedding-3-small`), and the per-site readiness records carry
`embedding_provider` / `embedding_model_id` / `embedding_fixture_hash` fields, so
the artifact presents as if embeddings were computed.

They were not. The pairwise vector for every page is built by a lexical
statistic — a normalized 4-tuple of `[word_count, unique_word_count,
avg_word_length, sentence_count]`. No embedding model is loaded for any provider.
The `embedding_provider`/`embedding_model_id` config is consumed only to compute
a preflight fixture drift-hash; for the local provider that hash is a plain
`sha256("provider|model|fixtureString")`, and for the remote providers it hashes
one fixed fixture string, never page content. The four numbers per page are
near-collinear across any set of same-topic pages, so their centroids land at
cosine ~1.0 and the metric fails 100% of pairs regardless of real content
distinctness.

## Expected Behavior

A blocking network-comparison metric named `paragraph_embedding_cosine` either:

- computes paragraph embeddings from the configured `embedding_provider` /
  `embedding_model_id` over actual page content, so its cosine score reflects
  semantic similarity; or
- is not treated as a gate-blocking metric while it is wired to a lexical proxy
  that cannot discriminate semantic content.

Either way, a network whose real anti-footprint signals (DOM structure, URL
architecture, design-system assignment) are all clean must not be hard-blocked
at the human gate by a metric that measured none of those and no semantics
either.

## Violated Intent

The network-comparison audit exists to catch cross-site content duplication
before a network deploys — the one failure mode that gets a satellite network
deindexed. The `paragraph_embedding_cosine` metric is the sole content-level
check among the four pairwise metrics; the other three are structural. By wiring
the content check to a word-count proxy decoupled from the advertised embedding
provider, the audit contributes zero real content signal while owning a hard
gate-blocking veto. It simultaneously fails safe in the wrong direction (blocks
clean networks) and provides false assurance (a network with genuinely
duplicated prose but varied length statistics would pass it just as easily).

## Why This Is Systemic

This is not a mis-tuned threshold or a bad input on one network. The defect is
in the shared audit engine's payload construction: the function that builds every
site's comparison payload calls the lexical statistic to populate a field typed
and named as an embedding vector, and the preflight provider/model/fixture
machinery is decorative relative to the comparison math. Any network that
reaches the `network-human-gate` with coherent single-topic content will
false-fail identically. The gate resolver hard-requires `overall_status: pass`
with no acknowledged-override path, so the false failure is terminal: the
blueprint cannot advance past its only checkpoint without either editing the
audit engine or forging the verdict artifact.

It is the mirror image of an already-seeded class of audit-soundness defects
(a payload check that false-passed): here a payload check structurally
false-fails.

## Broken Systemic Contract

A gate-blocking audit metric must measure the property it is named and
configured for. Specifically: when a metric is named `paragraph_embedding_cosine`
and the config surface exposes a selectable embedding provider and model, the
blocking comparison must be a function of embeddings produced by that provider
and model over the audited content. The engine breaks this by substituting a
content-independent-of-provider lexical proxy for the embedding while retaining
the metric's blocking authority and its embedding-shaped provenance fields.

## Scope Of The Problem

- The payload-construction path that assigns a lexical 4-tuple to the
  per-page embedding vector, and the pairwise comparison that treats those
  tuples as embeddings.
- The preflight provider/model/fixture drift-gate whose selected provider never
  reaches the comparison, making `embedding_provider` / `embedding_model_id`
  false-advertised config knobs.
- The gate-blocking classification of `paragraph_embedding_cosine` within the
  network-comparison overall-status rollup and the human-gate resolver that
  consumes it.

Out of scope: the three structural metrics (`dom_structural_similarity`,
`url_slug_jaccard`, `design_system_uniqueness`), which are sound; and remediation
of any one consumer network's artifacts.

## Recommended Direction

Two coherent resolutions; the issue's planning pass should choose and may
sequence them:

1. **Make the metric honest by computing real embeddings.** Route
   `paragraph_embedding_cosine` through the configured `embedding_provider` /
   `embedding_model_id`, embedding actual page paragraphs, and store real vectors
   in the payload. This makes the metric measure semantics and justifies its
   blocking authority. Cost: real inference (local model weights or a remote
   provider call with credentials and content egress) and a payload/version bump
   that re-audits sites.

2. **Stop blocking the gate on a proxy that cannot measure semantics.** Until
   real embeddings are wired, classify `paragraph_embedding_cosine` as
   advisory/non-blocking (reported, not gating), or gate it to block only when a
   real embedding provider is configured and reachable — so the human gate blocks
   on the sound structural metrics plus a genuine semantic check when available,
   and never on the lexical proxy alone. This must not be implemented as raising
   the similarity threshold to swallow the proxy's scores, which would leave the
   metric permanently meaningless and hide real duplication.

The durable fix is (1); (2) is the correct interim so a coherent-topic network is
not falsely gate-blocked while (1) lands. Neither resolution should be expressed
as a per-network threshold override.

## Acceptance Criteria

- A network whose `paragraph_embedding_cosine` scores derive from a lexical proxy
  cannot, on that basis alone, drive `overall_status` to `blocked` at the
  `network-human-gate`.
- When an embedding provider/model is configured, the metric's blocking score is
  demonstrably a function of embeddings produced by that provider over page
  content (verifiable by content-sensitivity: two genuinely distinct same-topic
  corpora score materially below two near-duplicate corpora).
- The `embedding_provider` / `embedding_model_id` config fields either influence
  the comparison or are removed/renamed so they no longer advertise unused
  capability.
- A network with clean structural metrics and genuinely distinct content reaches
  `overall_status: pass` without artifact hand-editing or threshold inflation.
- Regression coverage asserts the metric fails on near-duplicate content and
  passes on distinct content, so a future silent revert to the proxy is caught.

## Constraints And Exclusions

- Do not fix this by raising `cross_site_semantic_similarity_threshold` in any
  config; that masks the defect network-wide and defeats duplicate detection.
- Do not resolve the gate by editing `overall_status` in a readiness artifact;
  that forges the audit verdict.
- Leave the three sound structural metrics unchanged.
- Any local unblock applied to a specific consumer network is remediation, not
  part of this systemic fix, and must be tracked separately.
- Framework-owned surface: the fix belongs upstream in the audit engine, or a
  local edit will be overwritten on the next `admin-factory-update`.

## Sanitized Evidence Summary

- On a 10-site single-topic (plumbing) satellite network, the network-comparison
  artifact recorded all 45 cross-site pairs failing `paragraph_embedding_cosine`
  at `0.996`–`0.9999` against a `0.98` threshold, while all 45 pairs passed
  `dom_structural_similarity` (`0.000`), `design_system_uniqueness` (`0`), and
  `url_slug_jaccard` (`0.07`–`0.35`). Overall status: `blocked`, halt
  `NETWORK_COMPARISON_FAILED`.
- The audit engine's payload builder assigns each page's embedding vector the
  value of a lexical 4-tuple `[word_count, unique_word_count, avg_word_length,
  sentence_count]`, L2-normalized; the pairwise semantic comparison cosines the
  centroids of those tuples.
- The configured embedding provider/model reaches only a preflight fixture
  drift-hash, never the pairwise comparison; the local provider's "embedding"
  hash is `sha256("provider|model|fixtureString")` with no model loaded.
- The human-gate resolver hard-requires `overall_status: pass`, so the
  false-fail is terminal for the blueprint's only checkpoint.

## Grounding Anchors

- `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`
- `.claude/skills/test-audit-pbn-network/scripts/provider-embedding-hash.ts`
- `.claude/skills/test-audit-pbn-network/scripts/network-paragraph-embedding-pairwise.ts`
- `pbn-network-config.json`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- The audit config schema and the reference index present `embedding_provider` /
  `embedding_model_id` as selecting the model used for the semantic
  network-comparison check. The live audit engine never uses either value in the
  comparison — the pairwise vectors are a provider-independent lexical statistic,
  and the config values only feed a preflight fixture drift-hash. The advertised
  capability (selectable embedding model for semantic duplicate detection) is not
  honored by the code.
