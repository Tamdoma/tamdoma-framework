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
  units:
    page: phases/page-assembly
  repairs:
    failing_checks: targeted/failing-checks
    rendered_review: targeted/rendered-review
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

The injected context carries the parent's quickref, contracts, libraries, `docs:` declarations, and the subroutines selected by `unit_type` and `repair.kind`. The worker performs no preload.

**Site annotation units.** When `repair.kind` is `site_annotations`, follow the injected `targeted/apply-site-annotations` subroutine for reads, edits, build, and proof. Use `repair.items` to select annotation ids from the snapshot at `annotations_path`. Resolve their routes and sources from the unit's declared project and producer inputs. The unit's `path` and `output_path` name the round manifest. Read the existing manifest only when appending to it. Create it after verification on the first round. Record `applied_annotations_path`, `affected_files`, and `edit_evidence` in the batch log for the parent. This unit requires the repair subroutine selected by its kind.

**Other units.** Read only the paths named in `work.items`. Run one read stage, zero or more lookup rounds, and one write stage.

**Read stage.** Read every `work.items[].spec_path` and `work.items[].path` in one message (one Read call per path, all in parallel). `work.items[].schema_facts` is a named unit input when present: render the page's JSON-LD from it via `libraries/schema-graph-rendering.md`. When a repair unit carries `SCHEMA_*` failing items and `schema_facts` is absent, report `SCHEMA_FACTS_MISSING:<unit_id>` in the reply instead of guessing the graph.

**Lookup rounds (zero or more).** When a boundary question — dependency selection or upgrade (`dependency-selection`), version-sensitive API use (`version-sensitive-api`), unsupported or erroring pattern (`erroring-pattern`) — arises from the read stage and the worker cannot answer it from the injected context (declarations, libraries, subroutine docs), run one lookup round per open question between the read and write stages, for exactly as many rounds as the question needs: invoke a declared lookup tool (WebSearch or WebFetch; `connectors/context7` remains available) with the real question and resolved version. Research ends at sufficient accepted evidence or a reported failure. Zero boundary questions means zero lookup rounds.

Use the handoff's `subject_identity` facts for lookups. Facts listed in `unavailable` remain unavailable; never invent a version or API revision. If a missing fact leaves a boundary question unresolved, return the subject, missing fact, and question to the owning parent in the log and reply's `Coverage: residue` obligations. Continue work that does not depend on that answer; missing documentation alone does not block the batch.

**Write stage (one turn).** In one message, Write these units' outputs to their `output_path` and Write the log to `outputs.log_path` verbatim. Compose each unit per its injected subroutine and the libraries. For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`. The injected subroutine defines the repair's write set. `output_path` names the artifact the unit outcome hashes. No verification re-read.

When a unit carries `fidelity_source`, apply it as that page's `fidelity_sources` entry and follow `html-artifact-fidelity.md` for that page only. Units without `fidelity_source` execute the original no-fidelity path.

Page files never re-shape section entries locally. Every imported page-data file passes once through `normalizePage` from `src/utils/section-content.ts`, then the page reads `page.sections[<consumerId>]` typed props directly; never hand-roll alternate entry shapes in a page file.

Never read or write the batch manifest, batch assignments, business folder, IA, directives or library files. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. For units other than site annotation repairs, a `unit_type` with no injected subroutine fails the unit. Log it and continue.

Joins and unrendered keys: page-data entries join by consumer ID — `page.sections[<consumerId>]` on every page type (CUSTOM files under `src/data/pages/`, family members under `src/data/<family>/`) — where the consumer ID is the composition section's explicit `consumer` field or, for a single-source section, its bare writer section ID. Joins to other shared datasets (manifest units, content collections, composition maps) still key on slug/id, never a display label. Every conditional nugget in a section's writer output renders or is listed under `Unrendered keys` in the log with the component prop it needs.

Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section.

`Turns:` records 2 plus the number of lookup rounds; it records lookup metadata only (the canonical evidence row `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof}` per lookup), never excerpts.

Reply with exactly:

```
DONE | PARTIAL | FAILED
Log: [outputs.log_path]
Coverage: <complete | residue: <obligation>[; <obligation>]>
```

The reply `Coverage:` line reports the log's frontmatter coverage and is the final line. A residue run returns `PARTIAL`; a fully failed run returns `FAILED`.
