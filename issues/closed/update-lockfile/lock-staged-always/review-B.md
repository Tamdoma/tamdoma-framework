# Review B: lock-staged-always

Date: 2026-10-21. Phase: check.review. Verdict: **fix**.

Base: `152ea7a238e5d74030a37004d12947e836ae030e`.
Reviewed head: `d996a1de13d6916c858c863f483d209520be0182`.

## Findings

### F1. Required deliberate-break proof is missing for criteria 3–5

The locked design's Standing design section requires criteria 3–6 to “get one deliberate break each.” The plan likewise names deliberate breaks, but the implementation report and preserved implementation logs contain only base red runs and normal green runs. The base red lock run shows offline keep, pin retention, pin advance and same-release no-op already passing. It does not demonstrate that those proofs reject a broken implementation. The preview base red run fails changed output notes, which does not demonstrate rejection of a staged bun build during preview.

This is a material verification gap against the locked design, not a demonstrated product defect. Criteria 1, 2 and the keep-rule failure in criterion 6 have actual red-before/green-after evidence. Criteria 3–5 still need recorded sensitivity evidence for offline seed preservation, pin advance/retention, preview avoiding staging and same-release avoiding staging. Use the existing fixture commands and helpers, introduce temporary deliberate breaks, preserve each failing run through run-check, restore the product and record the restored green result. No new test machinery or acceptance change is needed.

Trace: `check review-B-proof-audit: 0 implementation/check-review-B-proof-audit-1792580530729-1289085.log` lists the complete implementation directory and the standing design. `akrogon log implementation/check-root-lock-red-1792580239095-1018124.log` shows `lock-kept-ok`, `lock-keep-retains-pin-ok`, `lock-pin-advance-ok` and `lock-same-release-noop-ok` before the three trust/failure errors. Route this missing recording to A under the check.repair proof-case/capture exception.

No other Fix or Nit found. No operator actions.

## Code and documentation assessment

The diff follows D1–D7: planning stays pure, staged notes preserve the same-release idle check, dirty bun.lock is treated as a potential write, seeds retain their existing provenance, bun runs before writes, equal bytes become unchanged, and the commit body follows an actual lock write. buildStagedLock retains its two bun invocations, configuration and environment handling. Existing exclusions remain intact.

Opened the updater's SKILL.md through docs/reference-index.md and .claude/skills/AREA.md. No documented behavior changed. No AREA.md is changed or deleted in this diff. No lesson removal occurs. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected.

## Verification evidence

Read preserved logs with `akrogon log`. No code or tests changed during review, so existing current proof is reused without redundant runs.

- `check root-lock: 0 implementation/check-root-lock-1792580389760-1192940.log`: all 15 cases pass, including trust keep/union, offline keep, pin advance/retention, staged failure and no-op. This run follows the final Case H expectation correction.
- `check root-check: 0 implementation/check-root-check-1792580392085-1196705.log`: all five preview cases pass.
- `check root-worktree: 0 implementation/check-root-worktree-1792580395652-1198420.log`: dirty lock refuses with and without overwrite.
- `check install: 0 implementation/check-install-1792580396189-1199490.log`: real install recovery case passes.
- `check factory-update-suite: 0 implementation/check-factory-update-suite-1792580425410-1204786.log`: all 51 fixture files pass through the planned full fixture command.
- `check cheap: 0 implementation/check-cheap-1792580455536-1230898.log`: required checks on the committed head passed, receipt recorded by akrogon verify. The implementation report records the planned skills:typecheck as clean as well.

Review inspection receipts, all exit 0: `implementation/check-review-B-inspect-1792580500979-1246784.log`, `implementation/check-review-B-context-1792580506679-1255627.log`, `implementation/check-review-B-test-details-1792580516483-1267905.log`, `implementation/check-review-B-proof-audit-1792580530729-1289085.log`.

## Test-Change trailers

Reviewed all trailers in base..HEAD against src/test-files.ts in the akrogon checkout. Every changed existing test file is covered.

Commit `8e0ba467bc20c8982703b35234efa092811cc71c`:

- `Test-Change: .claude/skills/admin-factory-update/test/root-lock.fixtures.ts reworks Case A per design (stopped registry, unchanged config, cold cache, plus CI oracle) and adds cases J-O for criteria 1-6; existing expectations unchanged.` Accepted against criterion 3 and the design's explicit offline fixture correction.
- `Test-Change: .claude/skills/admin-factory-update/test/root-check.fixtures.ts updates the bun.lock --check note to lock-staged:* and adds case E proving the preview runs no bun; per design open-1 decision.` Accepted against plan D4's preview interface decision.
- `Test-Change: .claude/skills/admin-factory-update/test/root-worktree.fixtures.ts adds a dirty bun.lock refusal case per design open-3 decision; no existing expectation changed.` Accepted against D3's concrete overwrite protection.
- `Test-Change: .claude/skills/admin-factory-update/test/install.fixtures.ts changes the install-failure trigger to a dead-registry tarball fetch with cold cache because staging now repairs the old garbage-lock input before runInstall.` Accepted against D7. The replacement still exercises the real install failure and recovery boundary rather than mocking runInstall.

