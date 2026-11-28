# Map merged: factory-update-fixture

Sources: map-A.md, map-B.md, map-C.md (2026-11-24). Tags name the slots whose map wrote the line.

## Mechanism (A,B,C)

- `project-wrangler.fixtures.ts` clones the live tree at HEAD, publishes a release with no local previous release, so the release's first parent is live HEAD; the genesis walk in `run-factory-update.ts` `readShippedTuples` needs OLD_BASE on `rev-list --first-parent <incoming>`. In a consumer HEAD is the consumer's own history. (A,B,C)
- Reproduced #864's exact message in scratch consumer shapes: A (E1, parentless HEAD, full fixture run), B (E2, orphan HEAD minus drops, full fixture run), C (fetched scratch consumer, `run-with-genesis --check`). (A,B,C)
- Every consumer that ran `framework:update` holds the pins as objects: `ensureRemote` default refspec plus `runUpdateWithGenesis` `git fetch tamdomasource`. (B E5, C)
- First-parent membership, never `merge-base --is-ancestor`: the walk refuses second-parent ancestors (D4 of `issues/closed/suite-regrowth/updater-history-walk/plan.md`; `history-read-refusals.fixtures.ts`). (A,B,C)
- Local consumers, read-only: `mdcny-website` holds 5234db46 and fe45d4f0 as objects, neither an ancestor of HEAD (the report's shape); `formspark-proof` has them on first-parent. (A,B,C) 34 of 36 hold no pin (B); four topologies incl. markerless fetched consumers (C).

## Per caller (A,B,C agree on the chain column)

| Fixture | Chain built from the pin | #864 chain failure in fetched consumer | Publishes live HEAD's tree as the incoming release |
|---|---|---|---|
| project-wrangler | no (A,B,C) | yes (A,B,C) | yes, plus C6 `bun install --frozen-lockfile`, `skills:scan`, `lint` on it (B R2, C) |
| transition-single / five | yes, `main` reset to the pin (A,B,C) | no; passed in B's scratch (B) | no (B,C) |
| wrangler-removed | yes, old release at the pin (A,B,C) | no (A,B,C) | yes (B R2, C); C reproduced exit 1 when the scratch consumer's root `package.json` declares its own `devDependencies.wrangler` (the #692 consumer state): "--check package.json line does not list dep.wrangler under removed=" (C); B predicted it, not reproduced (B R2) |
| bun-pin-drop | yes, release ref at the published release (A,B,C) | no (A,B,C) | yes, and installs the consumer's root `bun.lock` (C) |

Adjacent (B E7, C F3):
- `history-read-harness.ts` `baseModule` reads `PRE_CHANGE_READER` 4884e34c with no `requirePinned`: `history-read-count` and `history-read-parity` FAIL (not SKIP) in a depth-1 clone (B) and in an unfetched or pre-Nov-21-fetched consumer (C). `history-read-parity` also publishes live HEAD (C).
- `fixture-harness-proof.test.ts` (`test:factory-update-proofs`, same `framework:verify:rest-b` lane) calls `cloneSharedFramework(dir, OLD_BASE)` and `requirePinned(dir, [ZERO, OLD_BASE])`: FAIL in an unfetched consumer (C). `bun test` has no FixtureSkip handling (C).
- `spaced-checkout.test.ts` (test-verify) copies `fixture-harness.ts`, `release-publisher.ts`, `run-with-genesis.ts` from `admin-factory-update/test/` (C).
- No CI job runs these fixtures; `release-branch.yml` runs only the builder (B E8).

## Fork K1: where does the fix go?

- O1 fixture builds its chain from the pin (B recommends; A leaned if proven). B's V2: `update-ref refs/heads/main $(commit-tree HEAD^{tree} -p OLD_BASE)` before publishing; passed in consumer shape (16 s) and framework shape (20 s); depth-1 still SKIPs. V1 (old release at the pin, A's version) works only when detached at the base first; two extra full checkouts (B E3). Q1 of test-portability stands. Cost: the fixture still publishes the consumer's tree as a framework release in consumers; wrangler-removed's consumer-wrangler failure and the history-read/proof-test failures stay (C).
- O2 harness skip: a first-parent predicate, or skip when `.claude/installed-release` exists (A (b)/(c), C's F1-B). B: copies the updater's chain rule into the harness, which changed once already (D4); a marker skip hides the four callers that pass. C: markerless fetched consumers escape a marker test; every future live-tree fixture must remember the guard.
- O3 stop running framework-history fixtures in consumers (C recommends F1-A): move the live-tree fixtures (project-wrangler, wrangler-removed, bun-pin-drop, transition-single, transition-five, history-read-count, history-read-parity) into `admin-factory-update/test/framework-history/`, add that folder to `RELEASE_DROPS`, `run-fixtures.ts` also globs it when present. Consumers lose the files at their next update by the normal removal walk, no migration code. C: the update path is already covered in consumers by ~45 synthetic `setupPair()` fixtures; live-tree fixtures in a consumer test "this client's site published as a framework release", a hybrid. B rejected O3 as "changes what a consumer verifies, which the earlier chart held as the operator's call; the goal does not need it" (B K1 O3). A listed it as (d), rejected-leaning on Q1's reason.
- Rejected by evidence: drop the whole `test/` folder (C): `package.json` `test:factory-update(-proofs)` in `framework:verify:rest-b` and `spaced-checkout.test.ts` need its files.

## Fork K2: Q1 of test-portability under 3a

- Stands; one sentence corrected: SKIP is for never-fetched and shallow checkouts, the objects do exist in updated consumers (B).
- Flips from (a) to "framework-history fixtures do not run against consumers"; (c)'s reason "hides the update path" no longer holds because the synthetic fixtures cover the update path and the live-tree ones never tested a consumer's update (C).
- Narrowed for one caller under O2 (A).

## Fork K3: scope of the adjacent failures

- Same leaf (C 3A; B K5 O1 if the goal reads "passes wherever it runs"). Seed separately (B K5 O2: goal names fetched consumers, and E7 passes there). Delete history-read-parity/count if their criterion no longer needs the old reader (B K5 O3, not read).

## Fork K4: proof

- Recorded scratch run, no new test (B O1). One harness-proof case on an orphan-HEAD clone asserting the pin is on the release's first-parent chain (B O2, recommended). Proof in four shapes: framework checkout 0 skips, fetched consumer scratch with consumer `devDependencies.wrangler`, unfetched consumer scratch, depth-1 clone (C F4). A: the fixture run in E1's shape, red before and green or SKIP after.
- Structural guard against the next live-tree fixture in `test/` (C): a check that no file directly under `test/` imports `cloneSharedFramework`/`requirePinned`/`baseModule`. Not in A or B.

## Fork K5: one leaf (A,B,C)

One leaf under `.claude/skills/admin-factory-update/`, no blocked-by.

## Pitfalls

- publishRelease reads `refs/heads/main`, not the checkout (LESSONS 2026-11-18) (A); V1 detach order (B R3).
- Presence is not reachability in a `--shared` clone (B Q2p).
- SKIP can hide lost coverage; nothing enforces no SKIP in the framework checkout (B Q3p, R1).
- `run-fixtures.ts` must stay import-free (`run-fixtures-proof.test.ts` copies it alone) (C).
- Disk quota and registry installs: project-wrangler, bun-pin-drop, transition-single install real packages in each consumer verify (B R5, C).
- wrangler-removed has a recorded load-side flake; a timeout raise is not a fix (B R6).

## Outside operations

Local git plumbing, `bun install` against the public npm registry (free, anonymous), local `skills:scan`/`lint`; no paid launch, no GitHub call, no key (A,B,C).

## Where slots differ

1. K1: B fixes the one fixture (O1, V2); C stops running the live-tree class in consumers (O3); A leaned O1 if proven, else a skip.
2. K3: C includes the adjacent failures; B includes them only under a "wherever it runs" reading.
3. K4: B adds one harness-proof case; C adds a structural import guard; A a scratch run only.
