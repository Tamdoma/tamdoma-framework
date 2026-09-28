# Brief: unit-spec-yaml

## What
`readUnitSpec` in the context-embed rule parses a `.yaml` or `.yml` unit spec as YAML, the format `write-content` prep emits. A units/* dispatch with such a spec passes the rule.

## Why
`rules/context-embed.ts:49-61` reads `unit_spec_path` through `extractFrontmatter`, which needs `---` fences. `write-content/subroutines/prep/extract-unit-specs.md:44,288-289` writes bare YAML `[unit_id].yaml`. Every units/* dispatch is blocked by the context-embed rule (#96).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. A `.yaml` or `.yml` `unit_spec_path` is parsed as a YAML document at the boundary. Fenced frontmatter parsing stays only for a producer that actually emits it, found by grep and named in the report, otherwise it is removed.
2. A hook test dispatches a unit writer with a bare YAML spec copied from the prep contract and passes context-embed. Negative cases: malformed YAML blocks with a named error, a missing spec file still blocks `context-embed-spec-unreadable` (`context-embed.ts:124-129`). (B)
3. Hook tests pass and the report records the command and exit code.
4. The configured `checks` commands from `issues/config.yaml` pass.
