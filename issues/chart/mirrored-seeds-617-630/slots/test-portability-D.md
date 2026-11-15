# Blind notes D: test-portability

Framework HEAD `bd0c54cfd7`, all evidence dated 2026-11-13. Written blind: no other slot's notes or A's Findings read.
Evidence tiers: [run] command or scratch experiment run by D; [read] code opened by D at HEAD; [mk] model knowledge, not looked up.
Scratch work stayed under `/tmp/claude-1000/`. Four real consumer checkouts on this host were read with read-only git commands (Yale Pest, clinique-la-roya, Stopsol, formspark-proof). No `.env` file read.

## Facts that cut across questions

- E1 [run] A consumer's object store is not a dependable source of framework history. Of 4 consumers: 0 hold `16d679d841` (bun-pin-drop `PUBLISHED_RELEASE`); 3 hold `5234db4668` (`OLD_BASE`) and the genesis commit; clinique-la-roya holds neither, and not even the commit its own marker names.
- E2 [run] The multi-GB leak is the object store copied across filesystems. Plain `git clone --no-checkout` of clinique-la-roya into tmpfs: 182 MB. `git clone --shared --no-checkout`: 108 KB.
- E3 [run] `publishRelease(dir, { drops: [...RELEASE_DROPS, ".spec", ".claude/installed-release"] })` on that shared clone of a consumer (899 tracked `.spec` files, 229 `issues` files, marker tracked) built a release with 0 reserved paths. The `drops` option already exists (`test/release-publisher.ts` `publishRelease`, `scripts/release-build.ts` `buildReleaseCommit`). The release tree held 793 consumer-owned files outside `.claude` (34.5 MB) next to the framework's own 264 MB.
- E4 [run] 2 of 4 consumers (Stopsol, formspark-proof) still track a stale `.github/workflows/release-branch.yml` from before the strip, with inline `read-tree`/`commit-tree` and no `release-build.ts` call.
- E5 [run] `os.tmpdir()` in bun follows `process.env.TMPDIR` changed at run time. `test:factory-update` is `bun .../test/run-fixtures.ts`, one process that imports every `*.fixtures.ts`.

## Q1 (#618, #629) fixture framework repo

- Pick: (a), in this exact shape. One harness helper returns the fixture framework repo: `git clone --shared --no-checkout <live>`, `main` at live `HEAD`, published with `drops` = `RELEASE_DROPS` plus the updater's reserved set. The reserved set is exported once from `run-factory-update.ts` (today it is inline in `reservedPaths`) so test and updater share one record. A fixture that pins a historical commit (`PUBLISHED_RELEASE`, `OLD_BASE`) checks `git cat-file -e` first and skips visibly, naming the commit, when it is absent.
  - Reason: removes both failure causes (reserved paths, object copy) with parts that already exist; E3 shows it works on a real consumer.
  - Cost: one helper, four fixture edits, one export. Consumer-owned tracked files ride along as inert fixture data (E3: 34.5 MB).
- Rejected (b) recorded old-release inputs: the transition fixtures execute the old updater from a full `OLD_BASE` checkout (`transition-single.fixtures.ts`, `oldRunner`), 6,295 files and 26.5 MB [run]. bun-pin-drop alone needs 270 KB (`package.json`, `bun.lock` at `16d679d841`). Shipping that in every release costs more than a named skip buys.
- Rejected (c) skip all in consumers: the consumer loses the update-path proof where it can run, and the framework's own shallow or fresh clones keep the object-missing failure.
- Rejected variant "restrict to framework-owned paths": in a consumer that set is the installed release's tree, and E1 shows the marker commit can be missing. No dependable source.
- Evidence: E1, E2, E3. [read] `bun-pin-drop.fixtures.ts` throws "published release object missing" when the pin is absent, a third consumer failure the reports did not see (their consumer was on that release).
- Pitfalls:
  - The second clone (`git clone frameworkDir consumerDir`) copies objects again unless it is also `--shared`. Removed by: the helper builds both sides.
  - A fixture that edits files in `frameworkDir` (transition fixtures) needs a checkout at `OLD_BASE`, 26.5 MB. Fine, but `--no-checkout` applies only to the HEAD-based fixtures.
  - A skip that looks like a pass. Removed by: a `SKIP <file>: <commit> absent` line from `run-fixtures.ts`, counted in its summary.
  - Dirty live tree: the fixture publishes `HEAD`, not the working files, so an uncommitted fix to a manifest is not what gets tested. Unchanged from today.
