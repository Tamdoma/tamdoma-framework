# Seat B territory map: deploy-account-binding

Read/proof date: 2026-11-05. Independent map. No other seat's map read.

## System and confirmed mechanism
- F1 Stock: each site's recorded hosting account identity. Config labels select pool credentials; purchase approval and purchase_log record IDs; the live ledger eventually records both ID and label.
- F2 Flows: fresh init calls hostingLedger.assign and pins config overrides; assignedHostingAccounts simulates assignments for renderer approval/check/purchase and legacy approval/registration; writeTerminalPurchaseState persists purchase identity; prepareRun re-picks; transitionToLive finally writes ledger identity/label.
- F3 Broken loop: successful deployment adds the label counted by the next deployment's allocator. A stalled predecessor withholds that count, so later purchased sites select its account and fail the purchase-ID comparison. Allocation depends on successful deployment instead of recorded purchase.
- F4 Pure local proof using actual assignedHostingAccounts and pickHostingAccount: two unlabeled sites/two accounts purchase site-2 on B, deploy selects A before site-1's label, and B after that label. Exit 0. No API or client .spec access.
- F5 Current fresh init already freezes config overrides, so the intake's missing-init inspection matters: new networks need not reproduce this old-network defect. Existing-ledger init returns without assignment repair.

## Material forks
- D1 Which record chooses an already-purchased site's deploy account?
  O1 Re-run round robin after persisting more labels. Cost: extra writes, crash ordering and old-network repair; later label loss recreates the dependency.
  O2 Resolve purchase.cf_assigned_hosting_account_id directly to the configured pool entry. Pick: delete prepareRun's second allocation; the receipt records the completed external action. Cost: explicit reconciliation of independent ID conflicts and updated account-selection expectations.
  O3 Use the receipt label. Reject: it is optional in the purchase schema and mutable; relabeling or reusing a label can reject a valid account or select the wrong one.
- D2 Which failures survive receipt-based resolution?
  O1 Remove the account comparison as redundant. Reject: resolveAccount reads account identity from environment, independently of the pool entry's account_id.
  O2 Require receipt ID = selected pool ID = resolved environment ID; if the site ledger records cf_account_id, require it to agree too. Pick: retain existing missing/unresolved-domain failures and real account drift. Cost: distinguish selection from identity validation without recreating allocation.
  O3 Require old labels to match as well. Reject as an identity rule: renamed labels with unchanged account IDs are not evidence of a different account. A removed receipt account or changed actual ID must still halt; never select another account as a fallback.
- D3 Where should existing bought networks repair?
  O1 Only fresh init or future purchase writes. Reject: already-bought unlabeled sites still fail, and rerunning init does not populate assignments.
  O2 Resolve their existing receipts on ordinary deploy rerun. Pick: no migration command, synthetic label backfill or new assignment stock. Cost: apply the same prepareRun behavior to per-site deploy and pending reconciliation, not just the network loop.
  O3 Backfill the entire ledger before deploy. Cost: multi-site writes, incomplete receipt ordering and reconciliation policy; avoid unless a demonstrated consumer requires that state.
- D4 How far should allocator changes go?
  O1 Rewrite pickHostingAccount/assignedHostingAccounts globally. Reject for this fix: purchase approval staleness, legacy billed account selection and sibling account exclusion all consume them.
  O2 Keep allocation before purchase and remove it only after purchase in prepareRun. Pick: smallest change to the broken feedback loop. Cost: explicitly preserve ledger-ID and credential-ID checks previously reached through the picker/comparison.

