# Design: reserved-dev-paths

## Binding decisions, verbatim

### Signposts (issues/chart/update-dropped-paths/forks/signposts.md `## Taken`)


A's picks under Full autopilot, 2026-12-14, not operator words: 1a 2a 3a 4a.

1a by speed (standing value: the smaller map first; the charts are independent). 2a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code that is causing these problems?" and "fix root causes"; where the cause cannot be removed in a small change, the fork may take the loud stop and must say why. 3a by evidence: `RELEASE_DROPS` is the framework's own definition of dev-only, so removing those paths cannot touch a consumer-written file outside them, and `--check` shows it first; 3c alone leaves existing consumers broken. 4a by the operator's standing "what's the problem? Why is my CPU burning?" and "Make the tests small but meaningful". Rejected: 1b (the bigger map first for no ordering gain), 2b as a default (the hand step stays), 2c (silent loss), 3b (a hand step per consumer), 3c alone (existing consumers), 4b (slow live runs).

The session fixes both losses at their cause with the fewest new parts, lets the updater remove only release-defined dev paths after showing them, and proves with kept tests and in-memory pipelines. It gives up a real-browser render proof for #1064 and some speed on #1064. Traps avoided: 1a the small fix idling behind the large one; 2a a guard stacked on a silent loss; 3a consumer files deleted by a name guess, and every consumer repeating a hand step; 4a slow, CPU-heavy proofs.

Nothing dropped.


### removal-set (issues/chart/update-dropped-paths/forks/removal-set.md `## Question` and `## Taken`)

Question: Which RELEASE_DROPS entries become framework-reserved dev roots that the updater removes from a consumer's HEAD in full (never-shipped files, shipped files with other bytes, and consumer additions alike), and what makes that removal safe?


A's pick under Full autopilot, 2026-12-14T18:47:15Z, not operator words: O1, decided by signposts 3a (the drop list as the framework's definition of dev-only, removal shown in --check, no name guess on consumer files) and 2a (fewest new parts).

Shape: one self-contained constant beside run-factory-update.ts listing the reserved literals (directories matched at a slash boundary, scripts exactly): `.claude/scoreboard`, `.claude/hooks/tests`, `.claude/test-growth`, the skill, workflow, workspace and `integrations/tests` test dirs, the workflow record and capture scripts, CONSUMER_EXCLUDED_RELS and the framework fixture and recording dirs of CONSUMER_EXCLUDED_DIRS. release-build.ts spreads it into RELEASE_DROPS. run-factory-update.ts never imports release-build.ts or consumer-exclusions.ts. The planner removes every tracked HEAD path under a reserved literal that is absent from incoming, once, outside the shipped set, without `--overwrite` and with no local-edit stop, keeping staged, dirty and clash refusals. getting-started.md beside :67 states that these paths are framework-reserved and that files a consumer adds there are removed by the next update. Out of the set: `issues`, `learnings`, `fix-A-report.md`, `.github/workflows/release-branch.yml`, the test glob; they keep today's behaviour.

Rejected: O2 (root names a client can own, not needed for the outcome), O3 (second provenance store, keeps the additions that break the typecheck), O4 (root-file removal without notice).

Excluded from this leaf: the release workflow's missing repository guard (filed as Tamdoma/tamdoma-framework#1067), the tsconfig.hooks.json `.claude/scoreboard/**/*.ts` include (the clean release typechecks with it), and any change to the install instructions beyond the reservation line.

