# Brief: cache-proof

## What
- A live proof script under `.claude/skills/dev-build-emdash/test/live/` launches one throwaway EmDash site (`probe-<YYYYMMDD>-cache-proof-<n>`) with the kit's current `maxAge: 300, swr: 86400` and seeded content with a linked menu, settings, an offer with a variant, a scheduled entry and a redirect. (A,B) It uses fresh-bringup's launch wiring and sensor order, with no pre-created connection or trigger. (A; B F3)
- Fixture bootstrap: upload an inert Worker under the granted Worker name (no setup or admin mutation route, no trigger), read its tag, then run launch with empty Builds IDs (`launch-core.ts:522,578-579` needs an existing Worker tag before Access). This is fixture setup, not a second deployment path. (A; B F5)
- The run keeps one project inventory: Worker name and tag, derived D1 `<worker>-emdash`, KV `<worker>-emdash-session` and R2 `<worker>-emdash-media` names and IDs, repo, connection UUID, trigger UUID, and gate app and token IDs. Cleanup and absence reads use that inventory, not a name prefix. (A; B F1) Cleanup deletes the trigger, reads the trigger list empty, then polls a complete builds read (bounded) until every build is terminal by outcome before deleting the Worker and Access. A build still pending at the bound stops cleanup as a recorded blocker. (A; B F2)
- The fixture adds one control route that Workers Caching caches and that reads neither menus nor settings. It is outside every lifetime verdict. (A; B F6)
- P1 purge per edit type: save, create, publish, delete, slug change with a linked menu, menu, settings, offer entry save (it reaches the offer route and its variant routes; variant copy is code in `src/offers/<slug>/variants.ts`), scheduled publish, redirect create, change and delete. (A,B) For each edit, the affected pages are the pages whose dependency set includes the edited entry, menu, settings or redirect. The unaffected check is the control route for menu and settings edits, and a CMS page with no dependency on the edited entry for entry edits. Warm the affected pages and the unaffected check, record the unaffected check's HIT and `age`, make the edit, then read `cf-cache-status` and the body before the unaffected check's natural expiry. Invalidation of a page through a shared dependency is expected, not a purge failure. (A; B F6)
- Each edit uses a recorded call (readiness proofs: `verification.md:59-65`, `seo-surfaces.md:36-40`, `landing-hub.md:51-60`). Redirect change `PUT /redirects/<id> {destination}`, offer entry save `PUT /content/<offer>/<id> {data, _rev}` and slug change `PUT /content/pages/<id> {slug, _rev}` are recorded in `forks/cache-lifetime.md` Proof records PG1-PG3 (2026-10-19). (A) Purge timing, scheduled publication, SWR and route outcomes are the leaf's measurements, not proof of the write interface. (A; B F7)
- P2: after a purge and after expiry, record whether SWR serves STALE or UPDATING and then refills. (A,B)
- P4: the `cf-cache-status` mix (HIT, STALE, UPDATING, MISS) over a cold, warm and expired cycle per route family. (A,B)
- The report maps each route to pass or fail over its whole dependency set and states the lifetime each route may take. The leaf changes no lifetime: a raise is a follow-up under the Taken rule. Known gaps G1 (redirects) and G5 (menus) are expected fails and are recorded, not fixed. (A)
- Cleanup deletes every created resource on success and failure and reads each back absent. (operator G1 widened)

## Why
EmDash pages are cached for 5 minutes, so low-traffic sites render most visits from D1 (#263). Raising the lifetime is safe only where purge is proven, and SWR may already hide expiry. Only a deployed run shows which.

## Done-criteria
1. Each P1 edit type has a recorded result: affected pages showing the edit within the measured time, or a named stale page with its duration. The unaffected check (control route or independent CMS page) stays HIT with a rising `age` within its lifetime. (A; B F6, F7)
2. P2 records STALE or UPDATING then refill, or its absence, after expiry and after purge.
3. P4 records the status mix per route family over a cold, warm and expired cycle.
4. The report gives each route a lifetime verdict over its whole dependency set, citing the P1 rows. Redirect and menu gaps are named with the upstream offer.
5. Cleanup: every inventory entry deleted on success and failure after builds are terminal, and read back absent, including the connection's second DELETE 404 code 12022, recorded. (A; B F1, F2)

Operator waiver W1 (2026-10-19, "Waive the c1 and let's merge it"): criterion 1 is accepted on the OA3 artifact as is. Its one red read, the redirect_change unaffected rising-age check (age 0 to 0 on a fresh copy), is waived. The repaired capture at 153a5267f ships unproven live, and the report names that limit. No further live pass.
