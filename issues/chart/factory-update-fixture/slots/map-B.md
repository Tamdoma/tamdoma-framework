# Map B: factory-update-fixture

Slot B, 2026-11-24. Framework main checkout HEAD 5351fc6f3f, bun 1.4.5. Written before reading any other seat's map.

## Verdict

One fixture has a precondition nobody checks. `project-wrangler.fixtures.ts` passes only where its genesis `OLD_BASE` sits on the first-parent chain of the live HEAD. The other four `requirePinned` callers build their own chain from the pin and pass in a fetched consumer.

Fix the fixture's setup so it builds its chain from the pin (K1 O1). `requirePinned` stays as it is. Q1 of test-portability stands, with one sentence of its record corrected. This is one leaf. A one-line chain fix is already proven in scratch in both repo shapes (E3).

## Evidence

- E1, mechanism (read: `project-wrangler.fixtures.ts`, `fixture-harness.ts` `cloneSharedFramework` and `publishFixtureRelease`, `release-publisher.ts` `publishRelease`, `scripts/release-build.ts` `buildReleaseCommit`, `scripts/run-factory-update.ts` `readShippedTuples`). The fixture checks out `main` at live HEAD and publishes. A fresh `--shared --no-checkout` clone has no `refs/heads/release`, so the release commit gets one parent, live HEAD. The chain is release, live HEAD, then live HEAD's first parents. `readShippedTuples` refuses unless `rev-list --first-parent <incoming>` contains genesis. That rule is D4 of closed leaf `issues/closed/suite-regrowth/updater-history-walk/plan.md` `## Decisions`.
- E2, reproduction. Scratch consumer: a shared clone of the framework whose `main` is an orphan commit holding HEAD's tree minus `RELEASE_DROPS` plus a marker, remote named `tamdomasource`. All five pins exist as objects and none is an ancestor of HEAD. Unpatched `project-wrangler` exits 1 with the report's exact message, "Genesis 5234db46... is not on the first-parent release chain of ...". The other four pass unpatched: wrangler-removed 13 s, transition-single 4 s, transition-five 4 s, bun-pin-drop 7 s.
- E3, fix variants, scratch copies only.
  - V2: one statement before `publishFixtureRelease`: `update-ref refs/heads/main` to `commit-tree HEAD^{tree} -p OLD_BASE`. Passes in the consumer shape (16 s) and in a framework-shaped clone (20 s, against 27 s unpatched). A depth-1 clone still reports SKIP naming `OLD_BASE`.
  - V1: the wrangler-removed pattern, an old release at `OLD_BASE` and then the leaf release. My first try detached at the leaf head. It passed in the consumer shape and failed in the framework shape at `git rm --cached` inside `buildReleaseCommit`. V1 works only when the clone is detached at the base first, as `wrangler-removed.fixtures.ts` does, which costs two more checkouts of about 50,000 files.
  - Whole suite in the scratch consumer with V1: 64 passed, 0 skipped, 1 failed in 61 s. The failure was `release-strip` missing `js-yaml` because my scratch had no `node_modules`. With `node_modules` linked it passed and printed its installed-consumer SKIP line.
  - Limits: the whole suite was not rerun with V2. Nothing was run in the main checkout, which I did not edit. The scratch consumer carried a pure framework tree with no site files.
- E4, consumer shapes on this host (read-only git queries, 36 repos under `/home/ivan/Work/personal/MDConsultingNY/`).
  - 34 hold no pin at all. All pinned fixtures SKIP there.
  - `mdcny-website` (marker ea4d094a1d, `tamdomasource` fetched): `5234db46` and `fe45d4f0` exist and neither is an ancestor of HEAD. `9646c4ba` and `16d679d8` are absent because the fetch predates them. Its installed harness has no `requirePinned` yet. It becomes the report's shape at its next update.
  - `formspark-proof`: `5234db46` is on HEAD's first-parent chain. The fixture passes there today.
