# Greenfield IDs, merged view (A, B, C), 2026-10-17 at 07eda7897

Sources: [A](greenfield-A.md), [B](greenfield-B.md), [C](greenfield-C.md), A's spot-checks. Tags name the slots whose notes hold the line. Skill paths start at `.claude/skills/`.

## Findings
- F1. With `gtm` the build reads only `gtm.container_public_id` and halts without it (`dev-build-astro/subroutines/analytics/apply-config.md:128-142`) (A,B,C).
- F2. Creating a GTM container needs only a parent account and a name (Google Tag Manager API `accounts.containers.create`, read 2026-10-17) (B,C).
- F3. The build gate checks that the GTM loader really ran: `window.google_tag_manager[id]` exists and a `gtm.js?id=` request completed (`dev-build-astro/scripts/verify-script-execution.js:39-46`, `verification-gates.json:141-148`). Google separates saving a version from publishing it (support.google.com/tagmanager/answer/14842769, read 2026-10-17). So an empty container likely has to be published, not only created; unproven without a live check (B).
- F4. Preflight calls any supplied ID "existing" and then requires both the GTM ID and `ga4.property_id` (`arch-create-analytics-config/subroutines/api/check-credentials.md:125-137`); resolve-target either resolves both or creates both (`api/resolve-target.md:135-173`). A client with a GTM container but no GA4 property cannot run (B; A verified).
- F5. IDs created at apply land only in `outputs.json` (`kit/templates/outputs.json.j2:7-20`, `subroutines/output/write-deliverables.md:141-161`); nothing saves them to the business file and no info-gathering re-entry exists (B; A grep of `workflow/state-machine.json` and `orchestrator.md` found none). A rerun would see no GA4 property and create another (B R3).
- F6. Analytics apply runs after staging bring-up and before go-live, and passes the workers.dev URL as `website_url` (`workspaces/website/blueprints/local-business-website.md:229-255,1223`), so "after launch" in the fork Findings is corrected to "before go-live" (B).
- F7. GTM is the default and `ga4-direct` is an explicit override (`subroutines/decisions/container-type.md:33-40`) (A,B,C). `ga4-direct` has readers in the build, both verifiers, the serializer, contracts, blueprints, hook tests and fixtures (B inventory; C).
- F8. Blueprint preconditions that go stale under election home 1a/2a: `ecommerce-website.md:1443`, `national-brand-website.md:1513`, `local-business-website.md:1551` (B,C). The write gate's real path is `.claude/hooks/validation/business-write-gate.ts` (B).

## Options
- O1. The operator creates an empty GTM container in the client's Google account at info-gathering (publishing it per F3) and gives its ID; GA4 property and stream stay created by apply (A,B,C). Deterministic record checks, no model cost; estimate 5-10 operator minutes (B) or about 2 (C). Needs F4 split resolution and an F5 save path for GA4 IDs created later.
- O5. The operator creates both the GTM container and the GA4 property and web stream at info-gathering and gives all IDs (B alternative). Apply then only configures existing resources on both branches. Estimate 10-20 operator minutes (B).
- O2. The framework creates the container through the API before the build (A,B,C reject: a Google change before the election, needs OAuth early, ownership and duplicate risks).
- O3. Ship without analytics, rebuild after apply (A,B,C reject: two build cycles, an untracked first release).
- O4. A placeholder ID swapped later (C rejects: two sources of truth for one value).

## Agreements
- No framework Google change before the per-run election; IDs reach the build through info-gathering's writer; preflight writes no business file (A,B,C).
- A decline makes no Google call and never invents a GA4 ID; the import still needs a real measurement ID (B R5; C).
- The build of a GTM site needs no GA4 ID (A,B,C).

## Differences
- D1. `ga4-direct`: C stops offering it for new work in this chart (an explicit override halts as unsupported), with branch deletion as a later cleanup leaf. B keeps the override: retiring it needs a migration of existing direct sites, and the operator's "maybe" is not authorization. A agrees with B on scope and leaves it to the operator.
- D2. Publish: B requires the operator to publish the empty container because the build gate needs the loader to run (F3). C calls the container created and empty, not published. A agrees with B, pending a live proof.
- D3. Who creates GA4: C keeps GA4 creation in apply, where the website URL is real, and records nothing new (the measurement ID lives in the container's GA4 tag). B keeps it in apply but requires split resolution (F4) and saving created IDs through an info-gathering re-entry, or else O5. A, after F4 and F5: O5. It removes the greenfield creation code, the parent-account inputs, the split resolution, the save-back path, the duplicate-on-rerun risk and the staging-URL question, and gives apply and decline the same starting state; the cost is roughly 10 more operator minutes per new client.

## After rebuttals (2026-10-17)
- D2 resolved (A,B,C): the operator creates and publishes the empty container; C conceded, deciding case a created-but-unpublished container that passes intake and fails weeks later in build verification. The empty-container gate pass is owed as a live proof.
- D3 resolved (A,B,C): O5. C changed after F4 (a client with a GTM ID and no GA4 is stranded in `existing` mode); B conceded given no info-gathering re-entry. Accepted costs (B,C): automatic resource creation is retired as an explicit consequence; the intended website URL and Google account access move to intake, so a client whose Google access is slow blocks intake instead of apply; GA4 property settings are only partly editable later. The existing fully-configured guard stays (`api/resolve-target.md:127-130`) (B).
- D1 open: C narrows to new selections only (a `container.type` already on disk keeps working; a fresh `ga4-direct` override halts), and says this round is the authorization. B holds the override unchanged, deciding case an existing direct site's next build. A: with O5 the direct mode has no greenfield problem left, so keeping it changes nothing and blocking it adds a refusal without removing code; left to the operator.
- Corrections (B): F5's duplicate creation was a risk for a repaired create-missing flow; today a GTM-only rerun halts under F4. O2 need not change Google before an election; B rejected it for the extra early run and OAuth. F2's "only" means no website URL, not no OAuth or permissions. F7: the serializer reads measurement IDs for GTM tags and is not a `ga4-direct` reader.
