# Slot B review — framework-history-fixtures

- Phase `check.review`, 2026-11-25
- Base `880da6e2331fb8b2ff81912cec406ff50b41a10b`
- Reviewed head `7a7d2959b76ee3a59217d0e249925b7cb72be39b`
- Verdict `ready`

## Findings

No Fixes, Nits or operator actions. The release builder drops the folder through `RELEASE_DROPS`. The runner keeps top-level order, runs the moved fixtures second and prints an uncounted folder SKIP when absent. Only the two moved history-read fixtures call `baseModule`, which checks the pin before reading its tree. The updater and retirement behavior follow the design.

Reviewed the reference index, testing guide, factory-update skill and release workflow. No documented behavior changed. The diff contains no `AREA.md`.

## Verification

- C1. `check b-c1-final-release-tree: 0 implementation/check-b-c1-final-release-tree-1795574587837-267662.log` rebuilt release `bddb453a5030c743fa2576e896aa168240f39f16` from the reviewed head and found zero history fixture paths. `check c1-consumer: 0 implementation/check-c1-consumer-1795574247426-128196.log` shows both named scripts exit 0 in each consumer shape, with one folder SKIP and 58 fixtures passed per shape. The kept output confirms the parentless consumer, installed Wrangler and successful fetch. The script sets the installed marker and Wrangler range required by the brief.
- C2. `check c2-framework-suite: 0 implementation/check-c2-framework-suite-1795574279654-128197.log` shows 65 passed, including one PASS for each of the seven moved paths.
- C3. `check c3-depth1-suite: 0 implementation/check-c3-depth1-suite-1795574235051-128198.log` shows a one-commit clone, all seven SKIPs with the planned SHAs and zero failures.
- The original C1 logs and the C2/C3 logs identify `2a10c187b22f2a0190a16e322e74391ed070d2e1`. The report's C1 heading implies the final SHA. `git range-diff` and the shared tree `9d022a874fab5860b72541b6ed7d30def6d3bc59` confirm a trailer-only rewrite. The archive has no export substitutions, and the same pins are outside either depth-1 commit. The C1 release-tree rerun resolves the exact build-ref discrepancy.
- `check a-implement-proofs: 0 implementation/check-a-implement-proofs-1795574185981-127446.log` ran both unfiltered Bun proof files, with 7 and 4 passes. The planning red logs show the two new runner tests failing before the runner change and the old harness case failing in the shallow clone. `check u1-deliberate-break: 1 implementation/check-u1-deliberate-break-1795574037481-104049.log` shows the counted-SKIP break caught by the new test and existing summary assertions. The code and proof inputs match the reviewed tree. The scripts ran the planned product commands and cases. No proof-command corrections or paid launches.
- Receipt `b2136d86-d3ec-4784-acca-8b388f0d64fa` shows configured `cheap` exit 0 for the same tree and reviewed base. The working tree was clean and `git diff --check` passed.

## Test-Change trailers

```text
7a7d2959b7 feat(factory-update): move framework-history fixtures into their own folder
Test-Change: .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts framework-history-fixtures design Q1. Moved to test/framework-history/ with import rewrites; no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/wrangler-removed.fixtures.ts framework-history-fixtures design Q1. Moved to test/framework-history/ with import rewrites; no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts framework-history-fixtures design Q1. Moved to test/framework-history/ with import rewrites; no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/transition-single.fixtures.ts framework-history-fixtures design Q1. Moved to test/framework-history/ with import rewrites; no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/transition-five.fixtures.ts framework-history-fixtures design Q1. Moved to test/framework-history/ with import rewrites; no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/history-read-count.fixtures.ts framework-history-fixtures design Q1. Moved to test/framework-history/ with import rewrites; no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/history-read-parity.fixtures.ts framework-history-fixtures design Q1. Moved to test/framework-history/ with import rewrites; no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/history-read-harness.ts framework-history-fixtures design Q3 and brief criterion 3. baseModule gains the requirePinned guard for PRE_CHANGE_READER so absent pins report FixtureSkip.
Test-Change: .claude/skills/admin-factory-update/test/framework-history/project-wrangler.fixtures.ts framework-history-fixtures design Q1. Move destination of the renamed fixture; import rewrites only, no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/framework-history/wrangler-removed.fixtures.ts framework-history-fixtures design Q1. Move destination of the renamed fixture; import rewrites only, no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/framework-history/bun-pin-drop.fixtures.ts framework-history-fixtures design Q1. Move destination of the renamed fixture; import rewrites only, no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts framework-history-fixtures design Q1. Move destination of the renamed fixture; import rewrites only, no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/framework-history/transition-five.fixtures.ts framework-history-fixtures design Q1. Move destination of the renamed fixture; import rewrites only, no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/framework-history/history-read-count.fixtures.ts framework-history-fixtures design Q1. Move destination of the renamed fixture; import rewrites only, no behavior change.
Test-Change: .claude/skills/admin-factory-update/test/framework-history/history-read-parity.fixtures.ts framework-history-fixtures design Q1. Move destination of the renamed fixture; import rewrites only, no behavior change.

41750ca07f feat(factory-update): glob framework-history fixtures and drop the folder from releases
Test-Change: .claude/skills/admin-factory-update/test/run-fixtures.ts framework-history-fixtures design Q2 and brief criterion 1. The runner gains the framework-history folder glob and the uncounted folder-absence SKIP line; no existing expectation changed.

9ca47811dd test(factory-update): plan proofs for the framework-history move
Test-Change: .claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts framework-history-fixtures brief criterion 1 and design Q2. The folder SKIP line's one-line, uncounted form and the present-folder glob have no existing proof.
Test-Change: .claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts framework-history-fixtures design. The OLD_BASE case reads framework history, which fails in consumer and shallow checkouts the leaf makes the proofs run in; the object-sharing property moves to a synthetic source repo and the requirePinned case drops the OLD_BASE reference.
```

All covered changes carry a trailer under `src/test-files.ts`. The runner cases prove Q2's corrected absence output and Q1's nested discovery. The old `OLD_BASE` assertion conflicts with Q3 and the consumer criterion, as the shallow red shows. The replacement checks alternates and object resolution against a synthetic source. The removed historical checkout was the sole non-HEAD call to `cloneSharedFramework`. The remaining harness cases still call that helper. The runner change matches corrected Q2, both sides of the seven renames match Q1, and the pin guard matches Q3 and C3.