- E5, a fetch implies the pins. `runUpdateWithGenesis` runs `git fetch tamdomasource` with the default refspec. `mdcny-website` shows `tamdomasource/main`, `/release` and ten more branches. Release commits carry [previous release, main] as parents (`release-build.ts` header), so even a release-only fetch reaches main. Every consumer that updated after a pin's date holds that pin. The skip fires only in a checkout that never fetched: a fresh clone of the consumer's own origin, or a shallow clone.
- E6, what the earlier leaf proved (`issues/closed/portable-framework-tests/update-fixture-portability`, read by a lookup agent, quotes not re-opened by me). `brief.md` C1: each of the four fixtures passes "or report a SKIP naming the absent pinned commit". `implementation/report.md`: its consumer-shaped scratch was a shared clone of the leaf worktree plus small commits, so HEAD descended from framework main. No statement covers a consumer that holds the pins. The unrelated-HEAD shape was never run. test-portability P3 records the same limit.
- E7, adjacent defect, reproduced. `history-read-harness.ts` `baseModule` reads pin `PRE_CHANGE_READER` 4884e34c from the live repo with `git ls-tree` and `git show`, with no `requirePinned`. In a depth-1 clone `history-read-parity` and `history-read-count` FAIL with "not a tree object". They pass in a fetched consumer. The earlier leaf's C4 depth-1 behavior is broken since `updater-history-walk` landed.
- E8, CI. `.github/workflows/release-branch.yml` is the only workflow. It uses `fetch-depth: 0` and runs only the release builder. No CI job runs these fixtures.

## Run or skip per caller

Skip condition for all five: a pinned object is absent. That is what `requirePinned` tests today.

| Fixture | Pins | How genesis gets on the chain | Depends on live HEAD's history | Fetched consumer (E2) |
|---|---|---|---|---|
| project-wrangler | `OLD_BASE` 5234db46 | not built: relies on live HEAD descending from it | yes | FAIL |
| transition-single | `OLD_BASE` 5234db46 | `main` reset to the pin, one commit added | no | pass |
| transition-five | `OLD_BASE` fe45d4f0 | `main` reset to the pin, one commit added | no | pass |
| wrangler-removed | `PIN_COMMIT` 9646c4ba | old release published at the pin, leaf release on top | no | pass |
| bun-pin-drop | 16d679d8, b8026b2b | local release ref set to the published release | no | pass |

## Forks

### K1. Where does the fix go? Evidence settles it: yes.

- O1, recommended: the fixture builds its chain from the pin. This is the producer under 4a. After it, object presence is the only precondition for all five callers, and `requirePinned` already tests exactly that.
- O2: `requirePinned` also tests that the pin is on HEAD's first-parent chain, and skips otherwise. It makes the fixture SKIP in every updated consumer whose history does not descend from framework main, which is Q1's rejected option (c). It would wrongly skip the four callers that pass (E2) unless it grows a per-fixture switch. It also copies the updater's chain rule into the harness. That rule already changed once (D4), and a copy goes stale the same way.
- O3: do not ship or run these fixtures in consumers. `package.json` `test:factory-update` and `framework:verify:rest-b` name them, and `transition-five` copies the live `admin-factory-update` folder. It changes what a consumer verifies, which the earlier chart held as the operator's call. The goal does not need it.

### K2. Shape of the chain. Evidence settles it: yes.

- V2, recommended: re-parent `main` onto the pin with `commit-tree`. One statement, no extra checkout, the walk drops from 9,150 first-parent commits to 2.
- V1: old release at the pin, then the leaf release. It mirrors a real release chain. It needs the detach-at-base order and two more full checkouts (E3).
- What V2 could break later: shipped tuples become the pin's tree plus the leaf tree. File versions between the pin and HEAD stop counting as shipped. The fixture's consumer holds only `OLD_BASE` blobs, so nothing changes today. A later edit that seeds the consumer with a mid-history file must pin that commit.

### K3. Does `requirePinned` change? Evidence settles it: yes. No change.

### K4. What proves the done-criterion? Evidence alone does not settle it.

- O1: a recorded scratch run in the leaf, in the unrelated-HEAD shape. No new test.
- O2, recommended: the chain step becomes a small harness helper, and `fixture-harness-proof.test.ts` gains one case on an orphan-HEAD `--shared --no-checkout` clone that asserts the pin is on the release's first-parent chain. It is git plumbing only. The existing consumer-shape case there commits on top of framework HEAD, which is the same blind spot as E6.
- Cost of O2: one helper with one caller. Cost of O1: the next fixture can repeat the miss unseen.

### K5. Fold in E7? Evidence alone does not settle it. It is a scope call.

- O1: same leaf. One `requirePinned` call at the top of `baseModule`. Proof: a depth-1 run reports SKIP for parity and count.
- O2: seed it separately. The intake goal names fetched consumers only, and E7 passes there.
- O3: delete `history-read-parity` and `history-read-count` under 2a if their leaf's criterion no longer needs a comparison with a reader that left main. I did not read that leaf's criteria.
- My pick: O1 if the door reads the goal as "passes wherever it runs", else O2.

### K6. One leaf? Evidence settles it: yes.

One fixture file changes, plus the helper and one proof case if K4 O2, plus one line if K5 O1. No blocked-by.

## Q1 re-decided under 3a

