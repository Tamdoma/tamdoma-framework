# Design: publish-repo-guard

## Binding decisions, verbatim

### Signposts (issues/chart/label-period-coverage/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-15, not operator words: 1a 2a 3a 4a.

1a by speed (standing value) and the observed cost in #1066. 2a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code that is causing these problems?". 3a by evidence: the stored-type limit and the 2026-12-14 decision. 4a by the operator's standing words quoted in Q4. Rejected: 1b and 1c (no outcome gain), 2b (the loss returns), 3b (live access, reopens a settled decision), 4b (slow runs).

Traps avoided: 1a small settled fixes idling behind open decisions; 2a a guard stacked on a silent loss; 3a breaking stored block types; 4a proofs that pass by count while the wrong content is seeded.

Nothing dropped.

### guard-shape (issues/chart/release-workflow-guard/forks/guard-shape.md `## Taken`)

A's pick under Full autopilot, 2026-12-15, not operator words: O1, decided by evidence and signpost 2a.

The `publish` job in `.github/workflows/release-branch.yml` carries `if: github.repository == 'Tamdoma/tamdoma-framework'`. The kept workflow-shape section in `release-strip.fixtures.ts` also asserts that condition. After the merge, the door reads that the publish job ran and was not skipped.

Rejected: O2 (leaves cases open), O3 (signpost 3a, a settled decision).

### Standing design

/home/ivan/.akrogon/releases/d7be566b6798b62db552b305cdbd410cbd0ca1d7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: both criteria are proven by one added assertion in the kept workflow-shape section, which compares the parsed `jobs.publish.if` value with the whole expression in criterion 1, not only its presence. Show it red on the base workflow, red with another repository name in the condition, and green with the real one. The keep reason: a later edit of the workflow can drop the condition, every framework run stays green, and a consumer's push then runs the publisher. Today's section reads only the publish step's command and would still pass. Add no test file. Run no full test suite while building (operator, 2026-12-10). A hosted run is not part of this leaf.

## Leaf architecture

Owned surfaces:
- `.github/workflows/release-branch.yml`: one `if:` line on the `publish` job.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts`: the `WorkflowDoc` type, the `workflowShape` section and its header comment. Run it alone with `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts`.

Consumers of the changed state: GitHub Actions on a push to main. The release builder and the updater fixtures use only the workflow's path. Nothing else reads its contents.

Exclusions:
- Copies already in consumer repositories stay as they are. The updater lists them as `unresolved-retired` and keeps them (signpost 3a).
- `release-build.ts`, `RELEASE_DROPS` and the updater do not change.
- If the framework repository is renamed or moved, the job skips quietly until this line changes. This is accepted.
- The merged change makes no new release commit, because the release drops both files. The chart door, not this leaf, reads after the merge that the publish job ran.
