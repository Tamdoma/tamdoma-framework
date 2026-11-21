# Slot B review for repeat-evidence-list

2026-11-19, `check.review`. Verdict `nits`.

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Reviewed head `020860c4e9bd8f51ef95f1615ee17bf64a2e27e8`.

## Findings

- **Nit. An empty YAML list item exits 1.** A manifest with `units:` followed by a bare list marker is parsed as `[null]`. The field read in `.claude/skills/test-verify/scripts/find-repeated-passages.ts:47` throws `TypeError` before the D8 input error can name the manifest. The same CLI probe with `units: [{}]` exits 2 and names the path. See `implementation/check-review-b-invalid-unit-1795098881073-1537758.log`. The bare-item repro is synthetic. The 131-unit consumer manifest loaded successfully. A blank item traced to a write-content producer or operator's real manifest would make this a Fix.

## Verification

- The planned `bun test --isolate ./.claude/hooks/tests/find-repeated-passages.test.ts` ran all five cases. `implementation/check-find-repeated-passages-1795098591069-1445795.log` records the exact planned label. The same command with the report's `-head` log label ran after the deliberate break was restored on `020860c4e` and passed all five (`implementation/check-find-repeated-passages-head-1795098616270-1462119.log`). The label affects only the log name. There were no runner, helper, fixture or test changes after planning.
- The absent-script proof failed all five cases. Each planned condition break failed its named case. Removing route-depth sorting from the implemented CLI failed C1 by keeping the deeper route (`implementation/check-product-break-depth-sort-1795098612311-1461025.log`).
- The configured `cheap` check passed through `akrogon verify`. Receipt `4c787b64-97a8-4aaf-8f24-0eb153319ea2` records the reviewed head and exit 0. Log `implementation/check-cheap-1795098643332-1462371.log`. The committed script also passed `skills:typecheck` (`implementation/check-skills-typecheck-1795098605964-1445951.log`).
- The CLI exited 0 on the local 131-page Buffalo Exterminators write-content manifest and emitted one candidate group. The read-only check logged counts only (`implementation/check-review-b-buffalo-read-only-1795098796035-1517993.log`). This is a smoke check on the current consumer content. C1–C5 are proven by the synthetic CLI suite.
- Read the current `content-writing-coverage.md` and the write-content manifest and approved-span contracts. No documented behavior changed. The CLI emits evidence independently of the existing verifier. No `AREA.md` changed.
- `Test-Change:` trailers in `origin/main..020860c4e` are empty. The matching test path is newly added, so `src/test-files.ts` and the changed-existing-file citation rule require no trailer.
- No grants or covered launches. Leaf timing rows account for the recorded shell checks and local probes.
