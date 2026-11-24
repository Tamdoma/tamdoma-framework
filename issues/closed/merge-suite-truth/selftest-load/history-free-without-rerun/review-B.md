# Slot B review

Phase: `check.review`, 2026-11-23  
Base: `c49b7f2f4aaf6e158715346afd339a222c6ab755`  
Reviewed head: `7e3e6c0166f3bf249378fb7b34f245ee8c133278`  
Verdict: `fix`

## Fix

**F1. Removing the nested run drops the only automated check at the boundary that failed in #690.** Installed sites get framework files as snapshot commits and retain their site's own `origin/main`. In that real configuration, prior versions of `finding-records.test.ts` tried to load a framework path from the site merge base and `content-batch-schemas.test.ts` tried to load the missing producer commit `c660cdb05e`. The [closed #690 brief](../../../../closed/verify-history-free/verify-history-free/brief.md) and [pre-fix traces](../../../../closed/verify-history-free/verify-history-free/plan.md) record both failures. The old hooks test ran the satellite suite inside that exact Git history shape on every producer merge. This diff removes that check. The kept `framework:verify:rest-b` invocation runs in the producer checkout, where the missing framework objects can resolve. The kept hook test runs only the schema gate, and the one-time C3 scratch run proves this snapshot passes. The consequence today is that merge verification loses its check for this known consumer failure. The chart's pre-cut read calls this an accepted risk, but the leaf also adopts standing design's requirement to keep coverage for real past regressions, and the [repo testing guide](../../../../../.claude/guides/testing.md) requires a cheaper test shown red on a planted defect when moving a check out of a slower test. Resolve that conflict while preserving the leaf's single-suite-run and no-checkout-copy outcomes. This is a coverage finding. The current consumer run is green.

## Verification

- C1 and C4: `implementation/check-c1-grep-1795466039319-1853792.log` shows only the script definition and the rest-b invocation in `package.json`. Both no-match greps exited 1 as expected. Inspected the `framework:verify` → `framework:verify:core` → `framework:verify:rest-b` chain and the hook test diff.
- C2: `implementation/check-c2-gate-test-final-1795466118864-2743982.log` shows the planned gate command passed on the reviewed head with all four checks of ref/env configurations. The real gate uses the marker before consulting `origin/HEAD`. The planning probe without the marker, `implementation/check-gate-no-marker-red-1795465300924-972329.log`, returns no `skipped` key, which the retained assertion rejects.
- C3: `implementation/check-c3-history-grep-1795466045452-2553734.log` shows no matches. `implementation/check-c3-scratch-suite-1795466097025-2629310.log` shows the configured satellite script and 929 pass, 0 fail in 30.26 s. The replay from `7939daa582` to the reviewed head changed only an unrelated hook test and lesson records. The satellite proof inputs remained current.
- Configured `cheap` is green on this head, receipt `48ec4c27-066f-4d9b-892f-d38ab939bcd3`, with setup and command both exit 0. `git diff --check` passed. No planned proof command corrections or runner filters in the diff. The local proof runs did not use paid sessions.
- The hook area and framework architecture docs still describe the runner. The testing guide applies to the changed regression coverage as recorded in F1. No AREA file changed.

## Test-Change trailers

All three changed files match the test-file path rule in `src/test-files.ts`. Trailers from `origin/main..HEAD`, with source judgments:

- `ef4281ca41` — `Test-Change: .claude/hooks/tests/verify-history-free.test.ts issue #849 + leaf brief: deleted nested suite rerun (criteria 1,4), marker helper test died with materializeFramework, gate test rebuilt on minimal scratch (criteria 2,3); existing expectations changed only by scratch shape`. The brief supports the gate fixture change and removal of the obsolete marker-copy test. #849 establishes the nested run's cost. F1 identifies the consumer coverage unique to the nested run.
- `caa767195f` — `Test-Change: .claude/skills/write-satellite-content/test/chrome-label-context.test.ts leaf brief criterion 3: deleted base-build comparison that reads git show of AKROGON_BASE, a history a consumer repo lacks; live shapes stay asserted by the kept tests`. The owner brief's criterion 4 compares against that leaf's previous context. The old test instead loads a moving base with shims for intervening changes. The retained prep, chrome-repair and slot-render cases check current delivery.
- `7e3e6c0166` — `Test-Change: .claude/skills/write-satellite-content/test/writer-contract-context.test.ts leaf brief criterion 3: deleted base-build comparison that reads git show of AKROGON_BASE, a history a consumer repo lacks; live shapes stay asserted by the kept tests`. The owner brief's criterion 8 likewise compares against that leaf's previous context. The current citation, verify-route, and writer-versus-dilutor assertions stay.

## 2026-11-23 check.repair

Reviewed head remains `7e3e6c0166f3bf249378fb7b34f245ee8c133278`. Slot A recorded no additional Fixes. The working tree is clean and `git diff --check` passed. The existing C1–C4 proofs and green cheap receipt still apply to this head.

### Handed to A

- **F1** — Locked brief and design decision. C3 explicitly makes the consumer-boundary proof a one-time report run. Q1 also rules out a kept replacement check and fixes the sole recurring invocation at rest-b with `package.json` untouched. The current C3 command already passes at the consumer boundary (929 tests). Another run or a command correction would leave the recurring coverage gap unchanged. A recurring replacement or a change to where the sole merge run executes requires reconciling Q1 with the standing regression-retention rule and the repo's cheaper-proof rule. Preserve one satellite suite run per merge and removal of the full checkout copy when resolving the conflict.

## 2026-11-23 check.review after check.fix

Base `49d70762bdf885adb6c81775324852dbc4fb0830`. Reviewed head `31ce50938fd8fb4aa9e284ebd3fdde64528ed6c5`. Verdict `ready`.

F1 is closed by the operator's [leaf-specific decision](design.md#standing-design) to accept the loss of recurring consumer-boundary coverage for #690. The one-time consumer proof remains required and passed.

The independent range-diff of `c49b7f2f4a..7e3e6c0166` against `49d70762bd..31ce50938f` marks every leaf patch equivalent and all three `Test-Change:` trailers carry through. The branch is clean and `git diff --check` passed. No repair patch introduced a finding.

I read the round-2 C1/C4 grep, C2 gate and C3 grep logs. The gate test passed with 17 assertions. The 929-pass C3 scratch run remains valid: comparing its tree at `7939daa582` against this head shows only lesson records and unrelated hook tests. The satellite suite paths, shared inputs, manifest, lockfile and Bun test config are unchanged. The current-head verify receipt `d16b475b-c1a7-4689-8079-57de550d52cc` records setup and the configured cheap check both exiting 0.
