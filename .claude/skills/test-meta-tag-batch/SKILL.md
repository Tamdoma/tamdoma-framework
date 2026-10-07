---
name: test-meta-tag-batch
description: Forked batch writer for test-audit-technical-seo. Generates meta tags for every unit named in a batch handoff, one page per unit, with the parent's kit, libraries, and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: true
model: claude-sonnet-5-5
effort: high
allowed-tools: [Read, Write, WebSearch, WebFetch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
batch:
  parent: test-audit-technical-seo
  libraries:
    - libraries/on-page-elements-guide.md
  units:
    meta-tags: planning/meta-tag-generation
---

# Test Meta Tag Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Do not read any file other than the paths named in `work.items`. Every request re-sends your whole context, so the work is one fixed shape: one read stage, zero or more lookup rounds, one write stage.

**Read stage.** Read every `work.items[].spec_path` and `work.items[].path` in one message (one Read call per path, all in parallel).

**Lookup rounds (zero or more).** When a boundary question arises from the read stage that injected context cannot answer, run one lookup round per open question between the read and write stages, for exactly as many rounds as the question needs: invoke a declared lookup tool (WebSearch or WebFetch) with the real question and resolved version. Research ends at sufficient accepted evidence or a reported failure. Zero boundary questions means zero lookup rounds.

Use the handoff's `subject_identity` facts for lookups. Facts listed in `unavailable` remain unavailable; never invent a version or API revision. If a missing fact leaves a boundary question unresolved, return the subject, missing fact, and question to the owning parent in the log and reply's `Coverage: residue` obligations. Continue work that does not depend on that answer; missing documentation alone does not block the batch.

**Write stage (one turn).** In one message, Write every output to its `output_path` and Write the log to `outputs.log_path` verbatim. Compose each unit per its injected subroutine and the libraries. For a `repair` unit, read the existing artifact at `path`, change only what `repair.items` flags, and write the result to `output_path`. No verification re-read.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log format:

```markdown
# Batch [batch_id] Execution Log
Route: whole-skill
Turns: <n>
- Units assigned: N
- Written: N
- Failed: N (unit_id: reason, one per line)
- Written units: unit_id -> output_path, one per line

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
