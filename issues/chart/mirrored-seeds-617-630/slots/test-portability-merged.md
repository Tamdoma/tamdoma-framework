# Merged notes: test-portability

Sources: slots/test-portability-{A,B,C,D}.md, all blind. Framework HEAD moved bd0c54cfd7 → 033322bc19 during the exchange; B checked its target files unchanged through 033322bc19. Tags name the slots that wrote the line. A re-checked two disputed facts at 033322bc19 (marked "A checked").

## Cross-cutting evidence

- E1 Consumer object stores are not a dependable source of framework history: 0 of 4 local consumers hold `16d679d841` (bun-pin-drop `PUBLISHED_RELEASE`); 3 hold `OLD_BASE` `5234db4668`; clinique-la-roya holds neither, nor the commit its own marker names (D).
- E2 The multi-GB leak is the object store copied into tmpfs: plain `--no-checkout` clone of a consumer 182 MB, `--shared --no-checkout` 108 KB (D). `--shared` resolves the three old commits here with zero local packs (B).
- E3 `publishRelease(dir, { drops: [...RELEASE_DROPS, ".spec", ".claude/installed-release"] })` on a shared clone of a real consumer built a release with 0 reserved paths; 793 consumer-owned files (34.5 MB) ride along (D). The `drops` parameter already exists in `publishRelease` and `buildReleaseCommit` (C,D).
- E4 2 of 4 consumers (Stopsol, formspark-proof) still track a stale pre-strip `release-branch.yml` with inline plumbing (D).
- E5 `os.tmpdir()` in bun follows `process.env.TMPDIR` set at run time; `run-fixtures.ts` imports every fixture in one process (D).

## Q1 fixture framework repo (#618, #629)

