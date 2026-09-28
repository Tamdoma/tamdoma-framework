---
name: validation/check-llm-tic
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate banned word frequency and sentence variance.
inputs:
  required:
  - key: site_root
    type: path
    description: Site artifact root.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/check-llm-tic

## Purpose

Catch obvious LLM prose footprints in built HTML text.

## Inputs

- `07-build/dist/**/*.html`
- `data/llm-tic-bans.json`
- `banned_word_threshold_per_1k_words`
- `sentence_length_variance_min`
- `sentence_length_variance_max`

## Steps

1. Run `scripts/check-llm-tic.ts` with the handoff path.
2. Count versioned banned terms per 1k words over the whole visible text.
3. Compute sentence-length coefficient of variation over terminated sentences in leaf prose-block segments only (`p`, `li`, headings, `td`/`th` table cells, `blockquote`, `figcaption`, `dt`/`dd`, `button`, and anchors inside `nav`/`header`/`footer`); unterminated tails never count.

## Outputs

- Text-quality evidence in the audit report.

## Halt Conditions

- `LLM_TIC_DETECTED`
- `SENTENCE_VARIANCE_OUT_OF_BOUNDS`
- `TOKENIZER_VERSION_MISMATCH`
