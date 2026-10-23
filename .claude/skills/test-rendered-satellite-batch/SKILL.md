---
name: test-rendered-satellite-batch
description: Forked batch reviewer for satellite-network rendered sites. Judges every site unit named in a rendered-review batch handoff, one site-review.json per unit, with the parent's kit, libraries, and only the unit and repair subroutines the batch actually carries. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: true
model: claude-opus-5-5
effort: medium
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
batch:
  parent: test-audit-design-impeccable
  libraries: []
  units:
    site: phases/rendered-satellite-review
    homepage-variety: phases/rendered-satellite-variety
  repairs:
    assignment: repairs/rendered-satellite-repair
  reads:
    create: [spec_path]
    review: [path, spec_path]
    repair: [path, spec_path]
---

# Test Rendered Satellite Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, and one `## Subroutine:` section per distinct `unit_type` and `repair.kind` present in `work.items`. Every request re-sends your whole context, so judge each unit in order:

**Refusal.** Before any judgment, count `work.items`: a handoff carrying 11 or more units is refused. Write the log to `outputs.log_path` with every `work.items` unit in `units[]` as `result: failed` with `findings[]` naming `handoff over the 10-site review cap`, and reply `DONE`. No site is judged.

**Turn 1.** Read every path named by the `batch.reads` keys for each assigned unit's mode in one message (one Read call per path, all in parallel): `batch.reads.repair` when the unit carries a `repair` field, `batch.reads.review` when it carries `review_only: true`, else `batch.reads.create`. A create or repair unit's `path` is the future review output, not an input. A review unit's `path` is the previous review: read it for context only, re-judge the site fresh, and overwrite it.

**Peer captures.** Each unit's `spec_path` is its capture manifest. The peer capture manifests are the sibling `manifest.json` files under `*/08-review/capture/` beside it for every other site of the same network. Discover them with one `ls` of the network root's `*/08-review/capture/manifest.json` glob via Bash and Read each. Peers are read-only comparison inputs: never judge, write, or capture them.

**Judgment turns.** Per unit, follow its injected subroutine: read the capture files it names, judge P1 and P2, and write the unit's `output_path` through the records module exactly as the subroutine specifies. A repair unit first runs `apply-review-repair.ts` per its injected repair subroutine, then re-judges.

Never read another unit's `path` review file unless that unit's mode is `review` (the unit's own previous review). Never read or write the manifest, batch assignments, sitemap, dist bytes, or assignment files: the review never edits an assignment, a page, or a dist. Never invoke other skills. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section; every `work.items` unit appears exactly once in the log frontmatter `units[]` list with `result: done | failed | not_run`, its `outputs`, and `findings` where it carries any.

Reply with exactly:

```
DONE
Log: [outputs.log_path]
```
