# Slot B review

Base `519043f1863206b7394cc5b75d605ae209997883`  
Reviewed head `6059077bf4c744e9d49f255063b7ac8d8e37fefe`  
Verdict `fix`

## Fixes

- **F1. Criterion 1's test misses the client-only dossier path.** The article fixture writes `BARE_CLIENT` as both `client.name` and a geography provider in `.claude/skills/write-satellite-content/test/verify-network.test.ts:2624`. Removing `dossier.client.name` from the collector's set left the test green because the same name remained in the provider list. Provider discovery emits a dossier with a client name and empty geographies for networks without review sites (`.claude/skills/arch-discover-providers/scripts/build-providers.ts:506`). In those networks a regression could flag the bare client name in article cells and bullets. Keep the active-dossier proof for the other provider and exercise the client name with an inactive dossier in the same criterion proof. `check review-b-without-client: 0 implementation/check-review-b-without-client-1795629080596-808495.log`.
- **F2. Criterion 3's tests miss the off-list “based in” form.** The ranked-row tests exempt `Beta Hydro, based in Tucson` in the ranked list (`.claude/skills/write-satellite-content/test/verify-network.test.ts:7771`). Their off-list case uses `Rival Air (Tucson)` (line 7849). All seven ranked-row tests passed with a deliberate break that exempted `<Provider> based in <City>` in sentences on every page kind. A repeated authored sentence of that exact form could disappear from repairs with those tests green. Extend the existing off-list proof with the exact form and verify that the global exemption turns it red. `check review-b-global-based-in: 0 implementation/check-review-b-global-based-in-1795629081361-808929.log`.

## Verification

- Verified the planned filtered cases in `implementation/check-lane-c1-c2-after-u1-1795628811738-628997.log` and both cases on the final head in `implementation/check-proof-satellite-content-1795628871309-637941.log` (945 passed, zero failed). The planning log `implementation/check-c1-bare-names-red-1795628503332-533362.log` shows four bare-name findings before the fix. The deliberate substring break in `implementation/check-c2-substring-break-red2-1795628525955-544002.log` hid both containing-sentence findings.
- Traced live and read-only site collection through `collectSite` to `repeatGroups`. Exempt body units leave before pairing, including against plan-owned labels. The prior cell guard and the ranked-row detector stay in place. The verify-network and shared gate callers use that collector.
- Confirmed criterion 4 by tracing the evidence serializer and the copy-cycle baseline to their unchanged fields. The removed sentence array reached neither consumer. The proof suite includes the existing bound-verdict and copy-cycle tests. Typecheck, setup and configured cheap checks are green in `implementation/check-lane-typecheck-after-u2-1795628826883-630550.log`, `implementation/check-setup-1795628879473-647192.log` and `implementation/check-cheap-1795628903837-647192.log`.
- Read the new exact-name bullet in the shared rule for criterion 5 and followed the writer, verify and repair pointers to it. The 12 rule propagation checks are green in `implementation/check-lane-rule-doc-after-u3-1795628833548-633283.log`. No AREA file changed.
- No planned tests were removed or disabled. The focused tests ran after their last test-file edit, and the full planned suite ran after all product changes. Both review probes used temporary in-memory source substitutions and left the worktree clean.

## Test-Change trailers

- `8734387aae` — `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds the two bare-name cases and the writeProviders clientName parameter; no existing expectation changed`. This is the only changed test path under `src/test-files.ts`. The trailer accurately describes the new cases for brief criteria 1 and 2 and the default-preserving fixture parameter. F1 concerns the first case's coverage.

## 2026-11-25 check.repair

Reviewed head `6059077bf4c744e9d49f255063b7ac8d8e37fefe`  
Repaired head `b401e29b9cf2047d08a72f58592f724d86ac102c`

- **F1** (`2df4246f25`, brief criterion 1). The existing `runVerify` test now runs the active dossier fixture and an inactive dossier fixture with empty geographies and only the client name in both the table and the bullets. The old test passed without the explicit client entry (`implementation/check-review-b-without-client-1795629080596-808495.log`). With the same temporary omission, the added case found the two client repeats while the active case still passed. Both cases pass against the committed collector. `check repair-b-f1-without-client: 1 implementation/check-repair-b-f1-without-client-1795629239707-911714.log` and `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1795629240318-912521.log`.
- **F2** (`b401e29b9c`, brief criterion 3). The existing article peer test still checks `Rival Air (Tucson)` and now also requires a repeat for `Beta Hydro, based in Tucson`, the same form the ranked-list test exempts. The old ranked-row tests passed under a global based-in exemption (`implementation/check-review-b-global-based-in-1795629081361-808929.log`). With that same deliberate break, the new article assertion failed and the other six ranked-row tests passed. All seven pass against the committed collector. `check repair-b-f2-global-based-in: 1 implementation/check-repair-b-f2-global-based-in-1795629265742-927713.log` and `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1795629267127-936688.log`.

Both commits carry the criterion source in their `Test-Change:` trailer. The probe substitutions ran only in memory. The two repair commits touch only `verify-network.test.ts`.

Verification on the repaired head

- Criterion 1 and 2's planned focused commands passed. `check repair-b-final-c1: 0 implementation/check-repair-b-final-c1-1795629287735-982091.log` and `check repair-b-final-c2: 0 implementation/check-repair-b-final-c2-1795629288311-982334.log`.
- `bun run test:satellite-content` passed 946 tests across 42 files in 26.57s, including the ranked-row and bound copy-evidence tests. `check repair-b-final-satellite: 0 implementation/check-repair-b-final-satellite-1795629320370-983708.log`. The rule propagation tests also ran in this suite. Criterion 5's rule text is unchanged from review.
- `bun run skills:typecheck` passed. `check repair-b-final-typecheck: 0 implementation/check-repair-b-final-typecheck-1795629293738-982603.log`.
- `akrogon verify` wrote green leaf receipt `dcdd0eb3-623a-4275-a797-f9225f575e93` on the repaired head. Setup and cheap both exited 0. Logs `implementation/check-setup-1795629322154-992380.log` and `implementation/check-cheap-1795629346610-992380.log`.