- Unasked: when do the transition fixtures retire? They prove a migration from a 2026-09-19 base that every current consumer has passed or will pass once. Also: the fixtures run real `bun install` against the package registry, which is an outside dependency no question names.
- Done-criterion observes: `bun run test:factory-update` exits 0 in a consumer that tracks `.spec/` and the marker; no temp entry larger than a checkout is created.
- Cheapest real check: scratch copy of clinique-la-roya (worst case in E1) at a path with a space, `du` of the temp root sampled during the run.

## Q2 (#618) workflowStep

- Pick: (a) with one change: the skip is keyed on the marker (`.claude/installed-release` present means installed consumer), not on the workflow file being absent.
  - Reason: E4. Two of four consumers still have the file, stale, and the check would run and fail there. In the framework repo (no marker) a deleted workflow must fail, not skip.
  - Cost: one condition and one printed skip line.
- Rejected (b) embedded or fixture workflow text: it tests a copy, so it cannot catch the real workflow changing.
- Rejected (c) delete: what remains is late. A workflow that stops calling the builder is caught only when a consumer's updater refuses the release with `issues reserved` (`run-factory-update.ts`, the `incomingReserved` refusal), after publication.
- Evidence: E4. [read] `release-strip.fixtures.ts` `workflowStep` reads the live file with no existence check; the current workflow's publish step is `bun .claude/skills/admin-factory-update/scripts/release-build.ts`.
- Pitfalls: Criterion 3 in the same file builds its own pair with the workflow path as fixture data and needs no skip. Removed by: scoping the skip to `workflowStep` only. A consumer that deletes its marker by hand would run the check; acceptable, it fails loudly.
- Unasked: should the updater remove the stale workflow file from old consumers? The file comment says ownership removal is what Criterion 3 proves, yet E4 shows two consumers still tracking it.
- Done-criterion observes: in a consumer, the run prints the named skip and exits 0; in the framework repo, renaming the workflow makes it fail.
- Cheapest real check: scratch copy of Stopsol (stale file present) and of clinique-la-roya (file absent).

## Q3 (#618) temp roots

- Pick: neither listed option. `run-fixtures.ts` owns one run root: it makes `factory-update-run-<pid>` under the system temp dir, sets `process.env.TMPDIR` to it before importing any fixture, removes it in `finally` and on SIGINT/SIGTERM, and at start removes sibling run roots whose pid is dead.
  - Reason: E5. One edit covers all 19 `mkdtempSync` call sites and every child process, and the start-up sweep is the only thing that handles SIGKILL. No fixture file changes.
  - Cost: about 15 lines in one file. The log dir path must be computed before `TMPDIR` changes.
- Rejected (a) harness helper adopted per file: 19 call sites to migrate, and a new fixture can still call `mkdtempSync` directly.
- Rejected (b) `try/finally` per file: same 19 edits, nothing on SIGKILL.
- Evidence: E5. [read] 17 files under `admin-factory-update/test/` call `mkdtempSync`; 8 contain a `finally`. `run-fixtures.ts` already wraps `process.exit` and imports each file in one process.
- Pitfalls:
  - A fixture run alone (`bun x.fixtures.ts`) gets no cleanup. Removed by: nothing configured runs them that way; say so in the runner header.
  - Pid reuse makes the sweep skip a dead run's root once. Bounded by Q1: with shared clones a leaked root is a checkout, not an object store.
  - A failing run's files vanish, which hurts debugging. Removed by: keep the root when an env flag is set, or print the failing fixture's paths before removal. Leaf's choice.
- Unasked: should the 1 GB class of leak be bounded by size at all, or is Q1 enough? I say Q1 plus the sweep is enough.
- Done-criterion observes: after a fixture is made to throw, and after `kill -9` followed by a second run, no `factory-update-run-*` remains.
- Cheapest real check: exactly that, in a scratch copy, with a throwing dummy fixture file.

## Q4 (#622) rubric binding