## Practitioner questions, pitfalls and proof boundaries
- Q1 What should a real ledger-ID/receipt-ID conflict report? Preserve a hard account-identity failure with both IDs; do not repair contradictory records by overwriting one.
- Q2 Does a renamed or repurposed configured label still expose the receipt's original account ID? Select by ID when present; if the original account is absent, halt instead of using the label's new target. Test rename separately from identity drift.
- Q3 Can a config override request migration of an already-purchased domain? No migration operation appears in the inspected deployment preparation. Treat receipt identity as fixed for this fix; never infer a domain transfer from an override edit.
- A1 Verify old unlabeled purchases with a stalled earlier site, reordered/partial network runs, per-site reruns and pending reconciliation. Later sites must resolve the same purchased account throughout.
- A2 Verify missing receipt, unresolved propagation, receipt account absent from pool, mismatched ledger ID, and mismatched environment ID still halt before deployment. Verify an absent/stale receipt label with valid ID still resolves.
- A3 Keep fresh-init pinning, sticky/override behavior before purchase, and both purchase-approval lanes unchanged. Existing wrong-account tests must keep their actual identity failure, while tests of the discarded round-robin decision need new expectations.
- R1 Do not backfill a successful deployment or live state merely because a receipt supplied the account. transitionToLive remains the writer of actual deployment results.
- R2 No new external operation is required by the preferred fix: receipt/pool resolution is local. Existing deploy still lists Worker scripts and performs publication/reconciliation. Any proposed new Cloudflare/D1 operation needs a granted real proof call before handoff; none was called or granted here.

## Evidence and tier
Paths below are relative to the repository root. Every entry read 2026-11-05.
- E1 Operator: issues/chart/deploy-account-binding/INTAKE.md, Scope and Source: operator door pane t3k; systems reasoning, remove redundancy, existing-network repair expectation.
- E2 Practitioner report, unverified operational history: INTAKE.md, Observation/Reproduction; three failing runs and ten domains eventually live. No raw consumer ledger or deploy logs inspected.
- E3 Better-than-training, inspected code: .claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts, pickHostingAccount/byLabel; sticky labels precede overrides, ID drift is checked only inside the sticky branch, counts use labels.
- E4 Better-than-training, inspected code: .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts, prepareRun/reconcilePendingSite; picker precedes purchase read, receipt is compared with environment-resolved ID, reconciliation shares preparation.
- E5 Better-than-training, inspected code: .claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts, assignedHostingAccounts/purchaseApprovalFor/checkPurchaseApproval/runRendererPurchase; deterministic simulated assignment, recorded approval IDs, ready-domain skip.
- E6 Better-than-training, inspected code: .claude/skills/dev-cf-domain-purchase/libraries/legacy-purchase-approval.ts, buildLegacyApprovalMatrix/runLegacyRegistration; scripts/register-legacy-domain.ts, run; same allocator binds recorded approval and billable account.
- E7 Better-than-training, inspected code: .claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts, buildAdoptionPurchaseLog/writeTerminalPurchaseState/validateTerminalPurchaseLog; log ID persisted, label optional, terminal log/index writes do not write ledger hosting fields.
- E8 Better-than-training, inspected code: .claude/skills/arch-plan-satellite-network/scripts/init.ts, runInit/siblingHeldAccounts; fresh team-ledger allocation pins config, initial site rows omit hosting fields, existing ledger returns, sibling exclusion calls picker.
- E9 Better-than-training, inspected code: .claude/skills/dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts, transitionToLive; hosting ID/label written only on successful live transition within this path.
- E10 Better-than-training, inspected code: .claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts, readDomainPurchaseLog; scripts/libraries/env-resolver.ts, resolveAccount; propagation gate and independent environment identity source.
- E11 Better-than-training, inspected tests, not executed: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts, domain readiness variants; .claude/skills/arch-plan-satellite-network/test/init.test.ts, producer to reader c5; picker tests, round-robin/sticky cases.
- E12 Better-than-training, executed local proof: bun inline import of assignedHostingAccounts/pickHostingAccount; output purchase_site_2=account-b, deploy_before_site_1_live=account-a, deploy_after_site_1_label=account-b. No files created.
- E13 Model-knowledge/design inference: D1-D4 and A1-A3 follow from E3-E10; they are recommendations, not completed implementation or live Cloudflare proof.

## Fog
- F6 The production network's pre-deploy files are unavailable under this brief's no-client-.spec boundary. Current code explains the mechanism, but its exact release/config combination is supported only by the intake.
- F7 Purchase orchestration partly lives in agent subroutine instructions rather than one terminal runner. Inspected writer proves receipt persistence, not every historical caller's record completeness.
