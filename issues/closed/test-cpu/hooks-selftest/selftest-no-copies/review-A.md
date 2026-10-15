# Review A — selftest-no-copies

Base: 3008d9008bf73b20cba2d208b96dd3b945db2534
Reviewed head: af89f0c2989956ce546de802cc5bf37ce4854c6c

## Evidence inspected
- Full diff `3008d9008..af89f0c29` (7 files, +426/−146), each commit's Test-Change trailer, `plan.md`, `design.md`, `implementation/report.md`.
- Verified runs from the report: `akrogon verify` green on af89f0c29 (receipt cabe532d); hooks:selftest suite green 3764 tests; owned-file junit sums 20.19s vs 27.3s baseline on head a9181aee9 (tree identical to af89f0c29 — the later commit is a trailer-only message change, confirmed by the reused verify receipt).
- Live checks: `.claude/hooks/AREA.md` path entries exist (only gitignored `.spec/` runtime paths absent — legitimate). No documented behavior changed: the diff touches only test files and a test harness helper; plan's "no doc affected" line holds.
- Rechecked the two risk mechanisms in the diff directly:
  - Committed linked repos keep `.claude/skills` a real dir so `git archive` extracts a real dir and `materializeScratchAssets`/`rewriteInjectors` cannot write through a link into the live checkout. Correct in both call sites.
  - The FFI flock probe (LOCK_EX|LOCK_NB, then LOCK_UN, close) proves lane-lock release without a second driver spawn; `openSync(consumer + '.flock', 'a')` creates the lockfile if absent — the file persists under scratch which is removed wholesale, so no residue.

## Findings

### Nits
- `N1` `driver-failure-mode.test.ts` lists `.claude/hooks/tests/driver-failure-mode.test.ts` in `buildRepo()`'s `realFiles`, but nothing in the linked repo writes that file anymore (the `sharedConsumer` rewrite that motivated it died with the old recorder-proof-isolation shape). Dead config, ~zero cost, no behavioral consequence today. Deferred: harmless; promoting it needs only a deletion when the file is next touched.

### Fixes
None.

## Criteria check
1. Ban test green; no `cpSync`/whole-tree indexing in owned files. Pass.
2. `expectNoNewEntries` guards present and green in all repo-touching files. Pass.
3. Five deliberate breaks recorded red-then-reverted; real driver runs kept (one spawn per recorder case, lane-trace, both effort-guard). Pass.
4. Deleted mkdtemp/rmSync case: remaining coverage named (afterAll cleanup + builder cleanup assertion). Pass.
5. 20.19s recorded vs 27.3s baseline under the restated criterion. Pass.

## Verdict: nits

Docs: no documented behavior changed.
