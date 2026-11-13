---
name: humanizer-validator
description: Shared text-reading library for markdown pages. Extracts the page body, splits paragraphs and sentences, and honors pv-skip markers. Consumed by test-verify scripts; not directly invoked as a production skill.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: low
tools: Read, Bash
output-type: log
workspace: testing
context: fork
allowed-tools: [Read, Bash]
---

# Humanizer Validator

## Purpose

This shared library reads markdown page text for other scripts. It does not judge or rewrite content. Its consumers are the `test-verify` scripts.

## Files

- `scripts/lib/markdown-body.ts` extracts the body between YAML frontmatter and `<!-- METADATA -->`.
- `scripts/lib/paragraph-splitter.ts` splits the body into paragraphs and sentences. It honors `<!-- pv-skip: <reason> -->` markers through `scripts/lib/skip-marker.ts`.
- `scripts/lib/skip-marker.ts` parses the skip marker on the standalone line before a paragraph.
- `scripts/lib/types.ts` holds the shared types and `ValidatorHalt`.
