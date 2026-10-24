# Review B: satellite-upgrade-seed-release

Date: 2026-10-23. Phase: check.review. Verdict: **fix**.

Base: `bce7309df1aff2ff5d0820e3bb148f1d16939a59`.
Reviewed head: `7935f1a480d003b9215f6a731f8a1452905e6d6f`.
Initial blind review. Debate artifacts were absent as expected for debate=no. No peer review was read. No code or commits were changed.

## Fixes

### F1 — Criterion 2's protected-profile collision outcome has no proof

Brief criterion 2 requires two protected holders sharing a pair **or profile** to halt `VARIANT_ASSIGNMENT_INVALID`, naming both sites and `renderer_upgrade`. The new protected-collision fixture at `variant-assignment.test.ts:1032` gives d-1/d-2 the same pairs but different profiles, so it halts in the pair loop before reaching the profile collision branch at `variant-assignment.ts:876`. The other new fixtures exercise releasable profile collisions or exhaustion. Existing `profile-assignment.test.ts` covers occupancy, allocation, unknown profiles and theme eligibility, but no two-protected-profile collision.

Consequence today: the report claims criterion 2 is proven, while no test would catch removal of the protected-profile halt or its required site/route context. This is a missing explicitly required outcome, not a claimed product malfunction or a request for extra coverage.

Add a case using the existing `ensureNetworkAssignments` fixture helpers: two protected holders with distinct main and chrome pairs and the same valid profile, under an upgrade listing them. Assert the typed halt, both site IDs, `renderer_upgrade`, and unchanged assignment bytes. Keep pair collisions out of this fixture so it reaches the profile branch. Run the updated criterion proof after the last fixture change and retain its evidence. Existing machinery can run this missing case, so the repair workflow's missing-case handoff to A applies.

Evidence: `check review-b-existing: 0 implementation/check-review-b-existing-1792741440946-1738152.log` and `check review-b-assignment: 0 implementation/check-review-b-assignment-1792741468945-1740451.log`, read back with `akrogon log`. All 46 tests pass, including the pair-only protected collision. The criterion's profile outcome remains unexercised.

## Implementation and documentation assessment

The shared predicate matches D1 and is used by both pair and profile dedupe. Migration precedes occupancy, keeper selection and target-only writes remain intact, and both protected-collision messages include the route. Render and photo-gate callers pass the upgrade through before preparing sites. No product defect found in the reviewed diff.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the renderer `SKILL.md`, and the run/photo-gate subroutine descriptions. Their migration and unprotected-release descriptions remain consistent with the change. The owned step-3 comment describes the new rule. No AREA.md changed and no index update is needed.

## Verification

Paths below are relative to this leaf. Cited logs were read with `akrogon log`.

- Recorded c1/c2/c3 green runs on the reviewed head: `check c1: 0 implementation/check-c1-1792741292755-1668879.log`, `check c2: 0 implementation/check-c2-1792741292911-1669050.log`, `check c3: 0 implementation/check-c3-1792741293065-1669199.log`. They use the planned commands and postdate the final test changes.
- Recorded red runs demonstrate the original protected-pair halt: `check c1: 1 implementation/check-c1-1792741042682-1460557.log`, `check c2: 1 implementation/check-c2-1792741050542-1461375.log`, `check c3: 1 implementation/check-c3-1792741052699-1461508.log`.
- Existing `akrogon verify` cheap result is green at this head: `check cheap: 0 implementation/check-cheap-1792741331193-1671178.log`. No checks, test scopes or runner configuration were removed or disabled. No proof-command correction occurred.
- Review rerun after the configured locked setup: `check review-b-assignment: 0 implementation/check-review-b-assignment-1792741468945-1740451.log`. Both assignment test files: 46 pass, 0 fail, 430 assertions. This retained run also supplies the report's otherwise uncited full assignment-test evidence.
- Exploratory `review-b-profile-proof` exited 2 because it also named nonexistent `scripts/version.ts`. This was a source lookup, not a failing test/check. The corrected boundary lookup passed: `check review-b-proof-boundaries: 0 implementation/check-review-b-proof-boundaries-1792741483514-1742529.log`.

No live operations, grants, credentials or cleanup fixtures were required. No reusable Nits or lesson changes.