- Correction to my map: I called #622 fixed because the test passes here. It passes only because this checkout happens to hold `97d9a9ebb51d`. [run] `git branch -a --contains 97d9a9ebb51d` lists nothing, so a fresh clone fails.
- Pick: (a). Each `evidence.json` records the rubric's git blob id; the test computes the current file's blob id and compares. Commit fields stay as provenance.
  - Reason: the fact being pinned is "these bytes", and a content id is the one record of it (7a). It survives rebase, fresh clone, shallow clone and a consumer snapshot, because it needs no object store. The id can be computed without git (sha1 of `blob <len>\0` plus bytes) [mk].
  - Cost: four JSON edits, about six test lines. The value today is `c3b6e4e188` for all four [run].
- Rejected (b) re-bind to `971da2a614` plus a reachability check: works today ([run] same blob, ancestor of HEAD) but the next rebase of a leaf that edits the rubric breaks it again, and it fails in consumers, which have no framework history.
- Rejected (c) re-record: paid, and the bytes did not change.
- Evidence: [run] all four recordings (`stub`, `distinct-15`, `photo-carry`, `nav-wrap`) carry `re_derived.revision` `97d9a9ebb51d`; blob at that commit, at `971da2a614` and in the working file are identical. [run] `re_derived` is read by `check-unit-outcome-proof.test.ts` only.
- Pitfalls:
  - Editing the rubric then pasting the new id without re-recording makes the pin meaningless. Removed by: nothing mechanical; today's pin has the same hole (re-bind commits `c7eed6702e`, `edbc3b57f5` did exactly that after rebases). The recorder should write the id itself.
  - Line-ending conversion would change the bytes. Removed by: hash the working file as bytes, as the test does now.
  - The test file is in no configured script (out of this fork, pending needs row).
- Unasked: does a rubric edit that does not change a case's judgment need a re-record, or only a re-bind? Today's practice is re-bind; no record states the rule.
- Done-criterion observes: the pin test passes in a clone made with `git clone --depth 1`.
- Cheapest real check: `git clone --depth 1 file://<repo>` into scratch, run the one test.

## Q5 (#627) dirty tree

- Pick: a third option. Keep the refusal, scope it: `git status --porcelain -- .claude` (the only tree the driver reads live after the archive).
  - Reason: `createReplayConsumer` builds content from `git archive <revision>`, which ignores the working tree. The only live reads after extraction are the driver's own code and `TRAP_SOURCE`, both under `.claude/`. Dirt elsewhere (`issues/` in the framework checkout, `.spec/` and site folders in a consumer) cannot change the result. One pathspec fixes the test in both environments and for every recorder that hits the same refusal.
  - Cost: one line, plus the existing dirty-tree test in `satellite-replay-consumer.test.ts` gains a case. It narrows a refusal, so it is a needs-sheet row (4a).
- Rejected (a) clean scratch source: the driver has no source-root flag ([read] `printPlan` path calls `createReplayConsumer(evidenceDir)` with no `root`), so the test would have to run a scratch copy of the driver. That tests `HEAD`, not the working files, and adds a 300 MB checkout to every `hooks:selftest`. If the operator refuses the scoped refusal, (a) is my second choice.
- Rejected (b) drop the refusal: an uncommitted edit to the driver or the trap would then be recorded under a revision that does not contain it.
- Evidence: [run] the test fails here with 97 porcelain lines, all outside `.claude`. [read] `satellite-replay-consumer.ts` `createReplayConsumer`, `rewriteInjectors` (rewrites files inside the extracted consumer only), `TRAP_SOURCE` copy. [run] about 40 files call `createReplayConsumer` or name `DirtyWorktreeError`.
- Pitfalls:
  - A caller passing `options.root` to another repo: the pathspec still applies there. Fine.
  - Untracked files under `.claude/` (for example `.claude/.temp`) would still refuse. Removed by: check what is ignored; A should list untracked `.claude` paths in a mid-blueprint consumer before handoff.
  - In a consumer the archive includes tracked `.spec/` content, so print-plan gets slower with consumer size. Not a failure.
