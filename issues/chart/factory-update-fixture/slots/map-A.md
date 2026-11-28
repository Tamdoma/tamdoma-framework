# Map A: factory-update-fixture

## Mechanism (inspected)

- `project-wrangler.fixtures.ts` clones the live tree at `HEAD` (`cloneSharedFramework(frameworkDir, "HEAD")`), checks only that OLD_BASE 5234db46 exists (`requirePinned`), publishes a release from that clone's `main` with no local previous release (`publishFixtureRelease` -> `buildReleaseCommit`, parents `[previous release, ref]`, so with no `refs/heads/release` the release's first parent is the clone's `main`), resets a consumer to OLD_BASE and runs the genesis entry with `--genesis OLD_BASE`.
- `run-factory-update.ts` genesis walk: `rev-list --first-parent <incoming>` must contain genesis, else "Genesis ... is not on the first-parent release chain of ...". So the fixture can only pass where OLD_BASE is on the first-parent history of the live tree's HEAD.
- Framework checkout: OLD_BASE is on HEAD's first-parent (`git rev-list --first-parent HEAD | grep -c` = 1).
- Evidence-only consumer reads (N1): `mdcny-website` holds OLD_BASE and fe45d4f0 as objects (via `tamdomasource`) but neither is an ancestor of HEAD: the reporter's state. `formspark-proof` has both on its first-parent history (consumer born from a framework clone).
- Reproduction E1 (A, 2026-11-24, framework 5351fc6f3f, bun 1.4.5): scratch `git clone --shared --no-checkout` of the framework, HEAD replaced by a parentless commit of the same tree (`commit-tree HEAD^{tree}`), node_modules linked; `TMPDIR=<scratch>/tmp bun .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` exit 1 with "Genesis 5234db46... is not on the first-parent release chain of 710ac148...". Same failure as #864. Scratch under the session scratchpad, to be removed.

## Other requirePinned callers (inspected)

- `transition-single`, `transition-five`: `checkout -qB main OLD_BASE` before publishing, so the release's first parent is OLD_BASE itself; object presence is the true precondition. Not broken by a fetched consumer.
- `wrangler-removed`: publishes the old release at PIN_COMMIT (detach + main moved), genesis PIN_COMMIT; same, object presence suffices. PIN_COMMIT 9646c4ba is absent in both local consumers, so it skips there.
- `bun-pin-drop`: `refs/heads/release` set to PUBLISHED_RELEASE, so the leaf release's first-parent chain is the published release history, which holds RELEASE_GENESIS when the objects exist. Object presence suffices.
- So project-wrangler is the only caller whose chain depends on HEAD's own history. `replay-consumer.ts` also names OLD_BASE (not via requirePinned); the leaf should check it.

## Forks

F1. Which fix? (the main fork)
- (a) project-wrangler builds its chain like the others: publish an old release at OLD_BASE first (detach, move `main`, publish, restore, per LESSONS 2026-11-18), then the leaf release on top, so the chain is leaf release -> old release -> OLD_BASE whatever HEAD's history is. Removes the problem class (no fixture depends on HEAD's ancestry); `requirePinned`'s object test becomes the true precondition for all five callers, so Q1 of test-portability stands unchanged. Cost: in a consumer the fixture then runs fully against the consumer's own tree as "leaf head": C6 runs `skills:scan` and `lint` on a clone of the consumer HEAD, and the update ships consumer files as release content. Whether that passes in a real consumer is unproven and could invite new consumer-only failures (client code under lint).
- (b) The skip test asks the updater's question: project-wrangler runs only when OLD_BASE is on HEAD's first-parent history, else SKIP. A second harness check (`requireFirstParent`) or an option on `requirePinned`. Smallest change; the fixture still guards the framework. Cost: a second predicate; in consumers the fixture never runs (it never truly could).
- (c) Consumers skip every live-tree fixture when `.claude/installed-release` exists (precedent: test-portability Q2 `workflowStep`). Cost: hides transition/bun-pin-drop coverage that works in consumers today; runs in formspark-like consumers without the marker? (all adopted consumers have it).
- (d) Drop live-tree fixtures from the release (RELEASE_DROPS). Rejected-leaning: test-portability Q1 kept the update path testable in consumers; changes what ships.
- A leans (a) if a reproduction shows it passes in E1's shape; otherwise (b). Evidence can settle it: run (a) in E1's scratch.

F2. 3a re-decision of test-portability Q1: the earlier reason (object presence implies runnable) was true for four of five callers. New evidence shows the fifth's precondition is different. Under (a) Q1 stands; under (b) Q1 is narrowed for one caller.

F3. Proof shape: the red-first reproduction is E1's shape (parentless HEAD with framework objects). A done-criterion: in that shape `bun run test:factory-update` (or the fixture via `run-fixtures.ts`) ends with project-wrangler PASS (a) or SKIP naming the reason (b), and in the framework checkout it still passes. Building the shape inside a test is temp-repo setup, not machinery. Cheapest proof is the fixture run itself; it does a real npm registry install (free, no identity).

## Pitfalls

- P1 publishRelease reads `refs/heads/main`, not the checkout (LESSONS 2026-11-18): (a) must move `main` and restore it.
- P2 A skip that hides a real refusal: (b)'s predicate must be exactly the updater's first-parent rule, not plain ancestry (`merge-base --is-ancestor` would pass a merge-side ancestor the updater refuses).
- P3 Shallow clones: the first-parent read on a shallow consumer; requirePinned already skips when the object is absent.
- P4 signpost 2a "a limit, timeout or wait raise is never a fix": none needed.

## Outside operations

None beyond the existing fixture's real npm registry install (free, anonymous) and local git. Proof: E1 already ran that install path (`bun install` in the consumer seed reached the update step).

## One leaf

Yes: one leaf in the framework repo, owner `.claude/skills/admin-factory-update/test/`.
