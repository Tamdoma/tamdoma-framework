---
name: validation/network-paragraph-embedding-pairwise
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Compare semantic vectors across sites.
---

# Subroutine: validation/network-paragraph-embedding-pairwise

## Purpose

Halt a network when two sites are too semantically similar.

## Inputs

- Per-site comparison payloads
- `cross_site_semantic_similarity_threshold`

## Steps

1. Run `scripts/network-paragraph-embedding-pairwise.ts` with the handoff path.
2. Re-verify source artifact hashes.
3. Compute pairwise cosine similarity.

## Outputs

- Semantic pairwise decisions in `network-comparison.json`.

## Halt Conditions

- `STALE_PAYLOAD_DETECTED`
- `SEMANTIC_SIMILARITY_TOO_HIGH`
