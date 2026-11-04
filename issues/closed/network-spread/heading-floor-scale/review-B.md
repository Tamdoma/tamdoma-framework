# Review B: heading-floor-scale

Date: 2026-11-03
Phase: check.review
Base: `77206757568c265027fca044f970fc0e40d700df`
Reviewed head: `03f333f5fd79118bc02529d236e84e2f9cf0b0c6`
Verdict: **ready**

## Findings

No Fixes or Nits. No operator actions gate the criteria. Review performed independently without reading the peer review. No code changes or commits made.

## Scope and contracts

Only `.claude/skills/write-satellite-content/test/verify-network.test.ts` changed. The existing `headingSite` helper moved unchanged to file scope, and four cases were added. Existing assertions, fixture expectations, runner configuration and product code are unchanged. No AREA.md changed.

Read `docs/reference-index.md`, `.claude/skills/AREA.md`, the owning SKILL.md, `subroutines/phases/verify.md` and `subroutines/shared/cross-site-copy-rule.md`. Traced collection, affected-site selection, the heading floor, verdict handling and missing-page handling in live code. No documented behavior changed.

Compared the fixture with the imported #530 source in `issues/chart/network-spread/INTAKE.md:13-62`. Every exact-repeat row and carrying site matches, totaling 24 heading findings across nine pages. The singleton paraphrase variants are outside the locked exact-repeat scope. The tenth site is a negative control. The historical dr-v-wellness cause remains explicitly unverified in the plan and report.

## Verification

All paths below are relative to this leaf's `implementation/` directory. Cited logs were read with `akrogon log`.

- E1: Criterion 1 uses the real spawned verify CLI with ten affected sites. Assertions check the evidence membership/read-only flags, exact repair unit set, every repeat's other carriers, total item count and written paragraph repair briefs. `check heading-scale-t1b: 0` in `check-heading-scale-t1b-1793714163997-3698411.log` proves the amended fixture.
- E2: Criterion 2 is covered by the existing affected/peer case and the three added edge cases. Empty affected produces neither copy artifact. Missing affected content produces `page_unreadable` on the named page and the current unmappable exit. Missing peer content has null body hash and no headings, repairs or peer writes. The later `check-heading-scale-final2-1793714227492-3735521.log` records all these cases plus criterion 1 passing: 9 pass, 0 fail, 172 assertions. This log follows the amendment, so the report's older `heading-scale-final` sweep is not used as current proof.
- E3: Read all four deliberate-break logs: `check heading-scale-m1: 1` (`check-heading-scale-m1-1793713892029-3634470.log`), `check heading-scale-m2: 1` (`check-heading-scale-m2-1793713896894-3635162.log`), `check heading-scale-m3: 1` (`check-heading-scale-m3-1793713901625-3635430.log`), and `check heading-scale-m4: 1` (`check-heading-scale-m4-1793713905665-3635642.log`). Each fails its intended case. M1/M3 fail through the actual verdict/unmappable boundary, M2 through unexpected repairs, and M4 through the peer read error. No product defect was reproduced on the unchanged implementation, satisfying criterion 3's conditional requirement.
- E4: Confirmed the completed leaf verify receipt `b46447af-8870-415d-ac60-f533e2a04a3f` on the reviewed head: setup 0 and configured cheap command 0. Read `check-cheap-1793714186299-3701234.log`. No checks were skipped or disabled by this diff, and no proof-command correction occurred. Existing passing evidence was reused without rerunning checks.

Inspection evidence:

```text
check review-b-scope: 0 implementation/check-review-b-scope-1793714235641-3737052.log
check review-b-diff: 0 implementation/check-review-b-diff-1793714243076-3737334.log
check review-b-contracts: 0 implementation/check-review-b-contracts-1793714260892-3739715.log
check review-b-source-local: 0 implementation/check-review-b-source-local-1793714294314-3751014.log
check review-b-receipt: 0 implementation/check-review-b-receipt-1793714304249-3756370.log
check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1793714337536-3767460.log
```

The final inspection confirms the same head, a clean worktree and existing per-test temporary-root cleanup. `git diff --check` passed. Optional GitHub refresh using the current gh identity returned HTTP 401 (`check-review-b-source-1793714261127-3739713.log`); the chart's imported source supplies the table, so remote access is not needed for this verdict. The unsuccessful receipt-path lookup in `check-review-b-trace-1793714282830-3748140.log` was resolved by locating and reading `issues/verify-runs.jsonl` in E4.

## Test-Change trailers

One trailer in `77206757568c265027fca044f970fc0e40d700df..HEAD`, from commit `03f333f5fd79118bc02529d236e84e2f9cf0b0c6`:

```text
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts heading-floor-scale criteria 1-2 prove the exact-repeat floor fires per carrier page at #530 network size, stands down on an empty affected set, and keeps the affected/peer missing-body contracts
```

Accepted. The file matches `src/test-files.ts` through its test directory and `.test.ts` basename. The cited brief criteria justify the added cases and unchanged helper relocation. No existing expected behavior was weakened or removed.
