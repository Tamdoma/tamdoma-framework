---
# TEMPLATE INSTRUCTIONS:
# 1. Replace all [BRACKETED] values
# 2. Delete these instruction comments after filling
_schema_version: "2.0.2"
name: [prefix]-[agent-name]   # lowercase, hyphenated
description: |
  [Semantic description optimized for ColBERT token-level matching. Write 2-4 sentences (40-80 words) with specific domain examples and clear deliverables.]
tools: Read, Write, Glob, Grep
model: claude-opus-4-8
effort: low
---

# [Agent Name]

## Overview

[2-3 sentences: what domain this agent covers and what kinds of work it coordinates.]

## First Principles

- [Principle 1: WHY-level guidance]
- [Principle 2]
- [Principle 3]

## Skills

List the skills this agent can use:

- `[prefix]-[skill-1]`
- `[prefix]-[skill-2]`

## Learned Rules

Start empty. Add distilled, durable principles from user corrections.