### Standing design

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: criteria 1-3 and 5 take the proof-order form "a step added to a kept small test", extending the kept fixtures in `.claude/skills/admin-factory-update/test/` (retired-leftover, retired-unresolved, markerless-pre-adoption-untouched or the nearest one the plan finds) built on `fixture-harness.ts`; no new fixture file unless no kept fixture can hold the case, and each step names the wrong outcome it catches and carries a keep reason. Criterion 4 is a recorded run reading the base revision's RELEASE_DROPS (by `git show <base>:<path>`, never a hand-copied list) and comparing it with the new reserved set and the exclusions, plus a step added to release-strip asserting the default build drops a reserved entry (for example a file under `integrations/tests`). Criterion 5 is caught by the kept release-runner, install-scripts, release-strip, spaced-checkout and root-state guard tests once their staging includes the new module. Criterion 6 is a recorded run: a throwaway script kept outside the worktree, run through `akrogon run-check`, importing `planUpdate` from the leaf worktree by absolute path, reading the two pinned trees and running TypeScript no-emit once; the run's red-before is the same script on the base planner (survivors include reserved paths, diagnostics above zero). Criterion 7 is read by the reviewing seat. Run no full test suite while building (operator, 2026-12-10); run tests in the background with no visible window; check whether a test was recently removed (756891afe2 removed the heavy framework-history and release-strays tests) before adding one, and do not restore removed tests.

## Leaf architecture

Owned surfaces:
- A new self-contained module beside run-factory-update.ts in `.claude/skills/admin-factory-update/scripts/` exporting the reserved list as `readonly string[]`, importing nothing.
- `run-factory-update.ts`: `planUpdate` and its retired loop; the walk that builds retired candidates and the shipped read only as far as reserved paths need to skip the shipped lookup.
- `release-build.ts`: RELEASE_DROPS spreads the reserved list; the literal entries it replaces are removed from RELEASE_DROPS so each path has one definition.
- `.claude/workflow/scripts/lib/consumer-exclusions.ts`: CONSUMER_EXCLUDED_RELS and the fixture and recording entries of CONSUMER_EXCLUDED_DIRS move into the reserved module and are imported back (decided at leaf review 1, finding F2: one definition, signposts 2a); `issues` and `learnings` stay in this file. CONSUMER_ARCHIVE_PATHSPECS output must stay the same set of paths (its readers context-acceptance-consumer.ts and satellite-replay-consumer.ts keep their inputs).
- Isolated staging sites that must copy the new module beside their copies: `.claude/skills/test-verify/test/spaced-checkout.test.ts` (`CHAIN`), the two setups in `.claude/hooks/tests/run-with-root-state-guard.test.ts` (`sandboxGuard` and the temporary consumer library), and in `.claude/skills/admin-factory-update/test/` the incoming-scripts setups of `release-runner.fixtures.ts` (current and older variants), `install-scripts.fixtures.ts` and `release-strip.fixtures.ts`. Open for the plan: any other site that copies these files, found by searching for the copied file names.
- `.claude/docs/getting-started.md`: one statement beside the `/.spec/` line.
- Kept fixtures under `.claude/skills/admin-factory-update/test/` that prove criteria 1-3 and the release-strip step for criterion 4.

Interfaces and states the change alters:
- `UpdatePlan.operations` gains `remove` entries for reserved paths. Consumers: the dirty and clash checks before preview, the `--check` printer, the no-op detection and the apply checkout and commit in `run-factory-update.ts` main flow. They already handle retired `remove` entries; reusable only once the plan confirms that a reserved path outside the owned set passes the same dirty and clash checks as a retired remove.
- Reserved removal must not add tuples to the `shipped` set: `shipped` authorizes overwriting incoming overlaps in the markerless branch of `planUpdate` and drives `cat-file` reads of shipped blobs before shared-root text selection.
- Marker case: an installed reserved path absent from incoming and edited at HEAD today yields `remove` plus a `localEdits` entry, which stops the update without `--overwrite` or an accept file. Reserved paths must not enter `localEdits`. Open for the plan: whether to exclude reserved paths from `localEdits` in the owned-path branch or to resolve every reserved path in one pass before both branches, with no duplicate `remove` operation for the same path.
- Same-release rerun after stamping runs the same plan; criterion 1's rerun step proves it plans nothing.
- Open for the plan: how RELEASE_DROPS consumers that pass an explicit `drops` option (legacy releases, `buildReleaseCommit` with `opts.drops`) and the `rewrite` test on `.claude/scoreboard` keep their behaviour after the literal entries move into the spread.

Exclusions: no change to `ownedPaths` (its result also feeds `.claude/hooks/infrastructure/default-browser-policy.ts`), to shared-root merging, to `isProtected` or RESERVED_PATHS, to the test glob handling, or to paths outside the reserved list.
