# Merged map: deploy-account-binding (#555)

Sources: A's own reading, slots/map-B.md, slots/map-C.md, slots/map-D.md. Read 2026-11-05.

## Stock, flows, loop (A,B,C,D)

- Stock: each site's hosting account. Copies: config `per_site_overrides` label (fresh `runInit` only; an existing ledger returns early), purchase approval records and `08-domain/purchase_log.json` `cf_assigned_hosting_account_id` (schema-required; label optional), ledger `cf_hosting_label`/`cf_account_id` (written only by `transitionToLive`).
- Broken loop: `prepareRun` re-runs `pickHostingAccount` on the live ledger, where round-robin counts only labels of sites already live, then compares to the purchase log and halts `DOMAIN_NOT_READY`. One stalled site withholds its count, so every later site re-picks its account. Each halt leaves its own label unwritten, which reinforces the cascade. (B E12) reproduced locally: purchase site-2 on account-b, deploy picks account-a before site-1 is live and account-b after.
- (B,C,D) `reconcilePendingSite` and per-site deploy enter through the same `prepareRun`.

## Q1. Which record chooses a bought site's deploy account? (agree)

- O1 (A,B,C,D pick) `prepareRun` reads the purchase log first, matches the pool entry whose `account_id` equals `cf_assigned_hosting_account_id`, runs `resolveAccount` on it, and keeps the check that the env-resolved id equals the purchase id. The deploy-side pick and compare are deleted. It repairs bought networks on rerun (7a).
- O2 (rejected by B,C,D) purchase lanes also write ledger labels: helps only future purchases, several writers.
- O3 (rejected by B,C,D) deploy simulates the purchase order: two derivations that must agree forever.
- (B,C,D) select by id, never by the optional, mutable label.

## Q2. Which failures survive? (mostly agree)

- (B,C,D) the env-resolved id must equal the purchase id, and a ledger `cf_account_id` that differs from the purchase id halts. Never fall back to another account.
- (C Q4, D) two pool entries sharing one `account_id` are ambiguous; halt rather than pick the first match.
- Halt code for a purchase id absent from the pool, or a resolved-id mismatch: (C) `POOL_ACCOUNT_DRIFT` (existing code, both ids in context), because the intake complains that `DOMAIN_NOT_READY` points at the domain; (D) `DOMAIN_NOT_READY`. `DOMAIN_NOT_READY` stays for a missing log or incomplete propagation (C).
- Sticky and override labels at deploy: (D) keep `STICKY_REQUIRES_LABEL` and `INVALID_HOSTING_LABEL`, and require a pinned label's `account_id` to equal the purchase id; (C) once bought, the account is a recorded fact whatever the strategy, and purchase approval already catches a missing label; (B) a renamed label with an unchanged id is not evidence of another account.

## Q3. What happens to `pickHostingAccount`? (agree)

- (B,C,D) it stays for purchase approval, legacy approval and registration, and init. Only the deploy call goes. (C F6) the `assignedHostingAccounts` comment saying deploy assigns labels as it walks becomes false and must change. (C) the picker is today also the first site-in-ledger check (`INVALID_HANDOFF`) in `prepareRun`.
- (D F3a) `siblingHeldAccounts` in init calls the picker in a loop without updating its ledger, so it undercounts held accounts for an unpinned round-robin sibling network. Fix it here, or leave it.

## Q4. Proof (agree)

- (B,C,D) no external operation; local tests with the fake wrangler bin. The `wrongAccount` readiness case flips from a halt to a success, and new halt cases cover: purchase id not in the pool, resolved id differs, ledger id differs, duplicate pool id.

## Where slots differ

- Q2 halt code (C vs D); Q2 sticky and override label checks at deploy (D vs B,C); Q3 `siblingHeldAccounts` in scope (D only).
