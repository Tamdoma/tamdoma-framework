---
name: validation/post-render
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Parse rendered HTML and enforce no-JS/no-external-resource rules.
---

# Subroutine: validation/post-render

## Purpose

Reject unsafe or structurally incomplete HTML before the report is written.

## Inputs

- Assembled HTML

## Steps

1. Run `scripts/post-render.ts` with the rendered HTML input.
2. Parse with `parse5`.
3. Verify required report sections exist.
4. Reject forbidden elements, inline handlers, JavaScript URLs, and external resources.

## Outputs

- Post-render validation evidence

## Halt Conditions

- `STATUS_HTML_MISSING_SECTION`
- `STATUS_HTML_FORBIDDEN_ELEMENT`
- `STATUS_HTML_FORBIDDEN_ATTRIBUTE`
- `STATUS_HTML_EXTERNAL_RESOURCE`
