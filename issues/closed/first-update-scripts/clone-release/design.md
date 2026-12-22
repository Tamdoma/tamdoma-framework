# Design: clone-release

## Binding decisions, verbatim

### Signposts (issues/chart/first-update-scripts/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-16, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence in #1073's own related-reports line. 2a by speed (standing value). 3a by the operator's words quoted in Q3. 4a by the settled 2026-12-15 pick. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a two charts deciding one review loop apart; 2a a small settled fix waiting behind open decisions; 3a a guard stacked on a silent loss; 4a live access and reopened decisions; 5a slow runs that pass by count.

Nothing dropped.

### start-from-release (issues/chart/first-update-scripts/forks/start-from-release.md `## Taken`)

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the operator's "Less code is always better".

1. The install section of getting-started.md clones the release branch, removes the cloned `origin`, names the local branch main and installs.
2. It says that `release` is the published framework and `main` its development tree, which never goes into a project, and that `origin` is free for the project's own repository.
3. The first `/admin-factory-update` stays. It adds the pull-only remote and records the installed release.
4. Both troubleshooting entries that pull main name `/admin-factory-update` instead.
5. No updater code changes. Consumers already made from main keep what they have (signpost 4a), and the updater's present rules still serve them.
6. A clone of main is not a supported install.

Rejected: O2, O3, O4 for the costs above.

### Standing design

/home/ivan/.akrogon/releases/4ee72b8ada7468c83b141fcc4ab66591c9bea55c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the results are locked, the wording is free. The tried form is issues/chart/first-update-scripts/slots/charting-diff.patch. Criterion 1 is a recorded run, red on the base and green after. `bash issues/chart/first-update-scripts/slots/install-run.sh <worktree> <registered framework root> <empty scratch folder>` does it: it takes the page's first install block as written and runs it against a local copy of both branches, so nothing is fetched from or pushed to GitHub. Both paths to issues/chart are under the registered root, not the worktree. Criteria 2 and 3 are read on the changed pages. Add no test: no code changes, and a test that pins these words would only copy the page.

## Held disagreements

- Not a decision, the decision stands. Against the install text: it does not say that git needs a name and email before the first update. Fact: the update ends in `git commit`, which stops on a machine where neither is set. Raised by seat B, chart first-update-scripts, leaf-review-1. Overruled by A at leaf review on 2026-12-16: the page before this change has the same need, and the updater prints git's own message, which names the two commands to run, with its recovery command.

## Leaf architecture

Owned surfaces:
- `.claude/docs/getting-started.md`: the `## Install` block and the paragraph under it, and the line above the first slash commands ("Repair remotes, then initialize the framework:").
- `.claude/docs/troubleshooting.md`: step 2 of "No blueprints available", and the command block under "How do I update the framework?". The updater runs `bun install` itself when the lockfile changed, so that line goes too.

Facts the text rests on:
- `ensureRemote` in `run-factory-update.ts` adds `tamdomasource` when it is missing and never reads `origin`.
- A release clone has no installed-release marker. Its first update writes and commits only `.claude/installed-release`.
- The order matters. Removing `origin` also clears the branch's upstream and the release-only fetch rule, so the project's own `origin` works normally when it is added.

Exclusions:
- The updater, the release build and `reserved-dev-paths.ts`. Projects already made from main still need their present rules.
- The getting-started lines on reserved dev paths and on updating. They stay true.
- Cleaning projects already made from main.
