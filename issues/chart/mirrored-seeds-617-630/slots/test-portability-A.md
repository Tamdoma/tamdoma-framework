# test-portability notes, slot A

Written before reading B, C, D notes for this fork.

## Q1 fixture framework repo (#618, #629)

- Pick (a), shaped: one harness helper in `fixture-harness.ts` makes the fixture framework repo with `git clone -q --shared --no-checkout <live root>` (objects by alternates, no copy of a multi-GB store), then commits `main` as HEAD's tree minus the updater's reserved paths (`.spec`, `issues`, `.claude/installed-release`) with HEAD as parent, and checks it out. Every fixture that clones `WORKTREE_ROOT`/`LIVE_ROOT` (bun-pin-drop, project-wrangler, transition-single, transition-five) calls it. The reserved list is read from the updater (export `reservedPaths`' names or a shared constant), one record (7a). Cost: four fixtures edited; `reservedPaths` takes a `Tree`, so the names need a small export.
- Keeps history: bun-pin-drop needs `PUBLISHED_RELEASE` 16d679d841 reachable by SHA; `--shared` keeps every object of the live repo reachable. Inspected `bun-pin-drop.fixtures.ts` setup (clone, `cat-file -t PUBLISHED_RELEASE`, `update-ref refs/heads/release`).
- Rejected (b): recorded old-release inputs are a second copy of history to keep in sync; more parts. Rejected (c): skipping hides the update path in exactly the repos that receive updates (signpost 1a tie-break: the update path goes first).
- Evidence: better-than-training, `run-factory-update.ts` `reservedPaths` (refuses `.spec`, `issues`, marker), `release-build.ts` `RELEASE_DROPS`, fixture setups, read 2026-11-13.
- Pitfalls: a `--shared` clone breaks if the source repo prunes objects while the fixture runs (the fixture is short-lived; record as a limit). A commit whose parent is the consumer's HEAD carries the consumer's history into the release chain; `publishRelease` parents are `[previous release, ref]`, so check that a consumer HEAD as parent is acceptable to `planUpdate` (proof below).
- Done-criterion and proof: `bun run test:factory-update` passes in a scratch consumer copy that tracks a `.spec/` file and `.claude/installed-release` and has no release-branch workflow, and in the framework checkout. Cheapest check: a scratch `git clone --shared` of a real consumer on this machine (signposts allow a scratch consumer copy), run there.

## Q2 release-strip Criterion 2 (#618)

- Pick (a): `workflowStep` prints a named SKIP line and passes when `.github/workflows/release-branch.yml` is absent from the repo root, and runs unchanged when present. The workflow is a framework-only file by design (every release drops it), so its absence in a consumer is a known shape, not invalid input. Cost: one branch.
- Rejected (b): embedding workflow text tests a copy, not the file GitHub runs. Rejected (c): nothing else checks that the workflow calls the shared builder (the workflow runs only on GitHub).
- Pitfall: a skip that also fires in the framework repo would hide a deleted workflow; the skip keys on the release marker `.claude/installed-release` being present, not on the file being absent, so a framework checkout without the file still fails.

## Q3 temp roots (#618)

- Pick (a): the same helper owns the temp root (`mkdtempSync` plus cleanup in `finally`), and all 10 fixture files use it. With Q1's `--shared` clone, what can leak after SIGKILL is a working tree, not a full object store.
- Rejected (b): ten copies of the same cleanup (3a).
- Proof: a fixture forced to throw after setup leaves no `factory-transition-*`/`bun-pin-drop-*` directory under its TMPDIR.

## Q4 recording binding (#622)

- Pick (a): each rendered-review `evidence.json` records the rubric's git blob id (`rubric_blob`), and the pin test compares it with `git hash-object` of the current rubric; `source_revision` and `re_derived.revision` stay as provenance and the test stops resolving commits. The test only ever compared rubric bytes (`check-unit-outcome-proof.test.ts` "recording revisions pin the current rubric"), so a content id proves the same property without a commit object that a rebase can orphan. The current blob at HEAD, `97d9a9ebb51d` and `971da2a614` is `c3b6e4e188` (A, `git rev-parse <rev>:<rubric>`, 2026-11-13), so all four recordings get `c3b6e4e188` with no re-record.
- Rejected (b): re-binding to an ancestor fixes today, and the next merge rebase orphans the next binding (label-lines needed two re-binds on 2026-11-13). Rejected (c): paid sessions to prove bytes that a hash proves.
- Pitfall: `re_derived` is written by hand (no script writes it), so the leaf must change the test text that tells an author how to satisfy the pin.
- Proof: the pin test passes in a depth-1 clone of the leaf head, and fails after one byte of the rubric changes.

## Q5 print-plan on a dirty tree (#627)

- Lean (a): the test runs the driver against a clean source made by `git clone --shared` at HEAD, and the driver keeps its dirty refusal (it guards capture provenance: evidence names a revision; a dirty tree means the operator meant to test code the revision does not hold). Open: `createReplayConsumer(evidenceDir)` takes its source root from the driver's own location, so the test may need to spawn the clone's driver; check whether the driver needs `node_modules` in the clone.
- Rejected (b): weakens a deliberate refusal for real runs to fix a test.
- Proof: the test passes with an unrelated uncommitted file in the checkout; the driver still refuses a dirty source in its own test.

## Q6 grep scope (#619)

- Pick (a) `':!issues'`. Keeps catching a live reference anywhere outside records. Rejected (b): misses root config; (c): drops the test's purpose.
- Proof: passes in the main checkout (tracked `issues/`), fails when a scratch file outside `issues/` names the path.

## Q7 lighthouse path (#625)

- Pick: the test captures to end of line. The gate's output is also operator-facing; changing it widens scope.
- Proof: the real-run case passes from a scratch checkout at a path with a space.

## Q8 wrangler fixture bun (#630)

- Pick (a): the shim invokes `process.execPath` by absolute path; `pathWithoutWrangler` drops its unused `dirs`. (b) would put bun's directory on PATH, and `~/.bun/bin` often also holds a global `wrangler`, which turns the "wrangler-free PATH" into one with a real wrangler.
- Proof: the test passes with bun copied to a scratch directory with a space in its path and no `bun` on the stripped PATH; the decoy is still not called.

## Questions the fork does not ask

- Should releases keep shipping framework self-tests to consumers at all? Recorded only; the needs row about `framework:verify` in consumer phases covers the operator-facing cost.
