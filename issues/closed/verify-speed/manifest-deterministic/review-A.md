# Review-A: manifest-deterministic

Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`. Reviewed head: `90c318f77085836d5f27b8dcdbab1dfdd8c0d462` (3 commits: generator, test, regen). Blind review; peer review not read.

## Conformance

- D1/D2: diff is exactly the interface field plus object property deletion and `.sort()` at the call site. Hashed set unchanged (`getTsFiles` untouched); sorting absolute paths then relativizing preserves byte order under the shared prefix.
- D3/D4: real `git rebase` in `mkdtemp` scratch, real generator shell-outs, no mocks. Fail-first evidence present (3 pass / 1 fail on base generator, only the byte-identical case red).
- D5: manifest regen is the last hook-tree commit. Double-run sha256 identical; top keys `_version`+`files`; 303 entries sorted; 3/3 independent hash spot-checks match disk.
- D6: 32 solo rows with evidence paths; spot-checked lens ("Only generated checksums conflicted, on four commits") and internal-gate-function (0 `_generated` hits, entry-only holds). Leaves-per-verify command verified verbatim earlier (23 verifies / 24 leaves since 2026-10-06; the 21:30 batched pair shares a session).
- D7/D8: no doc affected. `AREA.md:27`, `README.md:49,202` describe regeneration, not the field, and stay accurate. No `AREA.md` in the diff. One line: no documented behavior changed.
- Design exclusions hold: no akrogon change, no merge driver, no hashed-set change, no entry-count assertion in the test.
- Done-criteria 1-3 each have a test that fails without the fix shape (AC2 shown red on base; AC1/AC3 use fixture bytes by design and assert git mechanics). AC4 is a report table with quoted, re-runnable evidence.
- Report's 11-entry drift claim confirmed: the 2 gate test files are tracked at base but absent from the base manifest (0 hits); lane touched only its 2 files. Full regen recording true hashes is correct; surgical update cannot express a field drop plus reorder.
- No `Test-Change:` trailer needed: the only test file is new, none changed.

## Verification rerun

- `bun test --isolate ./.claude/hooks/tests/manifest-deterministic.test.ts` at reviewed head: 4 pass, 0 fail; tree clean afterwards (the double-run is a byte no-op).
- Full `checks` evidence in the report is complete and at this head (parity 23/0, contracts ok, selftest 2500/0 over 176 files); no code changed since, no specific concern, so no rerun per the rerun rule.

## Findings

### N1 — determinism case silently repairs a stale manifest instead of failing

Reproduction: corrupt one hash in `checksums.json`, run the file test; the double-run regenerates fresh bytes, still passes, and leaves the file rewritten. The case proves generator determinism (the criterion) but does not guard manifest freshness. Deferred: no done-criterion names manifest-matches-disk, and consequence today is none (tree clean at head). Promotion: a done-criterion or gate requiring freshness, or an observed stale-manifest incident passing this case.

### N2 — pass ran inline after delegation returned tool-less workers

Reproduction: `sa-1`..`sa-4` (U1/U4, then relaunched with tool guidance) all completed without reading, editing, or running anything; transcripts under `/home/ivan/.pi/agent/sessions/`. Concern is the harness mechanism, recorded in the report, with wave order and evidence identical to the delegated plan. Deferred: out of leaf scope; no leaf behavior depends on how the commits were produced. Promotion: a leaf whose units require true parallel worktrees.

## Verdict

`nits`. No Fix: every done-criterion is proved, every check is green at the reviewed head, and both Nits have no consequence today.
