# Territory Map (Slot C): factory-update-fixture

## 1. Root cause & empirical reproduction

### Why `#864` happens in every consumer that has run `framework:update`

In `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, `ensureRemote` configures `tamdomasource` with the default fetch refspec (`+refs/heads/*:refs/remotes/tamdomasource/*`), and `runUpdateWithGenesis` runs `git fetch tamdomasource`. As a result, **every consumer that has ever updated via `framework:update` holds the full commit graph of both `tamdomasource/main` and `tamdomasource/release` in its local `.git/objects`** — even though the consumer's own `HEAD` is on the consumer's independent (or diverged) branch history.

Local read-only inspection of consumers under `/home/ivan/Work/personal/MDConsultingNY/` (evidence only, per N1) confirmed four distinct consumer git topologies in the wild:

1. **Unfetched consumer** (`Essex Union Podiatry`, `Younger You Aesthetics`, `corporate-site`): no `tamdomasource` remote fetched; none of the pinned framework commits exist as local objects.
2. **Fetched consumer with independent / pre-`OLD_BASE` root** (`mdcny-website`, a clone of `MDConsultingNY/mdconsultingny.git` at older release `ea4d094a`; and the reporter's `#864` repo at `099c8813`): `tamdomasource/main` and `tamdomasource/release` are fetched, so pinned commits exist as objects (`git cat-file -e` succeeds), **but** none of them are ancestors of consumer `HEAD`.
3. **Fetched consumer whose `HEAD` happens to descend from `OLD_BASE` on first-parent** (`formspark-proof`): `5234db4668` and `fe45d4f079` are on `HEAD`'s first-parent chain, **yet** `HEAD` is still a consumer tree (carrying `.claude/installed-release`, consumer files, and consumer `package.json`).
4. **Markerless fetched consumer** (`Dr. V Wellness`, `Ethos Aesthetics + Wellness`, `New Beauty Company Aesthetics Academy`): `tamdomasource/main` is fetched, while `.claude/installed-release` is absent (pre-snapshot-adoption state).

In `.claude/skills/admin-factory-update/test/fixture-harness.ts`:
- `requirePinned` checks only `git cat-file -e <sha>^{commit}` (object existence in the shared object store).
- `cloneSharedFramework(frameworkDir, "HEAD")` checks out the live `WORKTREE_ROOT`'s `HEAD` (in a consumer, the consumer's site commit) as `refs/heads/main`, with no `refs/heads/release`.
- `publishFixtureRelease(frameworkDir)` calls `publishRelease` (`release-publisher.ts`) -> `buildReleaseCommit` (`scripts/release-build.ts`) with `previousRef: "refs/heads/release"` and `ref: "main"`. When `refs/heads/release` does not exist, `commit-tree` creates a single-parent commit `[consumer HEAD]`.
- In `project-wrangler.fixtures.ts`, `run-with-genesis.ts --genesis OLD_BASE` calls `runUpdateWithGenesis` -> `readShippedTuples`, which checks `git rev-list --first-parent <incoming>` for `OLD_BASE` (`5234db4668`). Because `<incoming>`'s first-parent chain is `[releaseSha, consumer HEAD, ...]`, `OLD_BASE` is never reached and the updater exits 1 (`Genesis ... is not on the first-parent release chain of ...`).

### Free local scratch reproduction (removed via `trap` on exit)

Built two synthetic scratch consumers under `/tmp/map-c-repro-*` from current framework `HEAD` (`5351fc6f3f`) stripped of `RELEASE_DROPS`, with `.claude/installed-release`, `.spec/state/note.md`, `src/site.ts`, and an independent consumer root commit:

- **Fetched scratch consumer** (`git fetch tamdomasource` from the local framework repo):
  - `5234db4668`, `fe45d4f079`, `9646c4ba88`, `4884e34cb7`: all `obj=Y`, `fp_of_HEAD=N`. (Because the local framework repo keeps `release` at `refs/remotes/origin/release` rather than `refs/heads/release`, local fetch did not pull `16d679d841`/`b8026b2b44`; against GitHub, where `refs/heads/release` exists, those two are `obj=Y` as well, confirmed on `mdcny-website` for `b8026b2b44`.)
  - **Reproduced `#864` directly**: `cloneSharedFramework` + `publishFixtureRelease` built a 1-parent commit `[consumer HEAD]`; `run-with-genesis.ts --genesis 5234db4668... --check` exited 1 with the exact `#864` message: `Genesis 5234db4668636cd438d31e14199d17a2cd65e601 is not on the first-parent release chain of <releaseSha>`.
  - **`wrangler-removed.fixtures.ts` with clean consumer `package.json`**: exited 0 (because it publishes `PIN_COMMIT` onto `refs/heads/release` first, putting `PIN_COMMIT` on the first-parent chain).
  - **`wrangler-removed.fixtures.ts` after adding consumer's own `devDependencies.wrangler: "^4.125.0"`** (the exact `#692` consumer state): **exited 1** (`--check package.json line does not list dep.wrangler under removed=`), because `leafRelease` was built from consumer `HEAD` and therefore kept `dep.wrangler` in the "incoming release".
  - `history-read-count.fixtures.ts`, `history-read-parity.fixtures.ts`, `release-strays.fixtures.ts`: exited 0 when `4884e34cb7` was present.
- **Unfetched scratch consumer** (fresh consumer clone with no `tamdomasource` fetched — the normal CI / clean-clone consumer shape):
  - **`history-read-count.fixtures.ts`**: **exited 1** (`FAIL`, not `SKIP`) — `baseModule` in `history-read-harness.ts` runs `git ls-tree` on `PRE_CHANGE_READER` (`4884e34cb7`) without calling `requirePinned`.
  - **`history-read-parity.fixtures.ts`**: **exited 1** (`FAIL`, not `SKIP`) — same unguarded `baseModule` call.
  - **`fixture-harness-proof.test.ts`** (part of `test:factory-update-proofs`, next to `test:factory-update` in `framework:verify:rest-b`): **exited 1** (3 pass, 1 fail) — `cloneSharedFramework(dir, OLD_BASE)` throws `fatal: unable to read tree (5234db4668...)`.

---

## 2. Audit of every `requirePinned` caller and adjacent history readers

| File | Pinned commit(s) | Publishes `WORKTREE_ROOT` `HEAD`? | Hits `#864` first-parent error in fetched consumer? | Breaks in a fetched consumer anyway? | Right precondition to run |
|---|---|---|---|---|---|
| `project-wrangler.fixtures.ts` | `OLD_BASE` (`5234db4668`) | **Yes** (as incoming release, plus runs `bun install --frozen-lockfile`, `skills:scan`, `lint` on it) | **Yes** whenever `OLD_BASE` is not on consumer `HEAD`'s first-parent chain (`#864`) | **Yes, even when `OLD_BASE` IS on first-parent** (e.g. `formspark-proof`): fails if consumer declares root `devDependencies.wrangler`, has a submodule, `workspaces`/`file:`/`git:` deps, or fails framework `skills:scan`/`lint`; burns tmpfs quota installing 3 `node_modules` trees | Framework checkout (not consumer) **and** `OLD_BASE` on first-parent chain of `HEAD` |
| `wrangler-removed.fixtures.ts` | `PIN_COMMIT` (`9646c4ba88`) | **Yes** (as `leafRelease`, parented on `oldReleaseSha` from `PIN_COMMIT`) | No (`leafRelease` -> `oldReleaseSha` -> `PIN_COMMIT`) | **Yes** (proved locally): fails whenever consumer declares root `devDependencies.wrangler`, has a submodule, or carries refused `package.json` fields/specs | Framework checkout (not consumer) **and** `PIN_COMMIT` exists as commit |
| `bun-pin-drop.fixtures.ts` | `PUBLISHED_RELEASE` (`16d679d841`), `RELEASE_GENESIS` (`b8026b2b44`) | **Yes** (as `leafRelease`, parented on `PUBLISHED_RELEASE`) | No (`leafRelease` -> `PUBLISHED_RELEASE` -> ... -> `RELEASE_GENESIS`) | **Yes**: publishes consumer `HEAD` and runs `bun install --frozen-lockfile` of consumer's root `bun.lock` into tmpfs; breaks on consumer submodules, `workspaces`/private deps, consumer `bun` dep, or disk quota | Framework checkout (not consumer), both commits exist, **and** `RELEASE_GENESIS` is on first-parent chain of `PUBLISHED_RELEASE` (note: neither commit is an ancestor of framework `HEAD` because `release` never merges into `main`) |
| `transition-single.fixtures.ts` | `OLD_BASE` (`5234db4668`) | No (checks out `OLD_BASE`, edits 2 files on top of it, publishes that) | No (`releaseSha` -> commit on `OLD_BASE` -> `OLD_BASE`) | Does not hit consumer-tree bugs, but runs a real `bun install --ignore-scripts` of Sept-2026 `OLD_BASE` deps into tmpfs on every consumer verify when fetched | Framework checkout (or at minimum `OLD_BASE` exists; shipping/running it in consumers adds cost with no consumer-specific signal) |
| `transition-five.fixtures.ts` | `OLD_BASE` (`fe45d4f079`) | No (checks out `OLD_BASE`, overlays 4 live updater paths from `WORKTREE_ROOT`) | No (`releaseSha` -> commit on `OLD_BASE` -> `OLD_BASE`) | Same as `transition-single`: does not break on consumer `HEAD`, but only tests legacy 5-skill migration from a framework historical commit | Framework checkout (or at minimum `OLD_BASE` exists) |
| **Adjacent (unguarded):** `history-read-count.fixtures.ts` | `PRE_CHANGE_READER` (`4884e34cb7`, via `history-read-harness.ts` `baseModule`) | No | No | **Fails in unfetched consumers, pre-Nov-21 fetched consumers, and `--depth 1` framework clones** (no `requirePinned` call -> plain `Error`, `FAIL`) | `PRE_CHANGE_READER` exists as commit (and framework checkout if grouped with framework-history suite) |
| **Adjacent (unguarded):** `history-read-parity.fixtures.ts` | `PRE_CHANGE_READER` (`4884e34cb7`) | **Yes** (builds 3 releases `r1..r3` from `HEAD` via `cloneSharedFramework`) | No (`r3` -> `r2` -> `r1`) | **Fails in unfetched / stale-fetch consumers and `--depth 1` framework clones** (unguarded `baseModule`); publishes consumer `HEAD` in fetched consumers | Framework checkout **and** `PRE_CHANGE_READER` exists as commit |
| **Adjacent (unguarded):** `fixture-harness-proof.test.ts` (`test:factory-update-proofs`) | `OLD_BASE` (`5234db4668`) | Yes (`cloneSharedFramework(dir, OLD_BASE)`) | No | **Fails in unfetched consumers and `--depth 1` framework clones** (`bun test` has no `FixtureSkip` handler) | Test should not depend on framework commit `OLD_BASE` (use `HEAD` or a scratch 2-commit repo) |

Also checked and confirmed consumer-safe as written:
- The ~45 synthetic `setupPair()` fixtures in `.claude/skills/admin-factory-update/test/*.fixtures.ts`: self-contained temp repos, no dependency on `WORKTREE_ROOT` history.
- `release-strip.fixtures.ts`: already skips `workflowShape` via `existsSync(path.join(WORKTREE_ROOT, MARKER))`; other sections are synthetic.
- `root-meta.fixtures.ts` and `release-strays.fixtures.ts`: inspect live `.gitignore` / tracked files; passed in scratch consumer (minor caveat: a consumer with a later negation rule in `.gitignore` could alter `git check-ignore -v` output in `release-strays.fixtures.ts`).
- `replay-consumer.ts`: not a `*.fixtures.ts` file; only invoked manually via `bun run replay:factory-update`.

---

## 3. Re-deciding Q1 of `test-portability` under signpost 3a

In `issues/chart/mirrored-seeds-617-630/forks/test-portability.md` (`## Taken`, 2026-11-13), Q1 chose **(a)** (`cloneSharedFramework` + `publishFixtureRelease` stripping `RESERVED_PATHS` + `requirePinned` checking `cat-file -e`) and rejected **(b)** recorded inputs ("ships an old execution checkout in every release") and **(c)** skipping those fixtures in consumers ("hides the update path").

Re-evaluating each option against the new evidence (`#864`, consumer git topologies, and our local reproduction):

- **Why Q1(a)'s premise fails**:
  - `test-portability.md` `## Proofs` P3 only checked that `publishRelease` stripped reserved paths on a consumer clone (explicitly noting "Limits: does not prove `planUpdate` accepts the new release") and tested pinned-commit resolution only on a framework lifecycle worktree. Neither P3, P8 (`--depth 1`), nor `update-fixture-portability` criterion 1 tested a **fetched consumer**.
  - Because `run-factory-update.ts` fetches `tamdomasource`, every updated consumer has pinned framework objects in `.git/objects`, so `cat-file -e` passes in consumers.
  - Stripping `RESERVED_PATHS` does not make a consumer `HEAD` a valid framework release candidate: its first-parent history is the consumer's (`project-wrangler` fails), its `package.json` holds consumer deps such as `devDependencies.wrangler` (`wrangler-removed` and `project-wrangler` fail), and its worktree holds consumer code (`project-wrangler` runs `skills:scan`/`lint`, and `bun-pin-drop` installs the consumer's `bun.lock`).
- **Why Q1(b)'s rejection still stands (more strongly than before)**:
  - `transition-single`, `transition-five`, `history-read-count`, and `history-read-parity` execute old framework scripts (`5234db46`, `fe45d4f0`, `4884e34c`); recording them would still ship dead historical code in every release.
  - Worse, `project-wrangler`, `wrangler-removed`, and `bun-pin-drop` assert invariants about the **framework's** own root `package.json`/`bun.lock`/worktree — which cannot be asserted against a consumer's `HEAD` even with recorded base commits.
- **Why Q1(c)'s rejection ("hides the update path") no longer holds**:
  - The updater path itself (ownership, markerless adoption, retirement, refusals, shared-root merges, lockfile staging, install recovery, history walk, release strip) is already covered in consumers by the ~45 synthetic `setupPair()` fixtures.
  - Q1(a) **already** skipped all live-tree fixtures in unfetched consumers and Q2(a) **already** skipped `workflowShape` in installed consumers (`.claude/installed-release` present). Running live-tree fixtures in fetched consumers was never intentional consumer coverage; it was a side effect of `git fetch tamdomasource` populating `.git/objects`.
  - Testing "publish this client's website as a framework release and update an old framework commit to it" does not test the update path; it tests a broken hybrid while burning `/tmp` quota and network I/O on every consumer `framework:verify`.

**Result under 3a**: Q1 flips from (a) to **not running framework-history fixtures against consumers** — either by not shipping them to consumers (4a producer fix, Fork F1-A) or by skipping them explicitly on consumer checkouts (Fork F1-B).

---

## 4. Material forks

### F1 — Where does the fix live? *(Open fork for the door; Options C and D are evidence-settled rejects)*

#### Option A (Recommended under 4a + 3a): Producer fix — stop shipping framework-history fixtures to consumers via `RELEASE_DROPS`, plus keep tightened `requirePinned` for shallow framework clones
- **Mechanism**:
  - Move the framework-history fixtures (`project-wrangler.fixtures.ts`, `wrangler-removed.fixtures.ts`, `bun-pin-drop.fixtures.ts`, `transition-single.fixtures.ts`, `transition-five.fixtures.ts`, plus `history-read-count.fixtures.ts` and `history-read-parity.fixtures.ts` if F3 is included) into a single subdirectory, e.g. `.claude/skills/admin-factory-update/test/framework-history/`. (Repo grep confirmed zero external references to any of these filenames outside `test/`.)
  - Add `.claude/skills/admin-factory-update/test/framework-history` to `RELEASE_DROPS` in `.claude/skills/admin-factory-update/scripts/release-build.ts` (the one home for what releases strip).
  - Update `run-fixtures.ts` (staying import-free) to glob `*.fixtures.ts` in `import.meta.dir` and, when present, `framework-history/`.
  - Keep `requirePinned` in `fixture-harness.ts` tightened (see F2) so `--depth 1` framework clones still report clean `SKIP`, and add a lightweight guard (e.g., `cloneSharedFramework` / `requirePinned` only usable by framework-history fixtures, or `requirePinned` also refusing an installed consumer) so a future author cannot accidentally drop a live-tree fixture in `test/` and break consumers again.
- **How consumers transition (zero migration code, per 2a)**:
  - On a consumer's next `framework:update`, `planUpdate` (`run-factory-update.ts`) sees the old `test/<name>.fixtures.ts` paths in `installed` (or `shipped` for markerless) and absent from `incoming`, so it removes them cleanly; `test/framework-history/` is stripped by `RELEASE_DROPS` and never arrives.
  - `bun run test:factory-update` runs all ~45 synthetic fixtures in consumers with **0 failures and 0 skips** and no multi-hundred-MB `bun install` churn in `/tmp`.
  - In the framework repo and lifecycle worktrees, `test/framework-history/` is present and all fixtures run with 0 skips.
- **Lifetime pitfalls (what A could break or invite later)**:
  - A future author might add a new live-tree fixture directly in `test/` instead of `test/framework-history/` (exact pattern that happened with `history-read-*` and `wrangler-removed` one week after `update-fixture-portability`). **Mitigation**: keep the `isInstalledConsumer` + chain check in `fixture-harness.ts` (or a static check in `run-fixtures-proof.test.ts` / `fixture-harness-proof.test.ts` that no file directly under `test/*.fixtures.ts` imports `cloneSharedFramework`, `requirePinned`, or `baseModule`).
  - `publishFixtureRelease` stripping `RESERVED_PATHS` becomes redundant for consumers if no consumer runs it — under 2a ("the leaf deletes tests it makes redundant"), check whether `fixture-harness-proof.test.ts`'s consumer-shape test still earns its keep or stays as a small guard for dirty framework worktrees (a framework worktree can have untracked `.spec/`, though `git read-tree` only reads tracked files).
  - `transition-five.fixtures.ts` copies `.claude/skills/admin-factory-update` into `frameworkDir` and publishes through `publishFixtureRelease`, which uses `RELEASE_DROPS`, so `test/framework-history/` is dropped from its test release consistently; verify `ownedFiles`/`assertOwnedMatchesRelease` still passes unchanged.
  - Relative imports in moved fixtures change from `./fixture-harness` to `../fixture-harness` (and `WORKTREE_ROOT` stays resolved in `fixture-harness.ts`, NOT recomputed in the moved files!). Note `project-wrangler`, `wrangler-removed`, `transition-single`, and `transition-five` already import `WORKTREE_ROOT` from `fixture-harness.ts` rather than computing it from `import.meta.url`.

#### Option B: Harness skip guard — keep shipping all fixtures, skip in installed consumers and when ancestry/chain preconditions fail
- **Mechanism**:
  - Export one `isInstalledConsumer(root = WORKTREE_ROOT)` predicate from `fixture-harness.ts` (checking `existsSync(path.join(root, MARKER))`) and reuse it in `release-strip.fixtures.ts` (2a: one home per fact).
  - Update `requirePinned` (or add a framework-checkout check inside it) to throw `FixtureSkip` when: (1) `isInstalledConsumer(WORKTREE_ROOT)` is true, (2) any required commit object is absent, or (3) a required chain commit is not on `git rev-list --first-parent <tip>` (see F2).
  - Wire `history-read-harness.ts` `baseModule` through `requirePinned` so `history-read-count` and `history-read-parity` skip cleanly too.
- **What B gives**: minimal diff, no file moves, no `RELEASE_DROPS` expansion, preserves the exact `SKIP <file>: <reason>` output contract of `update-fixture-portability`.
- **Lifetime pitfalls (what B could break or invite later)**:
  - **4a tension**: consumers keep receiving files whose only valid behavior in a consumer is to skip; every future fixture that touches `WORKTREE_ROOT` history or `HEAD` must remember to call the harness guard, and `history-read-*` already proved authors forget within days.
  - **Subtle `bun test` trap**: `cloneSharedFramework` itself cannot unconditionally throw `FixtureSkip` on consumers unless `fixture-harness-proof.test.ts` (which runs under `bun test`, where `FixtureSkip` is a failure) is adjusted.
  - **Markerless fetched consumer edge case** (`Dr. V Wellness` shape): `MARKER` is absent before first adoption; only the first-parent check catches `project-wrangler` there, while `wrangler-removed` and `bun-pin-drop` would still run if a markerless consumer ever had the new fixtures.

#### Option C *(Evidence-settled: reject)*: Drop the entire `.claude/skills/admin-factory-update/test/` directory in `RELEASE_DROPS`
- **Why evidence settles rejection**:
  - `package.json` is shared verbatim into consumers via `root-files.ts` and wires `test:factory-update` and `test:factory-update-proofs` directly into `framework:verify:rest-b`. Dropping `test/` breaks `bun run test:factory-update` and `bun run framework:verify` with `ENOENT` in every consumer unless `package.json` is forked or rewritten at release time (violating 2a "one home per fact" and changing consumer verify gating).
  - `.claude/skills/test-verify/test/spaced-checkout.test.ts` (in `test:meta-content-coverage`, part of `framework:verify:core`) explicitly copies `test/fixture-harness.ts`, `test/release-publisher.ts`, and `test/run-with-genesis.ts` from `admin-factory-update/test/`. Dropping `test/` breaks `spaced-checkout.test.ts` in consumers.

#### Option D *(Evidence-settled: reject)*: Fix fixture setup so live-tree fixtures run and pass in fetched consumers
- **Sub-option D1 (set `refs/heads/release = OLD_BASE` before `publishFixtureRelease` in `project-wrangler.fixtures.ts`)**:
  - Fixes only the first-parent error; consumer `HEAD` is still published as the incoming release. Fails immediately on any consumer carrying root `devDependencies.wrangler` (proved locally on `wrangler-removed`), consumer submodules, `workspaces`/`file:`/`git:` specs, or consumer files failing `skills:scan`/`lint`, and collapses the real multi-commit provenance walk in `project-wrangler` down to a 1-hop chain.
- **Sub-option D2 (check out `<installed-release>^2` or `tamdomasource/main` instead of `HEAD` when in a consumer)**:
  - Still fails/skips in unfetched or shallow-fetched consumers (so skip logic is still required).
  - Silently ignores local edits if anyone runs `test:factory-update` to test a change in the consumer checkout.
  - Re-tests an immutable upstream framework commit already verified by framework CI, burning network and `/tmp` disk quota on multiple full `bun install` runs inside consumer `framework:verify` (note `#864` itself hit disk quota on one of its three runs).

---

### F2 — Exact `requirePinned` contract *(Evidence-settled)*

Whether F1 takes Option A (for shallow framework clones + defense-in-depth) or Option B (primary fix), git's graph forces a specific contract — **a naive "every pinned commit must be on `HEAD`'s first-parent chain" check would break `bun-pin-drop.fixtures.ts` in the framework repo itself**:

- Verified in `/home/ivan/Work/infra/tamdoma/framework`:
  - `5234db4668` (`OLD_BASE`), `fe45d4f079` (`OLD_BASE`), `9646c4ba88` (`PIN_COMMIT`), `4884e34cb7` (`PRE_CHANGE_READER`): all `first-parent of HEAD: YES`.
  - `16d679d841` (`PUBLISHED_RELEASE`) and `b8026b2b44` (`RELEASE_GENESIS`): both `ancestor of HEAD: NO`, `first-parent of HEAD: NO` (the `release` branch commits parent on `[prev_release, main]` and never merge back into `main`).
- Therefore `requirePinned` needs two distinct check shapes (or an optional `{ tip, ancestor }` chain requirement alongside plain commit-existence checks):
  1. **Commit exists**: `git cat-file -e <sha>^{commit}`.
  2. **On first-parent chain of `<tip>`**: `git rev-list --first-parent <tip>` contains `<sha>` (using the exact same `rev-list --first-parent` predicate `run-factory-update.ts` `readShippedTuples` enforces — not `merge-base --is-ancestor`, which accepts second-parent side merges that `readShippedTuples` refuses!).
     - `project-wrangler`: `OLD_BASE` on first-parent of `HEAD`.
     - `bun-pin-drop`: `RELEASE_GENESIS` on first-parent of `PUBLISHED_RELEASE` (catches shallow release fetch where `PUBLISHED_RELEASE` exists without its full first-parent chain to `RELEASE_GENESIS`).
     - `wrangler-removed`, `transition-single`, `transition-five`, `history-read-*`: commit existence of their pinned SHA (plus framework-checkout guard when publishing `HEAD`).
- Also note: `git rev-list --first-parent --ancestry-path` does NOT exist as a single-exit-code probe for first-parent membership; streaming/checking `git rev-list --first-parent <tip>` (or `git rev-list --first-parent <sha>^! <tip>`? No — `<sha>^!` excludes `<sha>` and its ancestors, which still walks everything else; checking line membership in `rev-list --first-parent <tip>` matches `readShippedTuples` directly and finishes in a few milliseconds on framework's ~few-thousand-commit `main`/`release` chains).

---

### F3 — Include the 3 unguarded history readers in the same leaf? *(Open fork; strong yes)*

Our inspection uncovered three additional consumer failures in the exact same `framework:verify:rest-b` lane:
1. `history-read-count.fixtures.ts` (`history-read-harness.ts` `baseModule` -> `PRE_CHANGE_READER` unguarded -> fails in unfetched consumers and `--depth 1` clones).
2. `history-read-parity.fixtures.ts` (same unguarded `baseModule` + `cloneSharedFramework(frameworkDir, "HEAD")`).
3. `fixture-harness-proof.test.ts` (`test:factory-update-proofs`: `cloneSharedFramework(dir, OLD_BASE)` -> fails in unfetched consumers and `--depth 1` clones).

- **Option 3A (Recommended)**: Fix all three in the same leaf. Same mechanism, same directory, same verify lane, tiny diff (`fixture-harness-proof.test.ts` can verify `cloneSharedFramework` against `HEAD` or a scratch 2-commit repo instead of hardcoded `OLD_BASE`; `history-read-count`/`history-read-parity` join `test/framework-history/` under F1-A or call `requirePinned` in `baseModule` under F1-B).
- **Option 3B**: Leave `history-read-*` and `fixture-harness-proof.test.ts` out of this leaf and file a follow-up seed. Risk: `test:factory-update` and `test:factory-update-proofs` remain red in unfetched consumers and `--depth 1` clones right after this leaf closes.

---

### F4 — Leaf split *(Evidence-settled: one leaf)*

This is **one leaf** under either F1-A or F1-B. Every affected file lives under `.claude/skills/admin-factory-update/` (`scripts/release-build.ts` if F1-A, `test/fixture-harness.ts`, `test/run-fixtures.ts`, the live-tree fixtures, `test/history-read-harness.ts`, `test/fixture-harness-proof.test.ts`, `test/run-fixtures-proof.test.ts`, and optionally `test/release-strip.fixtures.ts` for shared `isInstalledConsumer`). Done-criteria can be proved in one leaf pass against: (1) framework main checkout (all fixtures pass, 0 skips), (2) fetched consumer scratch repo including consumer `devDependencies.wrangler`, (3) unfetched consumer scratch repo, and (4) `--depth 1` framework clone.

---

## 5. Practitioner questions & lifetime pitfalls

- **Git first-parent vs general ancestry**: `merge-base --is-ancestor` is **wrong** for checking `readShippedTuples`'s precondition. `readShippedTuples` walks `git rev-list --first-parent <incoming>` specifically (and `history-read-refusals.fixtures.ts` tests that a second-parent merge ancestor is refused). Any provenance skip check must test first-parent membership, not general ancestry.
- **Shared clones (`--shared`) and alternates**: `cloneShared` writes `.git/objects/info/alternates` pointing to `WORKTREE_ROOT/.git/objects` (so no objects are copied into `/tmp`), and a `--shared` clone of a `--shared` clone chains alternates cleanly. **Pitfall**: `cloneSharedFramework` checks out `HEAD` as `refs/heads/main`, NOT `tamdomasource/main`, and leaves `refs/heads/release` unset — so any fixture that calls `publishFixtureRelease` without first pinning `refs/heads/release` inherits `WORKTREE_ROOT`'s `HEAD` first-parent chain!
- **Two different runners, two different skip semantics**:
  - `run-fixtures.ts` (`test:factory-update`) catches `error.name === "FixtureSkip"` and prints `SKIP`, exiting 0.
  - `bun test` (`test:factory-update-proofs`, running `fixture-harness-proof.test.ts` and `run-fixtures-proof.test.ts`) treats ANY thrown `Error` — including `FixtureSkip` — as a test **FAIL**. Never let `FixtureSkip` leak into a `bun test` test body without handling it, and don't make `cloneSharedFramework` throw `FixtureSkip` unconditionally if `fixture-harness-proof.test.ts` still calls `cloneSharedFramework` in consumers!
  - `run-fixtures.ts` MUST stay import-free because `run-fixtures-proof.test.ts` copies `run-fixtures.ts` alone into a temp directory (`copyFileSync(RUNNER_SOURCE, ...)`).
- **Disk quota & network in consumers**: `project-wrangler` (3 installs: `wrangler ^4.125.0`, `wrangler 4.54.0` self-install, and full root `--backend=copyfile`), `bun-pin-drop` (2 full root installs including `ffmpeg-static`), and `transition-single` (1 old root install) are the heaviest tmpfs/network consumers in `test:factory-update`. Removing them from consumer runs (F1-A) or skipping them in consumers (F1-B) directly eliminates the disk-quota pressure `#864` noted.
- **Future drift**: Seven days after `update-fixture-portability` landed (Nov 15), two new leaves (`wrangler-removed` Nov 19, `history-read-*` Nov 22) shipped new history-dependent fixtures into `test/` — one without `requirePinned` at all, one breaking on consumer `devDependencies.wrangler`. Whichever option is chosen, adding a cheap structural guard (under F1-A: asserting no file directly under `test/*.fixtures.ts` imports `cloneSharedFramework`/`requirePinned`/`baseModule`; under F1-B: making `cloneSharedFramework` and `baseModule` enforce the guard internally) prevents the third recurrence.
- **No accidental consumer-file leakage (N1)**: All proof repos in the leaf must be purely synthetic (created in `tmpdir()` from framework `HEAD` + synthetic consumer commits); never copy any file from `/home/ivan/Work/personal/MDConsultingNY/`.

---

## 6. Outside operations a leaf would call

Every external operation a leaf's code or proofs will invoke (all free, no credentials/keys needed):

1. **Local `git` subprocesses** (offline, temp dirs only): `init`, `clone --shared --no-checkout`, `clone --depth 1`, `fetch` (local path via `insteadOf` or local remote), `archive`, `checkout`, `update-ref`, `commit`, `commit-tree`, `read-tree`, `write-tree`, `ls-tree`, `rev-list --first-parent`, `cat-file -e`, `status`, `diff`, `check-ignore`.
2. **`bun` / `bun test` subprocesses**:
   - `bun run test:factory-update` (runs `run-fixtures.ts`)
   - `bun run test:factory-update-proofs` (runs `run-fixtures-proof.test.ts` and `fixture-harness-proof.test.ts`)
   - `bun run framework:verify:cheap` / `skills:scan` / `lint` / `spaced-checkout.test.ts`
3. **Real npm registry / binary downloads during full `test:factory-update` in the framework checkout** (already performed by the existing fixtures; free, no auth):
   - `project-wrangler.fixtures.ts`: `bun install` (`wrangler ^4.125.0`), `assertWranglerVersion("4.54.0")` self-install (`wrangler 4.54.0`), `bun install --frozen-lockfile --backend=copyfile`.
   - `bun-pin-drop.fixtures.ts`: `bun install --frozen-lockfile --ignore-scripts` (at `16d679d841`), `run-factory-update.ts` rebuild (`bun install --frozen-lockfile`, downloading `ffmpeg-static` binary).
   - `transition-single.fixtures.ts`: `bun install --ignore-scripts` (at `5234db4668`).
   - (Note: in scratch consumer proofs under F1-A or F1-B, none of these 3 fixtures run, so consumer-shape proofs are 100% offline/fast unless a synthetic `install*` fixture uses the local bun cache / npm registry.)
4. **`python3`** (local, offline): invoked by `release-strays.fixtures.ts` (`export-tool.py reorder`).
5. **No paid operations, no GitHub API calls, no network `git fetch`**, and no keys or secrets (`Needs`: none).

---

## 7. Not inspected

- **Reporter's exact `MDConsultingNY/mdconsultingny` checkout at release `099c8813`**: not on this host; the local clone `/home/ivan/Work/personal/MDConsultingNY/mdcny-website` is at older release `ea4d094a` (inspected read-only for git remote/ref/root shape only).
- **Full end-to-end execution of `project-wrangler.fixtures.ts`, `bun-pin-drop.fixtures.ts`, and `transition-single.fixtures.ts` inside the scratch consumer**: skipped running their live npm `bun install` steps in the map probe to keep the probe offline and fast; `#864`'s exact failure in `project-wrangler.fixtures.ts` was reproduced directly by calling `publishFixtureRelease` + `run-with-genesis.ts --genesis 5234db4668... --check` on the scratch fetched consumer, and `wrangler-removed.fixtures.ts`, `history-read-count.fixtures.ts`, `history-read-parity.fixtures.ts`, `release-strays.fixtures.ts`, and `fixture-harness-proof.test.ts` were executed directly.
- **`issues/closed/fixture-clock/`**: checked directory listing (`discard-audit-stamp` only — unrelated to `update-fixture-portability`, which lives under `issues/closed/portable-framework-tests/update-fixture-portability/`).
