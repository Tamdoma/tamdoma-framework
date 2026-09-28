# Brief FIX1: Review wording plus guard hardening

Repair round 1. Fixes review-A F1 with same-class siblings, review-A N1, and review-B N1. No criterion is weakened and no test file changes.

## 1. Goal

Replace stale payload-signature wording with anchor-absence wording in the missed docs and harden route validation to the D1 contract. Covers plan step 17 follow-up and the D1 `ShutdownRouteLink` type.

## 2. Numbered acceptance criteria

AC1. `admin-satellite-network-decommission/subroutines/phases/stage-1.md` step 11 reads `11. Refuse cooldown while any client link anchor remains on a resolved route.` with no `payload signature` text in the file.
AC2. The decommission SKILL.md live-verify row reads `Verify client link anchor absence through browser-core shape.` with key inputs `resolved routes`, and the quickref `LIVE_VERIFY_FAILED` line reads `browser-core verification still finds a client link anchor.`
AC3. `assertRoute` in `shutdown-core.ts` rejects a client link with empty `anchor_text` or `position` outside `footer`/`body`, halting `INVALID_HANDOFF` with the slug in context.
AC4. The deploy SKILL.md `phases/shutdown` row use-when column reads `Never dispatched as an agent route.`
AC5. `bun run test:satellite-network-decommission` passes 26/26, `bun run test:satellite-shutdown-proof` passes, and the section 7 command passes, all without any test edit. Paste all three tails.
AC6. Grep for `payload signature`, `client_payload_signature`, `link-bearing URLs`, and `link_bearing_urls` over both owned skills returns only the intentional negative assertion in `run-fixtures.ts`.

## 3. Read-first list

- `../review-A.md` F1 plus N1 and `../review-B.md` N1 for exact findings
- The 5 owned files in current form
- Leaf plan `../../plan.md` D1 contract plus the round 1 implementation notes
- Skill folder `ponytail.md` (minimal diff, no new surface)
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites landed: all U1-U8 plus B repairs at lane head.
Paths this unit owns (no other unit runs in this round):
- `.claude/skills/admin-satellite-network-decommission/subroutines/phases/stage-1.md` (step 11 line only)
- `.claude/skills/admin-satellite-network-decommission/SKILL.md` (live-verify row only)
- `.claude/skills/admin-satellite-network-decommission/kit/quickref.md` (LIVE_VERIFY_FAILED line only)
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (`assertRoute` link predicate only)
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` (shutdown row use-when cell only)
Shared test resource or consumed output: none.

Exact edits. Stage-1.md step 11 becomes AC1 wording. SKILL.md row becomes `` | `validation/post-deploy-live-verify` | Verify client link anchor absence through browser-core shape. | Stage 1 finishes deploys. | yes | resolved routes | live verify gate | ``. Quickref line becomes `` - `LIVE_VERIFY_FAILED`: browser-core verification still finds a client link anchor. ``. The `assertRoute` link predicate becomes `value.client_links.some((link) => !isNonEmptyString(link?.url) || !isNonEmptyString(link?.anchor_text) || (link?.position !== "footer" && link?.position !== "body"))`. The shutdown row use-when cell becomes `Never dispatched as an agent route.`

## 5. Do-not, reasons and exceptions

DN1. Do not edit test files. Reason: AC5 proves no regression only when suites pass as-is. Exception: none.
DN2. Do not touch other lines in the owned files. Reason: minimal repair diff. Exception: none.
DN3. Do not touch any other file. Reason: single-round scope. Exception: none.
DN4. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are minimal diff and regression proof. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Apply the 4 doc edits for AC1, AC2, AC4.
S2. Apply the guard edit for AC3.
S3. Run both suites for AC5 and paste tails. A suite failure caused by AC3 is a mismatch signal: stop and report instead of editing tests.
S4. Run the AC6 grep and the section 7 command, paste outputs.
S5. Commit only the 5 owned paths with message `repair-shutdown-deploy fix1: review wording plus guard hardening`.

Advisory size: 5 one-line edits, under 10 turns.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. The S3 suite runs plus the S4 grep are this unit's targeted verification with pasted output, not the full suite.

## 8. Done-when, evidence and report

Done when AC1 to AC6 hold. Evidence is the two suite tails, the grep output, the section 7 output, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
