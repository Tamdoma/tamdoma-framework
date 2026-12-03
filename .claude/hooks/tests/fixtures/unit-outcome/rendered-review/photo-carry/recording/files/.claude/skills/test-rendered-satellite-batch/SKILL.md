---
name: test-rendered-satellite-batch
description: Forked batch reviewer for satellite-network rendered sites. Judges every unit named in a rendered-review batch handoff, one output per unit, with the parent's kit, libraries, and only the unit subroutines the batch actually carries. Invoke with the handoff path as the argument.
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
  units:
    site: phases/rendered-satellite-review
    network-variety: phases/rendered-satellite-variety
  repairs: {}
  reads:
    create: [spec_path]
    review: [path, spec_path, carry_path]

---

# Test Rendered Satellite Batch (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
```


!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 1`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 2`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 3`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 4`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 5`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 6`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 7`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 8`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 9`
!`bun "/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS" --page 10`


## Work

Everything you need is above. The injected context carries the parent's quickref, contracts, libraries, and one `## Subroutine:` section per distinct `unit_type` present in `work.items`. Every request re-sends your whole context, so judge each unit in order:

**Refusal.** Before any judgment, count `work.items`: a handoff carrying 11 or more units is refused. Write the log to `outputs.log_path` with every `work.items` unit in `units[]` as `result: failed` with `findings[]` naming `handoff over the 10-site review cap`, and reply `DONE`. No site is judged.

**Turn 1.** Read every path named by the `batch.reads` keys for each assigned unit's mode in one message (one Read call per path, all in parallel): `batch.reads.review` when it carries `review_only: true`, else `batch.reads.create`. A create unit's `path` is its future output. A review unit's `path` is its previous result, which you read for context. Use the unit's `carry_path` and subroutine to identify which verdicts stand and what to judge this round.

**Judgment turns.** Per unit, follow its injected subroutine: read the capture files it names, judge it, and write the unit's `output_path` through the records module exactly as the subroutine specifies.

Never read another unit's `path` review file unless that unit's mode is `review` (the unit's own previous review). Never read or write the manifest, batch assignments, or assignment files, and never write the sitemap or dist bytes: the review never edits an assignment, a page, or a dist. Read-only inspection of the assigned site's `06-images/photos.json`, the sitemap rows of its placed pages (slug → `url_path`), and the built pages and assets those entries resolve to is allowed — the photo verdicts bind to them. Never invoke other skills. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.

Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section; every `work.items` unit appears exactly once in the log frontmatter `units[]` list with `result: done | failed | not_run`, its `outputs`, and `findings` where it carries any.

Reply with exactly:

```
DONE
Log: [outputs.log_path]
```
