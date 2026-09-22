---
name: banned-word-system-prompt
parent_skill: write-satellite-content
inputs:
  required:
  - key: persona_path
    type: path
    description: Path to 01-persona/persona.json.
  - key: sitemap_path
    type: path
    description: Path to the per-site sitemap.json.
  - key: link_plan_path
    type: path
    description: Path to 04-content/link-plan.json.
  - key: dilutors_path
    type: path
    description: Path to 04-content/dilutors.json.
  - key: layout_plan_path
    type: path
    description: Path to the design-system layout plan.
  - key: output_dir
    type: path
    path_class: workspace-artifact-root
    description: Path to the active site's 04-content directory.
  - key: network_config_path
    type: path
    description: Path to satellite-network-config.json.
  - key: banned_token_path
    type: path
    description: Path to the site or audit banned-token list.
  - key: universal_voice_bans_path
    type: path
    description: Path to universal voice bans.
  optional:
  - key: mode
    type: enum
    values:
    - per-site
    - dry-run-feasibility
    description: Defaults to per-site.
  - key: drift_acceptances
    type: array
    description: Structured per-axis drift acceptance records.
  - key: llm_provider
    type: enum
    values:
    - anthropic
    - replay
    description: Defaults to anthropic for production and replay for tests.
---

# Banned-Word System Prompt

## Purpose

Convert handoff-provided banned-token files into a deterministic system-prompt fragment.

## Procedure

1. Run `bun .claude/skills/write-satellite-content/scripts/banned-word-fragment.ts <banned_token_path> <universal_voice_bans_path>` and parse its stdout JSON as `{tokens, fragment}`.
2. `banned_token_path` is the tic-ban list shaped `{_schema_version, banned_tokens: string[], phrase_patterns: string[], phrase_repetition_threshold: number}`; only `banned_tokens` feeds the fragment.
3. `universal_voice_bans_path` is the universal voice-ban list shaped `{_schema_version, phrases: string[]}`; only `phrases` feeds the fragment.
4. A missing or unreadable file halts with `HALT: BANNED_WORD_LIST_NOT_FOUND: [<path>]`; a file missing its key, holding a non-`string[]` key, or holding unparseable JSON halts with `HALT: BANNED_WORD_LIST_INVALID: [<file>] ...`.
5. Pass `fragment` to the provider call as the banned-word system prompt and `tokens` to the paragraph scan.

## Output

Return the sorted token list and system-prompt fragment.
