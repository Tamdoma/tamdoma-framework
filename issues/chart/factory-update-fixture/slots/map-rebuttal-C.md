# Map Rebuttal (Slot C): factory-update-fixture

## 1. Direct answer on K1: does O3 change what a consumer verifies in a way the goal or a lock forbids?

**No — neither the goal nor any lock in force forbids O3, and O1 does not actually meet the goal for real consumers.**

- **Goal (`INTAKE.md` `## Scope`)**: "`test:factory-update` passes in a consumer that has fetched the framework." Under O3, `bun run test:factory-update` still runs and passes in every consumer (executing all ~45 synthetic `setupPair()` updater fixtures in `admin-factory-update/test/` with 0 failures and 0 skips).
- **Locks (`forks/signposts.md` `## Taken`, 2026-11-24)**:
  - The "every change to what blocks is the operator's" rule B invokes (`map-B.md` K1 O3) was **4a of the 2026-11-12 chart** (`mirrored-seeds-617-630/forks/test-portability.md` `## Carries`), where it gated whether consumer phases keep running `framework:verify` at all. This session's **4a** is *"fix at the producer: remove the option or rule that makes the miss, add a check only where the producer cannot prevent it"*, and session mode is **1a full autopilot**.
  - Even under the 2026-11-13 chart, Q1(a) already skipped all 5 live-tree fixtures in unfetched consumers (34 of 36 host consumers, B E4) and Q2(a) already skipped `release-strip.fixtures.ts` `workflowShape` in every installed consumer (`.claude/installed-release` present) without treating either as a blocked change to consumer verification.
  - Under **3a** (re-decide on new evidence) and **2a** (one home per fact; new walks only, no migration code), `RELEASE_DROPS` in `scripts/release-build.ts` is already the single home for framework-only files not shipped to consumers, and `planUpdate` (`scripts/run-factory-update.ts`) removes the old files on consumer update with zero migration code.
- **Why B's strongest point against O3 misfires**:
  - B's `map-B.md` K1 O3 claims `package.json` `test:factory-update` and `framework:verify:rest-b` name those fixtures. They do not: `package.json` calls `run-fixtures.ts`, which globs `*.fixtures.ts` dynamically (`readdirSync`). Only `test:factory-update-proofs` names `run-fixtures-proof.test.ts` and `fixture-harness-proof.test.ts`, which stay in `test/` under O3. And `transition-five.fixtures.ts` publishes through `publishFixtureRelease`, which applies `RELEASE_DROPS`.
  - What O1 leaves consumers "verifying" in `project-wrangler`, `wrangler-removed`, and `bun-pin-drop` is **not** a consumer update invariant — it publishes the consumer's own `HEAD` tree as an incoming framework release and asserts framework-only invariants (`removed=dep.wrangler`, framework `skills:scan`/`lint`, `bun install --frozen-lockfile` of consumer `bun.lock`). B's own E3 tested only *"a pure framework tree with no site files"*, and B R2 acknowledges the exact consumer-content failure we reproduced on `wrangler-removed.fixtures.ts` (exit 1 when consumer `package.json` declares root `devDependencies.wrangler`, the `#692` consumer state — which also breaks `project-wrangler.fixtures.ts` C1 even with V2 applied).
  - One honest caveat on O3: `transition-single` and `transition-five` do not publish consumer `HEAD` (they only burn an `OLD_BASE` `bun install` in `/tmp` on `transition-single`). Even if the door kept those two shipped, O1 still fails the goal for consumer-`HEAD`-publishing fixtures (`project-wrangler`, `wrangler-removed`, `bun-pin-drop`).

## 2. Disagreements, precision fixes, and missing items in `map-merged.md`

- **K1 O1 (`map-merged.md` `## Fork K1`) understates what O1/V2 breaks**:
  1. Even with V2 (`commit-tree HEAD^{tree} -p OLD_BASE`), `project-wrangler.fixtures.ts` itself still breaks in a consumer that carries root `devDependencies.wrangler` (published into the fixture release -> C1 `planPackage` refuses `dep.wrangler` or changes the spec) or consumer files/configs failing C6 (`bun install --frozen-lockfile --backend=copyfile`, `skills:scan`, `lint`, or submodules/refused `package.json` fields in `root-files.ts` `planPackage`). B's E3 scratch had no site files (`map-B.md` E3).
  2. V2 collapses `project-wrangler.fixtures.ts`'s provenance walk from full `OLD_BASE..HEAD` history to a 2-commit chain **inside the framework repo too**, dropping all mid-history shipped tuples (`map-B.md` K2 notes this, omitted in `map-merged.md`).
- **Missing from K1 O2 (`map-merged.md` `## Fork K1`) — `release` branch is not an ancestor of `HEAD`**:
  - In `/home/ivan/Work/infra/tamdoma/framework`, `PUBLISHED_RELEASE` (`16d679d841`) and `RELEASE_GENESIS` (`b8026b2b44`) are **not** ancestors of `HEAD` (`release` never merges into `main`). Any `requirePinned` first-parent check (under O2 or O3's shallow-clone guard) must test `OLD_BASE` on `rev-list --first-parent HEAD` for `project-wrangler`, and `RELEASE_GENESIS` on `rev-list --first-parent PUBLISHED_RELEASE` for `bun-pin-drop` — never `HEAD` for both.
- **Adjacent line (`map-merged.md` `## Per caller`) precision on `fixture-harness-proof.test.ts`**:
  - In an unfetched consumer, `requirePinned(dir, [ZERO, OLD_BASE])` actually **passed** (short-circuiting on `ZERO`); the failing case (3 pass, 1 fail) is `cloneSharedFramework(dir, OLD_BASE)`.
- **Missing from K3 (`map-merged.md` `## Fork K3`)**:
  - `fixture-harness-proof.test.ts` (`test:factory-update-proofs`, same `framework:verify:rest-b` lane) is listed under `## Per caller` Adjacent but omitted from K3's scope options.
  - Also, `history-read-count` and `history-read-parity` (`history-read-harness.ts` `baseModule`) fail not only in unfetched/depth-1 clones, but also in **fetched** consumers whose `tamdomasource` fetch predates `PRE_CHANGE_READER` (`4884e34cb7`, 2026-11-21) — e.g. `mdcny-website`, where `5234db4668` is present and `4884e34cb7` is absent.
- **Minor omission in `## Outside operations`**:
  - `python3` (local, offline) is also invoked by `release-strays.fixtures.ts` (`export-tool.py reorder`) during a full `test:factory-update` run.
