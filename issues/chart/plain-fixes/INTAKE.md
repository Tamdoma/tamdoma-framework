# Intake: plain-fixes

## Scope
Owns #94 and #96. Two parallel leaves: browser-jsconfig, unit-spec-yaml. No fork.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#94
- GitHub: Tamdoma/tamdoma-framework#96
- Operator: 2026-09-28 "go seeds, make sure that the fixes aren't already in, and consolidate them properly."

## Source: Tamdoma/tamdoma-framework#94
# browser-core jsconfig.json is invalid JSON (missing comma before "lib")

Source: Tamdoma/tamdoma-framework#94
URL: https://github.com/Tamdoma/tamdoma-framework/issues/94

Unverified intake.

## Observation
`.claude/browser-core/jsconfig.json` is invalid JSON: a comma is missing after `"moduleResolution": "node"` (line 5), before `"lib"`. Bun prints a parse error for it whenever it runs with that directory as cwd, including inside hooks. The file has been this way since commit `8076cf546`.

## Location
`.claude/browser-core/jsconfig.json`.

## Reproduction
`cd .claude/browser-core && bun -e 1`

## Expected behavior
Valid JSON.

## Urgency
Low; noise in every hook run from that directory. No workaround needed.

## Source: Tamdoma/tamdoma-framework#96
# context-embed rule rejects every bare-YAML unit spec, so the units/* lane is unreachable

Source: Tamdoma/tamdoma-framework#96
URL: https://github.com/Tamdoma/tamdoma-framework/issues/96

Unverified intake.

## Observation
Every Skill invocation in the units/* execution lane is blocked with `context-embed-spec-unreachable`. The unit spec files that `write-content` prep (`subroutines/prep/extract-unit-specs.md`) emits are bare YAML (`[spec_output_path]/[unit_id].yaml`, no `---` fences), but `readUnitSpec` in the context-embed rule parses `unit_spec_path` with `extractFrontmatter`, which returns null without fences. Observed in the Flexadur consumer (specs such as `.spec/workspaces/website/context/writing/flexadur/unit-specs/about.yaml`, which begins `unit_id: "about"`). Still present in release 281a0cd6.

## Location
`.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`, `readUnitSpec()`; write-content unit execution lane.

## Reproduction
1. Run write-content prep so it emits unit specs as `.yaml`.
2. Invoke a unit writer with a handoff whose `unit_spec_path` points at one of those files.
3. The pretool hook blocks with `context-embed-spec-unreachable`. Happens for every unit spec.

## Expected behavior
The rule reads the spec files in the format the framework itself emits, and the units/* lane is reachable.

## Urgency
Blocks the whole per-unit content lane for every page. Workaround used locally: a patch that parses `.yaml`/`.yml` specs with `parseYamlObject` (overwritten by every framework update).

## Source: operator 2026-09-28
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

## Agent findings
- #94: `browser-core/jsconfig.json:5` lacks a comma. `bun -e 1` in that folder prints `Expected "," but found "lib"` at line 6 (A, B, C).
- #96: `rules/context-embed.ts:49-61` reads the unit spec through `extractFrontmatter`. `write-content/subroutines/prep/extract-unit-specs.md:44,288-289` emits bare YAML `[unit_id].yaml`. Reader and writer disagree (B, C).
