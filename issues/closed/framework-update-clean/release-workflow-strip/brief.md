# Brief: release-workflow-strip

## What
The published release no longer contains `.github/workflows/release-branch.yml`, while framework main keeps it. One release-tree builder decides what the release drops (`issues/` and that one workflow file). The workflow's publish step and both test builders (`.claude/skills/admin-factory-update/test/release-publisher.ts` and `.claude/skills/admin-factory-update/test/replay-consumer.ts`) use it, so the tests run what the workflow runs.

## Why
The file only runs in the framework repo. Shipping it makes every consumer push that carries an update need the GitHub `workflow` token scope (#250). The drop list is written three times today, so changing only the workflow would leave the tests publishing the old set.

## Done-criteria
1. A release built by the shared builder from a framework commit holding `release-branch.yml`, `issues/` and one other workflow file lacks `release-branch.yml` and `issues/`, keeps the other workflow file, and leaves the framework commit unchanged.
2. The workflow's publish step builds the release through the shared builder, using only bun built-ins, because the job installs no packages.
3. A consumer that carries the marker and an unedited installed copy of `release-branch.yml` has it removed by its next update to a release built this way, and a consumer that deleted it by hand updates with no local edit reported.