- Unasked: should a consumer run this test at all? It replays a recorded framework fixture; nothing in it is about the consumer.
- Done-criterion observes: the test passes with an untracked file at the repo root and a modified tracked file outside `.claude`; it still refuses a modified file under `.claude`.
- Cheapest real check: shared scratch clone of the framework, `touch x; echo >> README.md`, run the one test.

## Q6 (#619) grep scope

- Pick: (b) named live roots, `-- .claude package.json`.
  - Reason: the claim is about framework files. A positive scope cannot be broken by the next history folder or by consumer-owned content. [run] it returns nothing in the framework.
  - Cost: one line.
- Rejected (a) `':!issues'`: passes today in three checked checkouts, but it stays open to `learnings/`, `docs/` and every consumer-owned folder.
- Rejected (c) drop the grep: I found no other check that catches a skill file pointing at the retired path. Not proven redundant, so it stays.
- Evidence: [run] framework: 26 files, all under `issues/`; 0 under `.claude` and `package.json`. Consumers: clinique-la-roya 5 hits, 0 outside `issues`; Yale Pest 0. formspark-proof has 2 hits under `.claude`, but it is on an older release whose own test differs, so it does not bear on this test.
- Pitfalls: the test builds the needle by string concatenation so it does not match itself; keep that. Sparse lifecycle worktrees hide `issues/`, which is why this stayed green at merge.
- Unasked: how many other tests `git grep` the whole tree? I did not survey.
- Done-criterion observes: the test passes in the full framework checkout with `issues/` present.
- Cheapest real check: run it in the main checkout (it fails there today).

## Q7 (#625) lighthouse path

- Pick: fix the test, match to end of line (`/lighthouse=(.+)$/m`).
  - Reason: the gate's line is correct and the test is its only reader [run: grep finds the gate and the test only]. Cost: one line.
- Rejected, change the gate's output (for example quoting): two edits for no gain, and it changes operator-visible output.
- Evidence: [read] `verify-lighthouse-floor.js` prints `lighthouse-floor: lighthouse=<path>` as the last token on its line; `lighthouse-floor.test.ts` uses `(\S+)`. [run] no other test captures a path with `(\S+)`; the two other `(\S+)` captures read reason and batch ids.
- Pitfalls: if the gate later appends a token to that line the capture grows. Removed by: the existing `toContain('node_modules')` still holds.
- Unasked: none.
- Done-criterion observes: the real-run test passes from a checkout whose path contains a space.
- Cheapest real check: needs Chrome and installed dependencies, so use the same space-path scratch copy as Q1 and run `test:lighthouse-floor` there once.

## Q8 (#630) bun under a stripped PATH

- Pick: (a) the shim calls the running bun by absolute path (`process.execPath`), in both `wrangler` and `wrangler.cmd`; delete the unused `dirs` line.
  - Reason: it removes the PATH dependency, so the result no longer depends on where bun is installed. Cost: two template edits, one deletion.
- Rejected (b) add bun's folder to PATH: that folder can hold a global `wrangler` (bun's global bin sits beside the binary [mk]), which breaks the "wrangler-free PATH" premise on exactly those machines.
- Rejected (c) return the filtered `dirs`: it drops bun's folder whenever that folder holds a wrangler, the same failure moved, and it lets the whole developer PATH into the test.
- Evidence: [read] `deploy-core.test.ts` `writeWranglerWrapper` writes `bun "<shim>"`; `pathWithoutWrangler` returns `/usr/bin` and node's folder; one call site. `project-wrangler.fixtures.ts` uses pattern (b). [run] on this host bun is `/usr/bin/bun`, so the failure cannot show here without a stripped PATH.
- Pitfalls: an exec path containing a space needs quoting in both templates. The shell shebang `#!/usr/bin/env sh` still needs `/usr/bin`, which stays on PATH.
- Unasked: `project-wrangler.fixtures.ts` has the (b) weakness too; same leaf or leave?
- Done-criterion observes: the named test passes when the bun that runs it lives outside `/usr/bin` and outside node's folder.
- Cheapest real check: copy the bun binary to a scratch folder and run the one test with that copy.

## Needs-sheet items this fork creates

- Q5 pick narrows a refusal (dirty-tree check scoped to `.claude`).
- Q1 and Q2 add visible skips; they remove a red, they do not add a block. A may still want them listed.
