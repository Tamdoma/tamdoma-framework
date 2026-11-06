# Final-Shape Check and Leaf Review — Seat D

## Part 1: Final-shape check (`forks/purchase-binding.md`, section `Taken`)
1. **Ordering of `INVALID_HANDOFF` vs `readDomainPurchaseLog` in `deploy-core.ts` (`prepareRun`)**:
   - Defect: `Taken` `1a` says `prepareRun` reads `08-domain/purchase_log.json` before any account work. Today `pickHostingAccount` runs first and checks `ledger.sites` membership (`INVALID_HANDOFF`) before `readDomainPurchaseLog` (`DOMAIN_NOT_READY`). Reading `purchase_log.json` before checking `ledger.sites` flips a missing-site + missing-log handoff from `INVALID_HANDOFF` to `DOMAIN_NOT_READY`, and `Taken` `2a` omits `MISSING_ENV` from `resolveAccount`.
   - Replacement wording in `Taken` `1a` & `2a`:
     - In `1a`: "`prepareRun` first verifies `handoff.site_id` is in `ledger.sites` (`INVALID_HANDOFF`), then reads `08-domain/purchase_log.json` before any account work, takes `cf_assigned_hosting_account_id` as the site's account, selects the first `cf_hosting_pool` entry whose `account_id` equals it, and runs `resolveAccount` on that entry (`MISSING_ENV` if credentials are unset)."
     - In `2a`: append "Redundant `site.cf_account_id !== prepared.account.resolved_account_id` drift checking in `deploy-core.ts` `reconcilePendingSite` is subsumed by `prepareRun`."
2. **Concrete doc surfaces describing deploy-time picking (`dev-cf-pages-deploy`)**:
   - Defect: `Taken` `3a` names only `purchase-approval.ts` `assignedHostingAccounts`, but three `dev-cf-pages-deploy` docs still state that deploy Phase 1 runs `pick-hosting-account` rotation and halts `DOMAIN_NOT_READY` on account mismatch: `.claude/skills/dev-cf-pages-deploy/SKILL.md` (sections `Subroutines`, `Phase 1: Per-Site Deploy Loop`, `Error Summary`), `subroutines/prep/pick-hosting-account.md` (sections `Trigger`, `Steps`), and `subroutines/validation/preflight.md` (section `Check 2: Domain Ready`).
   - Replacement wording in `Taken` `3a`: append "Update `dev-cf-pages-deploy/SKILL.md` (`Subroutines`, `Phase 1: Per-Site Deploy Loop`, `Error Summary`), `subroutines/prep/pick-hosting-account.md` (`Trigger`, `Steps`), and `subroutines/validation/preflight.md` (`Check 2: Domain Ready`) so deploy docs describe purchase-log account binding and `POOL_ACCOUNT_DRIFT`."

## Part 2: Leaf review (`scratchpad/dab/purchase-account-deploy/`)
1. **Unprovable cross-skill clause in `brief.md` (section `Done-criteria`, item 5)**:
   - Defect: Item 5 requires proving `Purchase approval, legacy approval and registration, and init assign accounts as before`, which are in `design.md` `Exclusions` and outside owned test surfaces.
   - Replacement text (`brief.md`, `Done-criteria` item 5): `5. pickHostingAccount remains unchanged for its pre-purchase callers, and a site that reaches live records the matched pool entry's cf_hosting_label and cf_account_id in the ledger.`
2. **Test-case prescription & narrow function scope in `design.md` (section `Leaf architecture`, `Owned surfaces`)**:
   - Defect: Bullet 1 scopes `deploy-core.ts` to `prepareRun` only (excluding `reconcilePendingSite`'s duplicate drift check and top-level `pickHostingAccount` import); bullet 4 names specific test assertions (`wrongAccount`, `sticky-label`, which already exists in `pick-hosting-account.test.ts`).
   - Replacement text (`design.md`, `Owned surfaces`):
     - `- .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts (prepareRun and reconcilePendingSite);`
     - `- .claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts (assignedHostingAccounts comment);`
     - `- .claude/skills/dev-cf-pages-deploy/SKILL.md, subroutines/prep/pick-hosting-account.md, and subroutines/validation/preflight.md;`
     - `- .claude/skills/dev-cf-pages-deploy/test/ (deploy test suites and fixtures).`
