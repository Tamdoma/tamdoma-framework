---
name: dev-assemble-batch
description: Forked batch writer for dev-build-astro. Assembles every page named in a batch handoff, one Astro page per unit, with the parent's kit, libraries, and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: true
model: claude-opus-5-5
effort: medium
allowed-tools: [Read, Write, Bash, WebSearch, WebFetch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
batch:
  parent: dev-build-astro
  libraries:
    - libraries/content-collections-guide.md
    - libraries/content-separation-patterns.md
    - libraries/islands-patterns.md
    - libraries/mockup-to-components-guide.md
    - libraries/seo-structured-data.md
    - libraries/schema-graph-rendering.md
    - libraries/prohibitions.md
    - ../_shared/libraries/html-artifact-fidelity.md
  units:
    page: phases/page-assembly
  repairs:
    failing_checks: targeted/failing-checks
    site_annotations: targeted/apply-site-annotations
---

# Dev Assemble Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, `docs:` declarations, and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. The worker performs no preload. Do not read any file other than the paths named in `work.items`. Every request re-sends your whole context, so the work is one fixed shape: one read stage, zero or more lookup rounds, one write stage.

**Read stage.** Read every `work.items[].spec_path` and `work.items[].path` in one message (one Read call per path, all in parallel).

**Lookup rounds (zero or more).** When a boundary question — dependency selection or upgrade (`dependency-selection`), version-sensitive API use (`version-sensitive-api`), unsupported or erroring pattern (`erroring-pattern`) — arises from the read stage and the worker cannot answer it from the injected context (declarations, libraries, subroutine docs), run one lookup round per open question between the read and write stages, for exactly as many rounds as the question needs: invoke a declared lookup tool (WebSearch or WebFetch; `connectors/context7` remains available) with the real question and resolved version. Research ends at sufficient accepted evidence or a reported failure. Zero boundary questions means zero lookup rounds.

Use the handoff's `subject_identity` facts for lookups. Facts listed in `unavailable` remain unavailable; never invent a version or API revision. If a missing fact leaves a boundary question unresolved, return the subject, missing fact, and question to the owning parent in the log and reply's `Coverage: residue` obligations. Continue work that does not depend on that answer; missing documentation alone does not block the batch.

**Write stage (one turn).** In one message, Write every output to its `output_path` and Write the log to `outputs.log_path` verbatim. Compose each unit per its injected subroutine and the libraries. For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`. No verification re-read.

When a unit carries `fidelity_source`, apply it as that page's `fidelity_sources` entry and follow `html-artifact-fidelity.md` for that page only. Units without `fidelity_source` execute the original no-fidelity path.

Page files never parse section blocks locally. All `blocks[]` access goes through `src/utils/section-content.ts` helpers (`sectionParts` / `sectionBody` / `sectionProse` / `itemText` / `firstLink`); never read `block.items`, `block.intro`, `block.outro`, or `entry.body` in a page file.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Joins and unrendered keys: page-data entries join by consumer ID — `data.sections[<consumerId>]` on dedicated pages, `data[<consumerId>]` on template pages — where the consumer ID is the composition section's explicit `consumer` field or, for a single-source section, its bare writer section ID. Joins to other shared datasets (manifest units, content collections, composition maps) still key on slug/id, never a display label. Every conditional nugget in a section's writer output renders or is listed under `Unrendered keys` in the log with the component prop it needs.

Log format:

```markdown
# Batch [batch_id] Execution Log
Route: whole-skill
Turns: <n>
- Units assigned: N
- Written: N
- Failed: N (unit_id: reason, one per line)
- Written units: unit_id -> output_path, one per line
- Unrendered keys: <key> -> <component prop needed>, one per line, or "none"

## Summary

<Wrote N of M units.>

Coverage: complete | residue: <unit_id: reason>[; ...]
```

`Turns:` records 2 plus the number of lookup rounds; it records lookup metadata only (the canonical evidence row `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof}` per lookup), never excerpts. The `## Summary` region ends with exactly one `Coverage:` line: `Coverage: complete` or `Coverage: residue: <obligation>[; <obligation>]`.

Reply with exactly:

```
DONE | PARTIAL | FAILED
Log: [outputs.log_path]
Coverage: <complete | residue: <obligation>[; <obligation>]>
```

The reply `Coverage:` line matches the log's `## Summary` Coverage line and is the final line. A residue run returns `PARTIAL`; a fully failed run returns `FAILED`.
