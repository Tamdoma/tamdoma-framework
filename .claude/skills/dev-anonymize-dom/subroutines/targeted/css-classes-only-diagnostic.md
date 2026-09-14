---
name: targeted/css-classes-only-diagnostic
parent_skill: dev-anonymize-dom
version: "1.0.0"
description: Run the deterministic CSS class hashing pass in isolation.
inputs:
  required:
  - key: dist_path
    type: path
    path_class: workspace-artifact-root
    description: Built dist directory to anonymize.
  - key: site_seed
    type: string
    description: Deterministic per-site seed.
  - key: network_config_path
    type: path
    description: Network anonymization configuration.
---

# Subroutine: targeted/css-classes-only-diagnostic

## Purpose

Diagnose class-name mapping before running the full asset pipeline. This target is for local inspection of class coverage and safe JS class API handling.

## Procedure

1. Load the parent handoff and validate the network config.
2. Run `scripts/hash-css-classes.ts` against `dist_path`, `site_seed`, and config.
3. Emit `07-build/class-name-map.json` only when `reversibility_map_emit` is true.
4. Halt with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` on non-literal class APIs or unknown class construction.

## Output

- Rewritten CSS, HTML/SVG `class=""`, SVG `<style>`, and safe JS class API literals.
- Optional diagnostic class map marked `DO NOT DEPLOY`.
