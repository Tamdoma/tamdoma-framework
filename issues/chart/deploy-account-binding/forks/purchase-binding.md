# Purchase binding

## Question

1. Which record chooses a bought site's deploy account? 1a (rec) deploy prep reads the purchase log's `cf_assigned_hosting_account_id`, matches the pool entry with that `account_id`, and the deploy-side round-robin pick is deleted; 1b purchase lanes also write ledger labels; 1c deploy simulates the purchase order.
2. Which failures stay, and under which code? 2a (rec) identity checks only, under the existing `POOL_ACCOUNT_DRIFT`; `DOMAIN_NOT_READY` keeps its domain meaning; 2b also keep the sticky and override label checks at deploy.
3. Scope of `pickHostingAccount` and init. 3a (rec) the picker stays for pre-purchase callers; init's `siblingHeldAccounts` is out of scope; 3b fix `siblingHeldAccounts` here.

### Carries

- Signposts (forks/signposts.md, Taken): 1a, 3a, 4a, 7a.
- Intake #555 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (A,B,C,D) Stock: each site's hosting account, held in three copies filled at three times (init override labels for fresh networks only; purchase approval and the purchase log id at purchase; ledger label and id only at `transitionToLive`). `prepareRun` re-derives it with `pickHostingAccount`, whose round-robin counts only labels of sites already live, then compares the result with the purchase log. One stalled site withholds its count, so every later site re-picks its account and halts. Each halt leaves its own label unwritten, which reinforces the cascade. (B E12) reproduced locally 2026-11-05.
- (B,C,D) `cf_assigned_hosting_account_id` is schema-required; the label is optional and mutable. `resolveAccount` resolves the id from the entry's env var, independently of the pool literal.
- (B,C,D) `reconcilePendingSite`, network deploy and per-site deploy all enter through `prepareRun`.
- (B) The config schema does not require unique pool `account_id`s; aliases for one account are not drift, and the resolved-id check catches a wrong account either way.

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. `prepareRun` reads `08-domain/purchase_log.json` before any account work, takes `cf_assigned_hosting_account_id` as the site's account, selects the first `cf_hosting_pool` entry whose `account_id` equals it, and runs `resolveAccount` on that entry. The `pickHostingAccount` call in `prepareRun`, and its comparison with the purchase log, are deleted. Reason: signpost 1a (delete the second derivation) and 7a (a bought network repairs on rerun with no new command or ledger write). Rejected 1b (helps only future purchases, adds writers, and needs a repair route) and 1c (two derivations that must agree forever).
- 2a. The surviving checks are identity checks, and each halts `POOL_ACCOUNT_DRIFT` with the ids in its context: the purchase id is absent from the pool; the env-resolved id differs from the purchase id; or the ledger site records a `cf_account_id` that differs from the purchase id. `DOMAIN_NOT_READY` stays only for a missing or invalid purchase log and incomplete propagation. A site missing from the ledger still halts `INVALID_HANDOFF`. Deploy reads no rotation strategy and no labels. No other account is ever chosen as a fallback, and duplicate pool ids add no new halt (B F4). Reason: 3a (keep the real signal, identity over mutable labels); reusing an existing code adds none. Rejected 2b (B,C; D conceded): it makes the label a second stock and halts a correct deploy after a harmless relabel.
- 3a. `pickHostingAccount` stays for purchase approval, legacy approval and registration, and init. The `assignedHostingAccounts` comment that says deploy assigns labels as it walks is corrected. `transitionToLive` still writes the ledger label and id from the matched entry. Rejected 3b: `siblingHeldAccounts` undercounting is a separate pre-purchase defect with its own proof (B,C,D); it is recorded off route.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md), A's, 2026-11-05, restating 1a, 2a and 3a with no new mechanism:
- Order in `prepareRun`: the ledger-membership check comes first (`INVALID_HANDOFF`), then the purchase log read, then the pool match, then `resolveAccount`, whose `MISSING_ENV` for unset credentials is unchanged (D 1).
- `readDomainPurchaseLog` (preflight) validates the fields it hands on at the read boundary. A missing, unparseable or structurally invalid log, or one with no non-empty `cf_assigned_hosting_account_id`, halts `DOMAIN_NOT_READY` before the pool lookup. Identity conflicts after that boundary halt `POOL_ACCOUNT_DRIFT` (B F5, C P1-1).
- `reconcilePendingSite` enters through `prepareRun`. Its own drift check is deleted where `prepareRun`'s ledger-id check already covers it (D 1).
- Docs that describe a deploy-time pick are corrected so they say deploy binds the purchase log account and halts `POOL_ACCOUNT_DRIFT`, and the picker is pre-purchase allocation: `SKILL.md` (Purpose, Subroutines row, Phase 1, Error Summary), `subroutines/prep/pick-hosting-account.md`, `subroutines/prep/pick-pitch-hosting-account.md` (closing line), `kit/quickref.md` (rotation as a deploy requirement) and `subroutines/validation/preflight.md` (Check 2). The `prep/pick-hosting-account` token stays in the Subroutines table (B F1-F3, C P1-2, P1-3, D 2).
- Deploy-level tests: the purchase receipt for `acc-2` deploys on `acc-2`; the deploy-level sticky-label case is deleted, because the picker's own tests already pin `STICKY_REQUIRES_LABEL`; the sticky-resume drift case keeps its halt through the ledger-id check (B F4, C P2-2, D).