## Test-Change trailers

All three commits carry the exact changed test path `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts`, which matches `src/test-files.ts`.

- `059d17b556b331278591256f74711a4c0a54b6ba`: adds the three criterion fixtures, citing #365's protected-collision failures. Accepted as new tests.
- `bd6ba0339c2418105b0c1a3b4bb6e01980c7036b`: corrects planted slots to the OLD frozen table and derives expectations from those slots. Accepted against the parser's own-version module contract and the design's requirement to read frozen tables. Collision shapes and intended outcomes remain the same.
- `7935f1a480d003b9215f6a731f8a1452905e6d6f`: wraps the map callback and narrows the stored byte comparison for strict typechecking. Accepted against the actual map callback signature and compiler failure recorded in the implementation report. No existing behavior expectation was removed.

## Operator actions

None.

## check.repair — 2026-10-23

Read both initial reviews against unchanged head `7935f1a480d003b9215f6a731f8a1452905e6d6f`. A reported no Fixes. B's F1 is the only open Fix and is a missing proof case, not a proven product defect. No B-owned repairs, commits, operator actions or reusable Nits remain. No code, test, proof inputs or commands changed, so earlier green evidence remains applicable and no checks were rerun for this handoff.

### Handed to A

- **F1:** Brief criterion 2 lacks the protected-profile collision case. Existing tool: `bun test` with `ensureNetworkAssignments`, `seedTargetAt`, `writeAssignment`, `writeBuildRecord` and `runPrepass` in `variant-assignment.test.ts`. Add two protected upgrade-listed holders with distinct pairs but one shared valid profile, assert the typed halt naming both sites and `renderer_upgrade`, and preserve assignment bytes. Keep the case within the planned c2 proof's selection and record a current run after the final test edit. Exception: check.repair explicitly assigns a missing case runnable by existing machinery to A.

## check.review re-check — 2026-10-23

Verdict: **ready**. F1 is closed. No new findings, Nits or operator actions.

Prior reviewed base: `bce7309df1aff2ff5d0820e3bb148f1d16939a59`. Prior reviewed head: `7935f1a480d003b9215f6a731f8a1452905e6d6f`. Repaired head: `4a1dac76240570b4e7a63b988bc28dcfdb89ee2a`. Base remains unchanged. The report records no branch refresh during check.fix, and the repair is one descendant commit, so no refresh range-diff was needed. Reviewed only that repair diff: 42 added test lines, no product edits or changed existing expectations.

The added e-1/e-2 fixture has built, upgrade-listed review holders, distinct main and chrome pairs, and one shared valid profile. It reaches the profile collision halt and asserts its code, both site IDs, profile ID and `renderer_upgrade`. Both recorded files retain their bytes and the fileless e-3 remains unwritten. This closes the missing criterion-2 outcome within the existing c2 command's selection. No documented behavior changed.

Repair commit `4a1dac76240570b4e7a63b988bc28dcfdb89ee2a` carries `Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts adds one case to the criterion-2 fixture: protected-profile collision halts naming both sites and the route (check.fix F1, review-B.md); no existing expectation changed`. Accepted: it adds the exact case required by criterion 2 and F1, using existing helpers without changing earlier assertions.

Evidence read back with `akrogon log` (paths relative to this leaf):

- `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792741749680-1997272.log` retains the repair diff and current report.
- `check c2-profile-break: 1 implementation/check-c2-profile-break-1792741663791-1947878.log` shows the new case failing at the expected halt assertion when the profile guard is deliberately weakened to require three protected holders. The final diff confirms that deliberate break was reverted.
- `check c2: 0 implementation/check-c2-1792741673091-1955555.log` proves the repaired fixture passes, with 28 assertions, after its final edit.
- `check c1: 0 implementation/check-c1-1792741677071-1958434.log` and `check c3: 0 implementation/check-c3-1792741677278-1958744.log` provide current runs of the other planned proofs after the test file changed.
- `check cheap: 0 implementation/check-cheap-1792741716414-1962324.log` is the report's green `akrogon verify` run on the repaired head. No required command was skipped, filtered beyond its planned scope or disabled.

Existing current evidence is sufficient. No further test reruns or code changes were necessary in this re-check.
