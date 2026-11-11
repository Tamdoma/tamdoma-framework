---
name: repair-display
parent_skill: write-satellite-content
inputs:
  required:
  - key: path
    type: path
    description: The site's 04-content/home-display.json file this unit rewrites.
  - key: spec_path
    type: path
    description: Display repair brief written by verify; site_id, editorial_identity, supplied_facts, proper_noun_allowlist and provider_context, with remedies for every reported finding.
  - key: output_path
    type: path
    description: Output path the unit resolves to.
---

# Targeted Repair: Display

A repair unit whose `repair.kind` is `display`. The unit rewrites only the `home-display.json` at `path`; it writes no page body, evidence draft or other file.

`repair.items` lists every finding as `<code>: <detail>` strings naming the field (`headline` or `lines[n]`); resolve every item, then write the complete repaired file.

Per-code repair instructions arrive on the brief's remedies; the checks' details name the site and field.

The file's contract shape is `{schema_version: 1, headline: {text, claims}, lines: [{text, claims}]}` with at most three lines.

The display copy rule lives in `subroutines/shared/display-copy-rule.md`, included once in this context.

Write the repaired file to `path` and stop.
