# Brief U6r2: Land authorized fixture adjustments (remainder)

Remainder brief after the second U6 mismatch, which is accepted. The worktree already contains the full brief-6r implementation plus two verified test-only adjustments. This brief authorizes exactly those two and instructs commit and return. No new implementation is expected.

## 1. Goal

Verify, commit, and report the U6 scope with two authorized adjustments. Completes plan D11, steps 13 to 14, covering C1 and C5 suite proof.

## 2. Numbered acceptance criteria

AC1. `run-fixtures.ts` never sets the deployer override. `deployer-mock.ts` is deleted and repo grep for it is clean.
AC2. CF_TEST placeholders are set and every stage 1 and abort-restore invocation passes `dry_run: true`.
AC3. All site references use `site-1`, `site-2`, `site-3`.
AC4. All brief-6r section 4 cases hold, plus authorization (a): manifest byte identity compares with the `README.md` manifest line filtered out, because the README embeds wall-clock `link_removed_at` from receipts; plus authorization (b): the two `STAGE_2_FAILED` cases mutate `site-3` to Pages before stage 2, because only the Pages archive mock consumes the simulate flags. No other deviation from brief-6r exists in the diff.
AC5. The full run-fixtures suite passes 25/25. Paste the tail output.
AC6. The section 7 command passes in the worker worktree.

## 3. Read-first list

- `implementation/brief-6r.md` for full case context
- Current worktree diff of the two owned paths for what is already applied
- `.temp/u6r-run-fixtures-diag2.log` passing tail and `.temp/u6r-run-fixtures.diff` for the verified state
- Skill folder `ponytail.md` (no new code; verify and land)
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites landed: U1 to U5 plus U7 and U8. The implementation is already in this worktree.
Paths this unit owns (no other unit touches them):
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts`
- `.claude/skills/admin-satellite-network-decommission/test/fixtures/peer-skill-mocks/deployer-mock.ts` (delete)
Shared test resource or consumed output: none.

Authorization record. The only permitted deviations from brief-6r section 4 are (a) and (b) from AC4. When the worktree diff matches brief-6r plus exactly these two, commit it. When the diff contains any further unbriefed change, stop with a mismatch naming the hunk.

## 5. Do-not, reasons and exceptions

DN1. Do not edit scripts, fixtures, package.json, or docs. Reason: other units own them. Exception: none.
DN2. Do not add scope beyond verifying and landing. Reason: the work is done. Exception: none.
DN3. Do not weaken assertions beyond (a) and (b). Reason: proof value stays. Exception: none.
DN4. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are unit ownership and proof value. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Diff the two owned paths against HEAD and confirm brief-6r scope plus exactly (a) and (b) for AC1 to AC4.
S2. Run the full suite for AC5 and paste the tail.
S3. Run the section 7 command for AC6 and paste output.
S4. Commit the edit plus the delete with message `repair-shutdown-deploy u6: fixture suite on real deploy entry`, then fill section 8 and return.

Advisory size: verification and landing only, under 8 turns.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. The S2 suite run is this unit's targeted verification with pasted output, not the full suite.

## 8. Done-when, evidence and report

Done when AC1 to AC6 hold. Evidence is the S2 suite tail, the section 7 output, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
