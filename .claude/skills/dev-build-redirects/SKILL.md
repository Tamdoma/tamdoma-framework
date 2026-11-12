---
name: dev-build-redirects
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Produces a reviewed, deterministic redirect map for an Astro website from a crawled prior-URL inventory, agent-drafted mapping decisions, and assembled file-based routes. It proposes and freezes complete classifications, then emits a Cloudflare-compatible public/_redirects file without running any build command or sharing generation logic with the independent continuity verifier.
model: claude-opus-5-5
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: development
lane: script
argument-hint: "[handoff-json-path]"
argument-kind: handoff
produces:
  - key: mapping-decisions
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/development/redirect-continuity/[project]/mapping-decisions.json"
    format: json
    description: "Canonical normalized redirect decisions consumed by proposal and review."
  - key: proposed-redirect-map
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/development/redirect-continuity/[project]/proposed-redirect-map.json"
    format: json
    description: "Complete old-URL classification proposal, including unresolved review items."
  - key: approved-redirect-map
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/development/redirect-continuity/[project]/approved-redirect-map.json"
    format: json
    description: "Frozen redirect map containing no unresolved entries."
  - key: public-redirects
    output_path_pattern: "/website/public/_redirects"
    format: text
    description: "Deterministic Cloudflare static redirect rules emitted from the approved map."
inputs:
  optional:
    - key: existing_url_inventory_path
      type: path
      description: "Canonical inventory produced by test-audit-technical-seo."
    - key: mapping_decisions_path
      type: path
      description: "Canonical normalized mapping-decisions.json."
    - key: mapping_decisions_authoring_path
      type: path
      description: "Agent-drafted mapping-decisions.yaml."
    - key: proposed_redirect_map_path
      type: path
      description: "Destination or input path for the proposal."
    - key: approved_redirect_map_path
      type: path
      description: "Destination or input path for the frozen map."
    - key: pages_root
      type: path
      description: "Assembled Astro src/pages directory."
    - key: public_redirects_path
      type: path
      description: "Destination public/_redirects path."
kit:
  quickref: kit/quickref.md
routes:
  default:
    - phases/propose-map
    - phases/review-and-freeze
    - phases/emit-map
  proposal:
    - phases/propose-map
  review-and-freeze:
    - phases/review-and-freeze
  emission:
    - phases/emit-map
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS" --page 10`


# Build Redirects

## Purpose

Own the decision-to-rule transformation for launch redirect continuity. This skill never crawls, builds, deploys, or certifies its own output.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/propose-map` | Normalize authored decisions, then merge the canonical JSON, crawled inventory, and assembled routes into a complete proposal. | Redirect review needs a deterministic starting map. | ordered-only | existing_url_inventory_path, mapping_decisions_authoring_path, mapping_decisions_path, pages_root | proposed_redirect_map_path |
| `phases/review-and-freeze` | Re-normalize edited decisions, rebuild and validate the proposal, itemize review evidence, and freeze the approved map. | The operator is reviewing every non-live prior URL at a checkpoint. | ordered-only | inventory, decisions authoring and JSON paths, pages_root, proposal path | approved_redirect_map_path |
| `phases/emit-map` | Render the approved map into deterministic Cloudflare static redirect rules. | The frozen map is ready for the next Astro rebuild. | ordered-only | approved_redirect_map_path, pages_root | public_redirects_path |

## Dispatch

Load and validate the handoff before any work. A resolved route with entries runs only the listed targets in order. When the resolved route carries no entries, select the one phase that matches the objective and resolved paths; halt with `NEEDS_CLARIFICATION` when more than one phase could safely apply.

## Invariants

- Validate external JSON or YAML exactly once against the colocated schema before using it.
- Preserve source-path case; normalize sources to path-only while retaining target queries; reject fragments, control characters, credentials, non-HTTP(S) URLs, and duplicate normalized sources.
- Require `https:` for external targets and explicit targets for `redirect`, `merged`, and `external` entries.
- Require a reason for every `redirect`, `merged`, and `external` entry.
- Require an itemized operator confirmation and reason for every `excluded` entry.
- Never write an approved map while any entry is `unresolved`.
- Emit no rules for `live-route` or `excluded` entries. For `redirect` and `merged` entries, skip a form equal to the row's same-site target and the twin slash form of a static route read from `pages_root`. An `external` row keeps every form.
- Count the final rendered non-comment rules after slash-variant expansion and halt above 2,000.
- Never invoke a site build command; build ownership remains with `dev-build-astro`.

## Return

Write the ordinary handoff execution log and return only `DONE` plus its log path.

Last step, finish the dispatch: `bun .claude/hooks/scripts/recheck-completion.ts --step <phase|skill>` (the phase name on a blueprint dispatch, this skill's name otherwise). A blocked result keeps the record for a later rerun; a passed one completes and closes.