- (a) one harness helper: `git clone --shared --no-checkout` of the live root, release built without the updater's reserved paths (A,C,D). Variants: commit HEAD tree minus reserved paths (A); extend the existing `publishRelease` drops with the reserved set (C,D). Reserved set exported once from `run-factory-update.ts` so test and updater share one record (A,D). The second clone (consumer side) must also be `--shared` (D).
- Named visible skip when a pinned old object (`PUBLISHED_RELEASE`, `OLD_BASE`) is absent, counted in the runner summary (C,D). By E1 this means bun-pin-drop skips in every inspected consumer (D's data).
- (b) controlled repos built from recorded historical inputs, fixture-local commit ids, original SHAs as provenance (B). Cost: the transition fixtures run the old updater from a full `OLD_BASE` checkout, 6,295 files / 26.5 MB, shipped in every release (D); duplicates history already in the release chain (C). B's condition: if the operator accepts full source history as the supported environment, (a) is defensible but must say so.
- (c) skip in consumers: rejected, hides the update path where updates land (A,B,C,D).
- Restrict the fixture tree to framework-owned paths: measure first, allowlist from the installed release tree if size bites (C); rejected because the marker commit can be missing (E1) (D).
- Pitfalls: consumer files ride along (E3) (B,C,D); `--shared` breaks if the source prunes during the run (A); the fixture publishes HEAD, not working files (D); runner imports all fixtures into one process, so the helper holds no state (C); the fixtures' real registry installs fail offline for a transport reason (C,D unasked).

## Q2 release-strip Criterion 2 (#618)

- (a) visible named skip, keyed on the consumer marker `.claude/installed-release` present, so a framework checkout missing the workflow still fails (A,C,D). Marker key also needed because 2 of 4 consumers still track a stale workflow and would fail (E4) (D). B: skip when absent, with the source-checkout limit stated.
- `section()` prints PASS when its callback returns, so the skip must be a represented result, not a print-and-return (B).
- Split: the standalone half (builder runs from the command string in a package-free repo) keeps running everywhere using the asserted command constant (C).
- (b) embedded text rejected: tests a copy (A,B,C,D). (c) delete rejected: nothing else checks the workflow delegates to the builder; without it the miss surfaces only as a consumer's `issues reserved` refusal after publish (B,C,D).
- Unasked: should the updater remove the stale workflow from old consumers (D)? Nothing proves the GitHub job still runs the file (C).

## Q3 temp roots (#618)

- Count differs: 10 files with no `finally` (A,C); 17 files / 19 `mkdtempSync` sites, 8 with a `finally` (D).
- (a) helper owns the root, scoped callback with `finally`, fixtures migrate to it (A,B).
- Runner-owned registry: helper registers roots under one per-run parent, runner deletes after each import including throws (C).
- Runner-only, no fixture edits: `run-fixtures.ts` makes `factory-update-run-<pid>`, sets `TMPDIR` before imports (E5), removes it in `finally` and on SIGINT/SIGTERM, sweeps dead-pid siblings at start; the only option that covers SIGKILL (D).
- (b) per-file `try/finally` rejected (A,B,C,D).
- Pitfalls: `finally` never covers SIGKILL, Q1's `--shared` bounds what leaks (A,B,C,D); cleanup must bind to the exact created root, no broad `/tmp` scavenging (B); nested cache and shim dirs outside the main root (B unasked); keep the failing root's path in output for debugging (C,D); a fixture run alone gets no runner cleanup (D); compute the log dir before changing `TMPDIR` (D).

## Q4 recording binding (#622)

- (a) rubric content id in each `evidence.json`, pin compares it with the current file's id; commit fields stay provenance and are no longer asserted (A,B,C,D). Value today `c3b6e4e188` for all four (A,D).
- The producer changes too: `run-unit-outcome-proof.ts` `runKind`, and whoever writes `re_derived` (no writer found) must write the id, or the next recording recurs (B,D).
- Hashing: `git hash-object --no-filters` (B); in-process sha1 of `blob <len>\0` + bytes, no git needed (C,D); plain sha256 acceptable (C).
- Per-case honesty check before stamping: show each case's session-time rubric blob equals today's where reachable, else re-record or name it as carried on the re-derivation record (C).
- (b) rejected: a reachable ancestor is still absent in depth-1 clones, and every rubric-touching rebase pays a re-bind (A,B,C,D). (c) rejected: paid, bytes unchanged (A,B,C,D).
- Unasked: grep other unit-outcome fixtures for revision-bound assertions (C); does a rubric edit that keeps judgments need re-record or re-bind (D)?

## Q5 print-plan on a dirty tree (#627)

- (a) test builds from a clean `--shared` scratch source, refusal kept (A, lean). D's second choice. Cost: the driver has no source-root flag, so the test runs a scratch copy of the driver, testing HEAD not working files (C,D).
- (b) archive as sole source: source `TRAP_SOURCE` and `seedFixtureNetwork`'s default inputs from the archive, then remove the refusal (B).
- (b) narrowed: opt-out option on `createReplayConsumer` passed only by print-plan, refusal kept for capture/replay/trial (C).
- Scope the refusal: `git status --porcelain -- .claude`, the only tree read live after the archive (D). A checked at 033322bc19: the live reads are `TRAP_SOURCE` (`.claude/workflow/scripts/lib/`) and `seedFixtureNetwork`'s default `fixtureRoot` (`.claude/workspaces/seo/satellite-network/test/fixture-network`), both under `.claude`.
- Audit disagreement: C counted one post-extract live read (`TRAP_SOURCE`); B also found `seedFixtureNetwork` defaulting to live `FRAMEWORK_ROOT` (A checked: B is right).
- Pitfalls: removing the refusal while trap/seeds stay live binds uncommitted bytes to a commit label (B,D); a non-HEAD `options.revision` already mixes revisions today (B); an opt-out flag defaulting wrong at a future call site (C); untracked `.claude` files would still refuse under D's scope (D); `context-acceptance-consumer.ts` has a different `DirtyWorktreeError`, leave it (B). Any narrowed or removed refusal is a needs-sheet row (B,C,D).
- Unasked: print-plan does not forward `parsed.revision` and calls `acceptConsumerTrust` though it launches no model (B); why print-plan needs `bun install` at all (C); should a consumer run this test (D)?

## Q6 grep scope (#619)

- (a) `':!issues'` (A,B,C): issues/ is the one history tree, already named non-live by `RELEASE_DROPS` (C); an allowlist misses future live roots and root docs (B,C).
- (b) `-- .claude package.json` (D): a positive scope cannot be broken by the next history folder (`learnings/`, `docs/`) or consumer-owned content.
- (c) rejected (A,B,C,D).
- Evidence: 26 hits, all under `issues/` (A,B,C,D); 0 under `.claude`/`package.json` (D); consumers: clinique-la-roya 5 hits all in `issues/` (D).
- Pitfalls: in a consumer `git grep` also searches consumer-owned files; accept until observed (C); keep the concatenated needle (B,D).
- Unasked: other tests that grep the whole tree (C,D); does any production command read `issues/` (B)?

## Q7 lighthouse path (#625)

- Test reads to end of line (A,B,C,D); trim CR (B,C); also assert the captured path exists (C).
- Changing gate output rejected (A,B,C,D). Only reader of that line is this test (C,D).
- Proof must show Lighthouse resolves inside the spaced tree, not via a symlinked `node_modules` (B). Needs Chrome and installed deps (D).

## Q8 wrangler fixture bun (#630)

- (a) shim calls quoted `process.execPath` in sh and cmd variants, unused `dirs` deleted (A,B,C,D).
- Producer differs: `writeWranglerWrapper` in `deploy-core.test.ts` (C,D); the selected test calls `_helpers/site-fixture.ts` `createFixture`, whose sh/cmd wrappers invoke bare `bun`, and `createShutdownFixture` has the same pattern (B). A checked at 033322bc19: the test "wrangler runs the project-local binary with a wrangler-free PATH" uses `createFixture`; B is right.
- (b) rejected: bun's directory can hold a global wrangler (A,B,D); keeps a host dependency (C). (c) rejected (B,C,D).
- Keep the decoy-not-called assertion (B,C). Unasked: `project-wrangler.fixtures.ts` has the (b) weakness, same leaf or leave (D)?

## Where slots differ

1. Q1 (a) with skip (A,C,D) vs (b) recorded inputs (B). Hinges on whether consumers without framework history must run the update fixtures (B's unasked).
2. Q3 per-fixture helper (A,B) vs runner registry (C) vs runner `TMPDIR` plus sweep (D).
3. Q4 hashing method: `git hash-object --no-filters` (B) vs in-process (C,D).
4. Q5 four positions: clean scratch source (A), archive-only plus remove refusal (B), print-plan opt-out (C), `.claude`-scoped refusal (D).
5. Q6 exclude `issues` (A,B,C) vs include `.claude package.json` (D).
6. Q8 which wrapper producer is fixed (B corrects C,D).
