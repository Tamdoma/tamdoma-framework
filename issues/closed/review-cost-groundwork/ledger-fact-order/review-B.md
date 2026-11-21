# Slot B review

Base: `34b0efd19f41bb15bc33701e17fcfb9b052d7048` (`origin/main`).
Reviewed head: `aab7479d98f0b5cd1ece648f32ae3ea0c1938feb`.
Verdict: `ready`.

The only change sorts the names returned by `factNames`. The held-lock case runs all five real recorder calls, checks their on-disk facts, and compares the two zero-padded event filenames in numeric order. Sorting makes that comparison independent of directory listing order. The other callers compare single-entry lists or test membership. No documented behavior changed. Reviewed `.claude/hooks/AREA.md` and `docs/reference-index.md`.

## Verification

- `df -T /tmp` confirms tmpfs. The test creates its project root through `os.tmpdir()`, so the planned `env TMPDIR=/tmp` exercises the filesystem named in criterion 1.
- Base with the sort absent: `check red-base-ledger-tmpfs-1: 1 implementation/check-red-base-ledger-tmpfs-1-1795100729949-2395832.log` and `check red-base-ledger-tmpfs-2: 1 implementation/check-red-base-ledger-tmpfs-2-1795100730213-2395993.log`. Each focused run reached the two-file assertion at line 211 and received both filenames in reverse order. Charting proof P2 also saw that failure with the whole file included.
- Fixed tree: `check ledger-tmpfs-1: 0 implementation/check-ledger-tmpfs-1-1795100796237-2470286.log` and `check ledger-tmpfs-2: 0 implementation/check-ledger-tmpfs-2-1795100805988-2478619.log`. Both ran all 17 tests in the file and passed. The report varies only the plan's run label. The reviewed diff leaves the runner configuration, fixtures, and assertions intact.
- `akrogon verify` recorded green for the reviewed SHA and tree in pass `31cbea8c-64e5-4f6d-b1d3-3c1e046d2cb9`: `verify cheap: 0 implementation/check-cheap-1795100854592-2492794.log`. The existing evidence covers the diff and criterion, so I reused it.
- Readiness declares no grants. Planning and implementation timing rows match the kept local check logs. The initial planning filter matched no tests and is excluded from the red proof.

## Test-Change trailers

> Test-Change: .claude/hooks/tests/agent-ledger.test.ts brief ledger-fact-order criterion 1; real tmpfs run on main fails at agent-ledger.test.ts:211; factNames now sorts, no expectation changed

The exact path matches the installed `src/test-files.ts` rule. The base logs and charting proof P2 substantiate the cited failure, and the diff changes only the listing helper.
