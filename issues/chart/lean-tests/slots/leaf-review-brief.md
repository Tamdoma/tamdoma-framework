# Leaf review brief (slots B, C, D)

The operator approved the handoff (forks/split.md `## Taken` and `## Handoff review`). Review every draft leaf as the implementer who will receive it, and return disagreements with evidence. Work alone; do not read another slot's review.

## Drafts

/tmp/claude-1000/s/943582070348/scratchpad/drafts/lean-tests/ holds EPIC.md, three issues (test-wiring, kept-spines, test-cuts) and 22 leaf folders, each with brief.md, design.md, readiness.yaml and state.yaml. Within one issue the `## Binding decisions, verbatim` block is identical in every design: read it once per issue. Spine leaves share criteria T1-T5, audit leaves share A1-A8. Owned file lists come from /tmp/claude-1000/s/943582070348/scratchpad/partition.py (B's `areas.py` rules with the split corrections: class files per split 3a, D2 moves, data-led-pr-campaign to the N1 wait, two P3 walk-control files to the walk-control wait, satellite plan and content split by folder).

Check against: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/CHART.md and forks/ (every Taken and dated correction is binding), /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation`, and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. The repo is /home/ivan/Work/infra/tamdoma/framework (read only).

Reading rule: read process text by named section for the step you are answering. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Look for

- A done-criterion that cannot pass within the leaf's ownership and dependencies, names a test file, assertion or test count, cites a `merge_checks` command, or rests on something no proof in readiness.yaml reached.
- A binding decision or correction missing from a leaf it affects, or contradicted.
- A wrong `blocked-by` (missing real dependency, or a dependency that is only file overlap), a file owned by two leaves, a file owned by none that should be.
- Anything under `issues/` a leaf would have to edit.
- A promise one leaf makes that another leaf must keep, without that leaf's brief accepting it.

Constraints: read only; no paid runs; never open, print or write `.env` or `.env.*`. Edit no draft.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/leaf-review-<your letter>.md: per leaf, each disagreement with the fact, evidence (path, command, result), consequence, and the smallest fix as replacement text. Leaves with no disagreement: list them as "no change". Then run: hc send t4vv "done <your letter>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/leaf-review-<your letter>.md"
