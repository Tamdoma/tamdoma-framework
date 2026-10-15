# Plan: selftest-no-copies

## Decision
D1 The fixture contract changes from "private copy of the whole `.claude` tree" to a linked repo: every copied tree becomes a real directory of symlinks to the live checkout, with real copies only at declared write paths. One new helper `createLinkedRepo` in `.claude/hooks/tests/harness/linked-repo.ts` builds it; `createScratchRepo` (single-symlink `.claude`) stays for tests that only read.

D2 `createLinkedRepo(prefix, { source, dirs, realDirs?, realFiles?, commit? })`: `mkdtemp` root; for each entry in `dirs`, materialize a real directory tree where every ancestor of a `realDirs`/`realFiles` prefix is real, every other dir entry is a symlink to the source entry, and `realFiles` entries are copied content. `.env*` basenames are never linked or copied. `git init -q` always; `commit: true` runs `git add -A` + commit (indexes symlinks only — cheap). cleanup is `rmSync`.

D3 Recorder repos (`driver-failure-mode.test.ts` recorder cases + `run-batch-lane-trace` case, `recorder-proof-isolation.test.ts`) use `createLinkedRepo` with `dirs: ['.claude', 'integrations']`, `commit: true`, real copies of `package.json`, `bun.lock`, `.gitignore`, and these real write paths:
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (CONSUMER_ROOT rewrite)
- `.claude/hooks/tests/fixtures/mockup-bundle` and `mockup-video` (recorders rm/recreate `recordings`, `evidence`, `delivery` under them; children stay links so `rmSync` removes links, never live files)
- `.claude/hooks/tests/driver-failure-mode.test.ts` only in the isolation test's outer repo (existing rewrite; currently a no-op but keep the binding: the file is cheap)
Committed symlinks make `git archive` emit symlinks into the consumer: `rewriteInjectors` skips symlinked skill dirs, `materializeScratchAssets` creates real dirs, `emptyDirContents`/`rmSync` never traverse links. `bun install` is already stubbed. `git status --porcelain` on the repo copy sees zero worktree churn.

D4 `size-fit-copy.ts` keeps its API (`makeSizeFitCopy`, `pinCopyEnv`) but builds via `createLinkedRepo` with `dirs: ['.claude']`, `realDirs: ['.claude/skills']` (batch-size-fit writes `test-bsf-fat-batch`; the two fixture skills are copied into the real `skills` dir), `node_modules` symlink as today, `git init` only — no add/commit (consumers need `rev-parse --show-toplevel`, never HEAD). `pinCopyEnv` drops `createRequire`: linked modules resolve to the live checkout path, so `import { resetRepoRootCache } from repo-paths` at top binds the same instance.

D5 `recorder-proof-isolation.test.ts` stops spawning `driver-failure-mode.test.ts` (selftest-reruns rule). New shape: two linked recorder repos, each with CONSUMER_ROOT bound to its own scratch consumer, a modified tracked fixture file plus an untracked file in each `mockup-bundle` fixture, one `record-mockup-bundle.ts` process per repo started together (shared `TMPDIR`, stub claude exiting 1). Assert both exit 1, both modified/untracked fixture files preserved, and the pre-existing sibling consumer blueprint preserved. This proves concurrent recorder proofs stay isolated without running another test file.

D6 Delete the `size-fit copies live under disjoint os.tmpdir roots removed by cleanup` case (batch-size-fit.test.ts:218-244). It tested only `mkdtempSync`/`rmSync` mechanics — E load F2's recommendation. A leaked temp root is still caught by the `cleanup` assertions in the remaining cases via `sizeFit?.cleanup()` in `afterAll` plus criterion 2's checkout-cleanliness guard; the `mkdtemp` contract itself needs no test.

D7 Criterion 2 (checkout stays clean) is covered by the existing `expectNoNewEntries` guards in driver-failure-mode (kept) and by a new `git status --porcelain` assertion wrapper in recorder-proof-isolation; batch-size-fit and slot-render-fit already write only under scratch roots and `.temp` of copies.