Commit `d996a1de13d6916c858c863f483d209520be0182`:

- `Test-Change: .claude/skills/admin-factory-update/test/root-lock.fixtures.ts Case H expectation corrected per plan D5: the staged build lands byte-identical, so the commit claims no "Built bun.lock" line; real output lacked the line and carried both deps.` Accepted against D5's explicit final-write rule. Dependency preservation assertions remain, and the final root-lock and full-suite green runs follow this correction.

## 2026-10-21 check.repair

Read both initial reviews. A reports no Fixes. B's F1 is the only Fix and requires missing proof recordings through existing tools, so it meets the explicit handoff exception. No product repair, test change, commit or operator action is needed in B's pass.

Confirmed HEAD remains `d996a1de13d6916c858c863f483d209520be0182`, the worktree is clean and the existing fixture files are present: `check repair-B-handoff-state: 0 implementation/check-repair-B-handoff-state-1792580606601-1381180.log`, read back with akrogon log. Existing green evidence remains applicable. No checks rerun because this pass changes no proof inputs and hands the missing recordings to A.

### Handed to A

- F1: Criteria 3–5 lack deliberate-break recordings. Exception: a criterion proof lacks only a case, capture or recording that the existing runner and helpers can run. Use `bun .claude/skills/admin-factory-update/test/root-lock.fixtures.ts` for offline HEAD seed preservation, pin advance/retention and same-release no-op, and `bun .claude/skills/admin-factory-update/test/root-check.fixtures.ts` for preview avoiding staging. Preserve the temporary break, failing case and run-check receipt for each outcome, restore all temporary edits, and record restored green runs in implementation/report.md. Existing fixture-harness.ts, runRunnerWithGenesis and root-registry.ts suffice. Do not treat output-note mismatches as proof that a premature bun spawn was caught.

Disposition: request check.fix for A to complete F1.

## 2026-10-21 check.review after check.fix

Verdict: **ready**. F1 is resolved. No remaining Fixes, Nits or operator actions.

Prior reviewed base and current base: `152ea7a238e5d74030a37004d12947e836ae030e`. Prior reviewed head and current head: `d996a1de13d6916c858c863f483d209520be0182`. A added only proof recordings and the report entry, with no new commits or branch refresh in check.fix. No repair code diff, new Test-Change trailers or range-diff comparison is needed. No documented behavior changed.

Confirmed the worktree is clean and the diff from the prior head is empty: `check review-B-recheck-state: 0 implementation/check-review-B-recheck-state-1792580923034-1591768.log`, read back with akrogon log.

Read all nine new proof logs with akrogon log and compared the failures with the reported temporary breaks:

- **C3:** `check break-c3-wrong-keep-seed: 1 implementation/check-break-c3-wrong-keep-seed-1792580840680-1537295.log`. Wrong incoming seed makes the offline keep case resolve sharp against the stopped registry and fail. This demonstrates rejection of losing the complete HEAD seed.
- **C4a:** `check break-c4-incoming-head-bytes: 1 implementation/check-break-c4-incoming-head-bytes-1792580850530-1548794.log`. Writing HEAD bytes instead of the advanced incoming lock makes the pin-advance case fail its real frozen install. This is a behavior failure rather than an output-note mismatch.
- **C4b:** `check break-c4b-keep-resolves-range: 1 implementation/check-break-c4b-keep-resolves-range-1792580858565-1555178.log`. Wrong seed on ranged keep dependencies fails the explicit sharp@3.0.0 retention assertion. The preceding C4a break was still present, but its earlier log shows the retention case passing, isolating the newly observed retention failure to C4b.
- **C5 preview:** `check break-c5-preview-stages: 1 implementation/check-break-c5-preview-stages-1792580878970-1571857.log`. Premature staging fails the first preview case while reading the temporary staged bun.lock. The failure occurs inside the staged build, before preview output, so it demonstrates a forbidden bun build rather than a note mismatch. The first case suffices even though later preview cases are not reached.
- **C5 no-op:** `check break-c5-noop-stages: 1 implementation/check-break-c5-noop-stages-1792580884138-1573669.log`. Premature staging makes only the same-release case fail among the criterion cases, with sharp@9.9.9 resolution refused by the dead registry.

Restoration evidence follows all temporary breaks: `check root-lock-restored: 0 implementation/check-root-lock-restored-1792580889438-1577347.log` (15 cases), `check root-check-restored: 0 implementation/check-root-check-restored-1792580891859-1580742.log` (5), `check root-worktree-restored: 0 implementation/check-root-worktree-restored-1792580892699-1581733.log` (8), and `check install-restored: 0 implementation/check-install-restored-1792580893247-1583025.log` (3).

The intentional red runs are sensitivity proofs, not unresolved head failures. The unchanged committed head retains its existing green akrogon verify receipt and full fixture-suite proof. No redundant rerun is required. Request merge.