- Q1 (a) stands. Skip when a pinned object is absent. #864 shows the rule was right and one fixture carried a second, unstated precondition. The fix removes the precondition.
- (b) recorded inputs stays rejected. Its recorded reason was that it ships an old execution checkout in every release. #864 adds nothing against that reason. E5 shows the fetch already delivers the pins.
- (c) hiding the update path stays rejected. K1 O2 and O3 are forms of it. New evidence in its favor: the same fixture failed in consumers twice for different reasons (#629 reserved paths, #864 chain), and R2 below. It is not enough, because the suite passed in the consumer-shaped scratch after the chain fix (E3).
- One correction to Q1's record. It says the skips "replace a crash where the asserted object cannot exist by design". For an updated consumer the object does exist (E5). SKIP is the outcome for never-fetched and shallow checkouts only. The leaf text should say so.
- P3's limit closes with E2 and E3.

## Questions a practitioner would ask

- Q1p. Why first-parent and not ancestry? D4: a genesis reachable only through a second parent must not pass. A real release lists [previous release, main], so main is always the second parent. A fixture with no previous release makes main the first parent, and that is how live HEAD's history leaks into the walk.
- Q2p. What does presence in a shared clone mean? `--shared` borrows the live object store, so it sees fetched remotes, other worktrees' branches and unreachable objects. Presence is not reachability. In a consumer the pins hang off `refs/remotes/tamdomasource/*`. Removing that remote and running gc turns PASS into SKIP.
- Q3p. Can a SKIP hide lost coverage? Yes. `run-fixtures.ts` exits 0 with skips. Nothing enforces "no SKIP in the framework main checkout", and no CI job runs the suite (E8).
- Q4p. Does the fixture still test a real update? Yes. The runner, the release builder and the registry installs are the real ones. Only the commit between the pin and the release is built by the fixture, as in the four passing callers.

## Pitfalls over the work's lifetime

- R1. Every pin bets that main and release history is never rewritten. A rewrite turns all five fixtures into silent SKIPs (Q3p).
- R2. Three fixtures publish live HEAD's tree as the incoming release (project-wrangler, wrangler-removed, bun-pin-drop). In a consumer that tree is the consumer's. `wrangler-removed` asserts `removed=dep.wrangler`, so a consumer whose root `package.json` declares its own wrangler would fail it. `project-wrangler` C6 runs root `bun install --frozen-lockfile`, `skills:scan` and `lint` on that tree. Not reproduced: my scratch held a pure framework tree, and 0 of the 4 marker consumers on this host declare a root wrangler. Revisit on the first report of a live-tree fixture failing on consumer content. The fix then is to publish from the installed release commit and not from HEAD.
- R3. V1's detach order (E3). `buildReleaseCommit`'s `git rm --cached` compares its temp index with the clone's HEAD and worktree.
- R4. In the current shape the walk grows with every commit on main. V2 fixes its length.
- R5. `project-wrangler`, `bun-pin-drop` and `transition-single` run real registry installs. An offline or quota-bound consumer fails them. The reporter hit a disk quota once. Out of this chart.
- R6. `wrangler-removed` has a recorded load-side flake (`updater-history-walk/implementation/report.md`, per the lookup). Under 2a a timeout raise is not a fix. A leaf run that hits it should retry and record it.

## Outside operations a leaf would call

- X1. Git plumbing on a `--shared --no-checkout` clone: `commit-tree HEAD^{tree} -p <pin>`, then `update-ref refs/heads/main` while `main` is checked out with an identical tree. Proven in E3: the later clone, reset, installs, `skills:scan` and `lint` all passed.
- X2. `bun install` against the npm registry: the consumer seed at `OLD_BASE`, the wrangler 4.54.0 self-install, the scratch root and tool installs. Free, no key. All ran from this host today.
- X3. `bun run skills:scan` and `bun run lint` inside the fixture's scratch clone. Local.
- X4. Proof runs: `bun run test:factory-update` and `bun run test:factory-update-proofs` in the framework main checkout and in an unrelated-HEAD consumer-shaped scratch, plus a depth-1 clone if K5 O1.
- No paid launch, no `akrogon run-check`, no GitHub call, no write to any consumer repo. No key is needed.

## Not inspected

- The reporter's repo and release 099c8813's tree. Neither is on this host.
- A real consumer with site content running the suite. N1 allows reading only, and I ran nothing inside a client repo.
- The update-fixture-portability leaf files themselves. E6 comes from a lookup agent. I checked only the D4 lines in `updater-history-walk/plan.md`.
- `scale.fixtures.ts`, `replay-consumer.ts` beyond its pin and reads (it is outside `test:factory-update`), and Windows.

## Scratch

Everything lived under my session scratchpad in `fuf-B` and is removed.