## Read-first
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts`
- `.claude/hooks/tests/driver-failure-mode.test.ts`
- `.claude/hooks/tests/recorder-proof-isolation.test.ts`
- `.claude/hooks/tests/batch-size-fit.test.ts`
- `.claude/hooks/tests/slot-render-fit.test.ts`
- `.claude/hooks/tests/harness/scratch-repo.ts` (helper style to mirror)
- `.claude/hooks/tests/harness/linked-repo.ts` (new)
- `.claude/hooks/tests/selftest-no-copies.test.ts` (committed red)
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (consumer build: archive, materializeScratchAssets, rewriteInjectors, flock)
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (buildConsumer `cp -a .claude`, seeds, assertCleanTree)

## Interfaces
- `createLinkedRepo(prefix: string, opts: { source?: string; dirs: string[]; realDirs?: string[]; realFiles?: string[]; commit?: boolean }): { root: string; cleanup(): void }` — `source` defaults to the checkout root.
- `makeSizeFitCopy()` / `pinCopyEnv(copyRoot, specRoot)` unchanged signatures.

## Units and waves

Wave 1 (1 unit):
- U1 `.claude/hooks/tests/harness/linked-repo.ts` — new helper per D2.

Wave 2 (4 units, disjoint paths, all depend only on U1):
- U2 `fixtures/size-fit/size-fit-copy.ts` — rewrite internals per D4.
- U3 `driver-failure-mode.test.ts` — replace `prepareRecorder` and the lane-trace repo build with `createLinkedRepo` per D3; keep all assertions.
- U4 `recorder-proof-isolation.test.ts` — rewrite per D5.
- U5 `batch-size-fit.test.ts` — delete the mkdtemp/rmSync case per D6 (no other change; `slot-render-fit.test.ts` needs no edit once size-fit-copy keeps its API).

## Done-criteria → proof

1. **No hooks test copies or git-indexes the whole `.claude` tree.**
   Proof: `bun test ./.claude/hooks/tests/selftest-no-copies.test.ts` via `akrogon run-check` (banned-pattern case). Catches reintroduction. Seconds. Rerun on any edit to the owned files.
   Red evidence: `Cannot find module './harness/linked-repo'` (run 0167071a, 2026-10-14).

2. **Owned test files leave `git status --porcelain` unchanged.**
   Proof: `akrogon run-check -- bun test ./.claude/hooks/tests/driver-failure-mode.test.ts ./.claude/hooks/tests/recorder-proof-isolation.test.ts` — in-file `expectNoNewEntries` guards plus the isolation test's new status assertion. Catches linked-tree writes escaping into the checkout. Minutes. Rerun on helper or file edits.

3. **Paging, oversize refusal, child failure propagation, cleanup, evidence retention still turn red.** One deliberate break per behavior, reverted:
   - paging: break `pageBodies` pagination in `.claude/skills/_shared/scripts/context-pages.ts` → `bun test ./.claude/hooks/tests/batch-size-fit.test.ts` red.
   - oversize refusal: disable the context-over-limit refusal in `batch-lane.ts` fit/create → same file red.
   - child failure propagation: stub-claude exit-code check in a recorder driver → `driver-failure-mode.test.ts` red.
   - cleanup: `rmSync` no-op in a recorder cleanup path → `driver-failure-mode.test.ts` scratch-gone assertions red.
   - evidence retention: drop `failure.json` write in `run-batch-lane-trace.ts` → lane-trace case red.
   Minutes each. One-time break demonstrations recorded in the report, then `git checkout` the product files.

4. **Leaked temp-root coverage after deleting batch-size-fit.test.ts:222-239.**
   Proof: report names `afterAll → sizeFit?.cleanup()` + the linked-repo builder's `cleanup` assertions in `selftest-no-copies.test.ts` as the remaining catch, and notes the deleted case only re-tested node `mkdtemp`/`rmSync`.

5. **Owned files take less than the 27.3 s baseline in a selftest timings run, before and after recorded.**
   Proof: `akrogon run-check -- sh -c 'bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=/tmp/junit.xml ./.claude/hooks/tests'` then sum the owned files' `time=` values from the junit. Slow (~the selftest run). Rerun trigger: final diff lands.

6. **Linked-repo builder contract** (builder-correctness arm of criterion 1-2): `bun test ./.claude/hooks/tests/selftest-no-copies.test.ts` — the builder case fails until U1 lands, then green.

Leaf checks: `cheap` plus `hooks:selftest` per standing design ("a leaf changing hooks tests also runs `hooks:selftest`").

## Human-only blockers
None. `env: []`, no credentials named.

## Affected docs
No agent or human doc is affected: all changes are inside hooks test files and their helpers.
