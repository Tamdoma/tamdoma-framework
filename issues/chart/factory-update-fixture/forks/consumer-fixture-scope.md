# Consumer fixture scope

## Question

1. Where does the fix for #864 go: (a) stop shipping the framework-history fixtures to consumers (a dropped `test/framework-history/` folder), (b) the fixture builds its chain from the pin (B's V2), or (c) a harness skip (first-parent predicate or installed-release marker)?
2. How does the suite stay visible when the dropped folder is absent: (a) `run-fixtures.ts` prints one SKIP line naming the absent folder, or (b) silent glob?
3. Which adjacent failures does the leaf own: (a) all of the class (the two history-read fixtures move with it and skip by name when their pin is absent; `fixture-harness-proof.test.ts` passes in an unfetched consumer), or (b) only #864's fixture?
4. Does the leaf add a structural guard against the next live-tree fixture placed directly under `test/`: (a) no, (b) a check that no file directly under `test/` imports the live-tree helpers?

### Carries

- Signposts (forks/signposts.md): 2a carried (one home per fact; one executable contract; a test exists only as a done-criterion's proof, the leaf deletes tests it makes redundant, a limit or timeout raise is never a fix; new walks only, no migration code); 3a re-decide earlier rejections on new evidence; 4a fix at the producer, add a check only where the producer cannot prevent the miss. N1 declined: fixtures synthetic, consumer files read as evidence only.
- Earlier decision re-decided under 3a: `issues/chart/mirrored-seeds-617-630/forks/test-portability.md` `## Taken` Q1 (A's pick under full autopilot, 2026-11-13, not operator words).
- Maps: slots/map-A.md, map-B.md, map-C.md, merged slots/map-merged.md, rebuttals slots/map-rebuttal-B.md, map-rebuttal-C.md.

## Findings

- Mechanism (A,B,C): `project-wrangler.fixtures.ts` publishes a release whose first parent is the live HEAD (no local previous release, `buildReleaseCommit` parents `[previous, ref]`), and `run-factory-update.ts` `readShippedTuples` requires the genesis on `rev-list --first-parent <incoming>`. In a consumer, HEAD is the consumer's own history.
- Reproductions of #864's exact message: A E1 (parentless HEAD with the framework's objects, full fixture run, exit 1), B E2 (orphan HEAD minus drops), C (fetched scratch consumer, `run-with-genesis --check`).
- Every updated consumer holds the pins as objects (`ensureRemote` default refspec, `git fetch tamdomasource` in `runUpdateWithGenesis`) (B E5, C).
- Wider class (C, B R2): project-wrangler, wrangler-removed, bun-pin-drop and history-read-parity publish the live HEAD's tree as the incoming framework release. C reproduced `wrangler-removed` exit 1 in a fetched consumer whose root `package.json` declares its own `devDependencies.wrangler`, a state `project-wrangler` criterion 1 asserts the framework keeps on purpose. A fix to the chain alone (b) leaves that failure (B rebuttal K1, which moved B from (b) to (a)).
- Each live-tree fixture seeds its consumer at a pin older than the release that ships it, so a consumer-side run never exercises that consumer's own update path (B rebuttal); the update path is covered in consumers by the synthetic `setupPair()` fixtures (C).
- Adjacent: `history-read-harness.ts` `baseModule` reads `PRE_CHANGE_READER` 4884e34c with no `requirePinned`, so history-read-count/parity FAIL in depth-1 clones (B E7) and in unfetched or pre-2026-11-21-fetched consumers (C). `fixture-harness-proof.test.ts` case `cloneSharedFramework(dir, OLD_BASE)` FAILs in an unfetched consumer (C rebuttal: the `requirePinned` case passes there). `package.json` `test:factory-update-proofs` names that file by path, so it cannot move into a dropped folder (B M1).
- `RELEASE_DROPS` in `scripts/release-build.ts` is the one home for paths a release strips; the publish step (`buildReleaseCommit`), `publishFixtureRelease` and `transition-five`'s copy all read it (A, B C1, C).
- A E2 (2026-11-24, framework 5351fc6f3f, bun 1.4.5): in A E1's scratch shape with the seven live-tree fixtures removed, `.claude/installed-release` present and the root `package.json` declaring `devDependencies.wrangler ^4.125.0`: `bun run test:factory-update` 57 passed, 0 skipped, 1 failed (`root-meta`: `check-ignore node_modules/x`, a scratch artifact: the scratch's `node_modules` is a symlink, git answers "beyond a symbolic link" exit 128, and a real directory reads `.gitignore:9:node_modules/` exit 0); `release-strip` printed its installed-consumer SKIP; `bun run test:factory-update-proofs` 9 pass, 0 fail (objects present). Limits: one scratch shape holding the framework's objects; the unfetched shape is C's run.
- Q1 of test-portability under 3a: its reason against (c) was "hides the update path". New evidence: the live-tree class failed in consumers three times for consumer reasons (#629 reserved paths, #864 chain, C's consumer-wrangler run) and never ran a consumer's own update (B rebuttal). The reason no longer holds for this class. B's objection to (a) cited the 2026-11-13 session's 4a ("changes to what blocks are the operator's"), which this session's signposts do not carry (B rebuttal, C rebuttal).
- Slot positions after rebuttal: Q1 (a) (A,B,C). Q2 (a) (B M2; A). Q3 (a) (C 3A; B C4 after rebuttal; A). Q4: (b) proposed by C, B no objection, A (a).

## Taken

A's picks under full autopilot, 2026-11-24, one round. Not operator words.

- Q1 (a). The live-tree fixtures (`project-wrangler`, `wrangler-removed`, `bun-pin-drop`, `transition-single`, `transition-five`, `history-read-count`, `history-read-parity`) move to `.claude/skills/admin-factory-update/test/framework-history/`; that folder joins `RELEASE_DROPS` in `scripts/release-build.ts`; `run-fixtures.ts` (import-free) also runs the `*.fixtures.ts` files in that folder when it exists. Consumers lose the old paths at their next update through the existing retirement walk; no migration code. Reason: 4a (the release shipping fixtures that cannot be valid in a consumer is the producer of the miss; removing them removes #864, the consumer-wrangler failure and the history-read consumer failures at once), 2a (one home: `RELEASE_DROPS`; the leaf deletes what it makes redundant), 3a (Q1 of test-portability flips for this class: see Findings). Rejected: (b) leaves the consumer-tree failures (C's wrangler-removed run) and keeps fixtures whose consumer run tests nothing of the consumer's update; (c) copies the updater's chain rule into the harness (B: it changed once, D4) or a marker test that markerless fetched consumers escape (C), and adds a guard where the producer can remove the cause. Dissent: none after rebuttal (B moved to (a)).
- Q2 (a). When `test/framework-history/` is absent, `run-fixtures.ts` prints one SKIP line naming the folder and counts it in its summary's skips, so an absent class is visible in a consumer and in a broken framework checkout alike. Reason: test-portability Q2's precedent of a represented SKIP (B M2). Rejected: (b) silent.
- Q3 (a). Moved history-read fixtures report SKIP naming `PRE_CHANGE_READER` when it is absent (one `requirePinned` in `history-read-harness.ts` `baseModule` or its callers), like the other moved fixtures do for their pins; `bun run test:factory-update-proofs` passes in an unfetched consumer shape (how `fixture-harness-proof.test.ts` stops needing `OLD_BASE` there is open for the plan). Reason: same class and lane, the goal's "passes in a consumer" (C 3A, B C4). Rejected: (b) leaves the same lane red in unfetched and pre-2026-11-21 consumers.
- Q4 (a) no structural guard. Reason: 2a (a test exists only as a done-criterion's proof) and 4a (the cause is removed at the producer); a future live-tree fixture placed under `test/` fails loudly in a consumer, as today. Rejected: (b) C's import check, a test for a hypothetical. Dissent: C proposed (b); B had no objection to it.

Binding avoidance mechanisms: SKIP names the absent folder (Q2); first-parent membership is not re-implemented anywhere (Q1); fixtures stay synthetic, nothing copied from a consumer (N1); `run-fixtures.ts` stays import-free (`run-fixtures-proof.test.ts` copies it alone).

```text
before                         after (consumer release)
admin-factory-update/test/     admin-factory-update/test/
  *.fixtures.ts (synthetic)      *.fixtures.ts (synthetic)
  project-wrangler...            (framework-history/ dropped
  wrangler-removed...             by RELEASE_DROPS)
  ...7 live-tree fixtures
```

Correction (A, 2026-11-24, after slots/final-check-B.md X1 and slots/final-check-C.md 1): Q2's SKIP line is printed but not counted in the summary's skips, so `run-fixtures-proof.test.ts`'s three exact summaries stay true and the count keeps meaning fixture files (B's exit 1). Rejected: C's resolution (an empty `framework-history/` in `buildScratch` plus a new case), more test change for the same visibility. The line's presence is a done-criterion of the leaf. The leaf review checks this correction. Leaf notes from C: `history-read-harness.ts` stays in `test/` (imported by `history-read-alone` and `history-read-refusals`, which do not move); `release-build.ts` `NOOP_LINE` stays unchanged (`release-strip.fixtures.ts` `builderCheck` asserts it verbatim).
