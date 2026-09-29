# Brief 8: repair gate approval + runbook (A-F1, A-F2, B-F1, A-N1, N3)

## 1. Goal

Repair review findings A-F1, A-F2, B-F1 and nits A-N1, B-N3 (plan Implementation notes 2026-09-28). All in the purchase/approve surface.

## 2. Numbered acceptance criteria

1. A-F1: gate writes `purchase_approval` whenever any affected non-deferred site lacks a ready domain (new or existing). All-existing pending surface: approval written without caps, purchase adopts via `adoptExistingZone`, no `PURCHASE_APPROVAL_MISSING`. Mixed surface with only existing pending: same. Caps required only when a pending site is `new`-mode; G7 all-ready run still writes no approval and reads none.
2. B-F1: caps validated at gate CLI and in `approveSatelliteGate`: both flags together, finite numbers > 0, else `PURCHASE_CAPS_MISSING` (no partial/NaN/non-numeric/negative recording). Tests: flag alone, non-numeric, trailing flag, negative, programmatic NaN.
3. A-F2: runbook v2 section no longer claims pre-gate STATUS shows spend caps. Correct claim per design: STATUS shows planned names + assigned accounts; the operator approves names/accounts/caps with the gate via flags; the approval prints them with the caps before recording.
4. A-N1: evaluate registrar idempotency: if the Cloudflare registrar API surface in this repo supports an idempotency key/header cheaply (reuse `persistIdempotencyKey`/`deriveIdempotencyKey`), wire it into `registerDomainRequest` with a test; otherwise record explicit limitation with the evidence (what the API offers) and do not invent a protocol.
5. B-N3: `purchase-approval.ts` imports `PurchaseApprovalSite` from satellite-ledger.ts instead of redeclaring it; types + tests green.
6. Existing suites stay green: purchase tests, resolve-gate tests, blueprint test, fixture runner (default + --to-gate).

## 3. Read-first list

- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (gate write condition, CLI parsing)
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (`sitesNeedingPurchase`, `siteDomainReady`, `checkPurchaseApproval`, `registerDomainRequest`)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (purchase_approval caps exclusiveMinimum 0)
- `.claude/skills/dev-cf-domain-purchase/subroutines/connectors/cf-registrar-register.md` (idempotency doc for A-N1)
- `.claude/workspaces/seo/satellite-network/runbook.md` (v2 section)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `resolve-gate.ts`: replace `pendingNewSites` gate-write condition with pending planned-domain sites (mode new|existing, not ready); caps-required iff any pending is `new`; validate caps (finite, > 0, both present) before `purchaseApprovalFor`, halting `PURCHASE_CAPS_MISSING` otherwise. Keep legacy contract untouched (caps ignored, no write).
- `purchase-approval.ts`: N3 import; A-N1 wiring only if the API supports it (check cf-registrar-register.md + existing registration call shapes first).
- `runbook.md`: A-F2 rewording (design sentence is authoritative).
- Tests: resolve-gate.test.ts (existing-only approval without caps; mixed; caps validation cases), purchase-approval.test.ts (existing-only surface end-to-end through the registrar stub), idempotency test only if wired.
- `purchaseApprovalFor`/`checkPurchaseApproval` already cover existing sites — no change expected there; verify by test.

## 5. Do-not, reasons and exceptions

- Do not weaken G7: all-ready still means no approval written or read. Exception: none.
- Do not require caps for existing-only surfaces: adoption is free; requiring caps would invent a charge. Exception: none.
- Do not invent a registrar idempotency protocol: wire only what the repo's API surface supports, else record the limitation. Exception: revised brief from B.
- Do not touch deploy-core, run-network, or the seam: brief-9 owns them. Exception: none.
- Restated: G7 stays exact, no invented charges or protocols; deploy files belong to the next brief unless B revises.

## 6. Ordered steps

1. Gate write condition + caps validation (criteria 1-2): red/green per case.
2. Runbook reword (criterion 3).
3. Idempotency evaluation + conditional wiring (criterion 4).
4. Type import (criterion 5).
5. Suite greens (criterion 6) + section 7 commands.

Advisory size: about 5 files and under 18 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-cf-domain-purchase/test/ ./.claude/hooks/tests/resolve-gate.test.ts
bun .claude/workflow/scripts/test-satellite-network-blueprint.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
