# Design: purchase-account-deploy

## Binding decisions, verbatim

From issues/chart/deploy-account-binding/forks/purchase-binding.md, Taken:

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

Signposts carried (issues/chart/deploy-account-binding/forks/signposts.md, Taken): 1a delete the second derivation, never add a parallel check; 3a records decide, never drop a real failure signal; 4a framework code and framework fixtures only, no client `.spec`, no live Cloudflare call; 7a an existing network repairs on rerun.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the bug is shown failing on the base first (B reproduced it with the real `assignedHostingAccounts` and `pickHostingAccount`); proofs run the real `prepareRun` with the existing fake wrangler bin; no external operation.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`prepareRun` and `reconcilePendingSite`);
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (`readDomainPurchaseLog` boundary validation);
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (the `assignedHostingAccounts` comment only);
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`, `kit/quickref.md`, `subroutines/prep/pick-hosting-account.md`, `subroutines/prep/pick-pitch-hosting-account.md`, `subroutines/validation/preflight.md`;
- `.claude/skills/dev-cf-pages-deploy/test/` (deploy test suites and fixtures).

Consumers of the changed state: `reconcilePendingSite`, network and per-site deploy (all through `prepareRun`); `transitionToLive` (reads the matched entry); preflight `readDomainPurchaseLog` (now read earlier); `run-network.ts` per-site halt isolation.

Exclusions: `pickHostingAccount` behavior, purchase lanes, init and `siblingHeldAccounts`, ledger schema, client networks.
