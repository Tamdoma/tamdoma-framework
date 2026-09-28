# Brief 3: Q33 purchase rule + gate approval

## 1. Goal

Implement the Q33 domain rule and gate-recorded purchase approval (plan D3, D4). Covers plan steps 8-13 and criterion C9 (plus the purchase half of C14: no-POST completion, caps rules).

## 2. Numbered acceptance criteria

1. On a 0.4.0 ledger, `new`-mode candidate list is exactly `[site.domain.name]`; `generateSlugCandidates` is not called; `existing` adopts only the planned name via `adoptExistingZone`.
2. Unavailable, premium, or over-cap planned name halts `PLANNED_DOMAIN_UNAVAILABLE` for that site, writes no purchase for it, other sites continue.
3. Gate is the sole approval on 0.4.0: no matrix presented, no selection asked; missing approval halts `PURCHASE_APPROVAL_MISSING` before any POST; recorded name/account differing from ledger/config halts `PURCHASE_APPROVAL_STALE` naming the site; availability, price, and caps rechecked immediately before each POST via `assertAvailabilityStillRegistrable` + `enforceSpendCaps`; over-cap price halts that site `PLANNED_DOMAIN_UNAVAILABLE`.
4. Terminal rule: purchase attempts every eligible site, keeps successes, exits `NETWORK_INCOMPLETE` naming each halted/unready site unless all ready; reruns skip ready sites.
5. A 0.3.0 ledger keeps today's candidate generation + approval matrix byte-identical in behavior (existing purchase tests pass unmodified).
6. `admin-satellite-approve` renderer branch writes `purchase_approval` (names, accounts, caps) via `updateNetworkLedger` when the operator approves; caps args required only when an affected `new` site is not ready, else approval without caps and no field written; missing caps when needed halts `PURCHASE_CAPS_MISSING`; all-affected-ready completes purchase with no POST and reads no approval.
7. Registrar-fixture tests cover: recorded approval purchases; missing approval; stale approval; over-cap price; unavailable/premium planned name; existing adopt; other-sites-continue; 0.3.0 matrix intact.
8. `per-network.md` documents the renderer vs legacy branches.

## 3. Read-first list

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (HALT_CODES, candidate/approval/spend functions)
- `.claude/skills/_shared/libraries/build-record.ts` (`ledgerBuildContract`)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`updateNetworkLedger`, ledger types)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (0.4.0 properties)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (renderer branch) + SKILL.md
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` (registrar fixture pattern to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`:
  `PurchaseApproval { gate_handoff_id: string; approved_at: string; currency: 'USD'; max_network_spend: number; max_account_spend: number; sites: { site_id, name, mode: 'new'|'existing', account_id }[] }`,
  `purchaseApprovalFor(ledger, config, gateHandoffId, caps)`, `checkPurchaseApproval(approval | null, ledger, config)` returning missing/stale halts.
- Edit `domain-purchase-core.ts`: add `PLANNED_DOMAIN_UNAVAILABLE` (+ approval halt codes) to HALT_CODES; branch per-network flow on `ledgerBuildContract(ledger)`; planned-name-only path with pre-POST recheck; terminal `NETWORK_INCOMPLETE` aggregation. Read registrar through the `cloudflareTransport()` lookup from brief-4's `cf-transport/transport.ts` if it exists, else keep current fetch injection (brief-4 wires it; do not duplicate).
- Edit `ledger.schema.json` + satellite-ledger.ts type: top-level `purchase_approval` for 0.4.0.
- Edit `resolve-gate.ts` + admin-satellite-approve SKILL.md: caps args, approval write, `PURCHASE_CAPS_MISSING`, G7 no-op path.
- Edit `subroutines/phases/per-network.md`: renderer vs legacy contract branches.
- New/extended purchase tests under `.claude/skills/dev-cf-domain-purchase/test/` using existing `FetchLike` stub + registrar fixtures (no real network).
- Assigned account per site comes from the network config hosting assignment (same source preflight uses); do not invent a new assignment mechanism.

## 5. Do-not, reasons and exceptions

- Do not alter 0.3.0 behavior: old-contract networks must keep today's flow (Q12). Existing tests stay green unmodified. Exception: none.
- Do not pick another name or ask a second selection on the renderer path: Q33 says buy the planned name or halt. Exception: none.
- Do not POST before approval validation on the renderer path: criterion 3 requires pre-POST halts. Exception: none.
- Do not change `adoptExistingZone`'s verification semantics: reuse it for planned-name adopt. Mismatch with evidence if it cannot serve. Exception: revised brief from B.
- Restated: legacy behavior frozen (Q12), no fallback names or late approvals (Q33/C9); interface gaps return as mismatch unless B revises the brief.

## 6. Ordered steps

1. Approval lib + schema (criteria 3, 6): types and pure functions first with unit tests red/green.
2. Core branch (criteria 1-4): renderer path with halts + terminal rule; legacy path untouched; red/green per case in criterion 7.
3. Approve gate (criterion 6): caps args + write + G7 paths, red/green.
4. Subroutine doc (criterion 8).
5. Full purchase test file green + section 7 commands.

Advisory size: about 6 files and under 24 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-cf-domain-purchase/test/
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
