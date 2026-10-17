# Greenfield IDs, slot A notes (written before reading B or C), 2026-10-17

- F1. With `gtm`, the build reads only `gtm.container_public_id` (`dev-build-astro/subroutines/analytics/apply-config.md:128-142`), code. GA4 sits inside the container, so a GA4 property and stream created after launch need no rebuild; the stream needs the live URL (`arch-create-analytics-config/subroutines/api/resolve-target.md:170-172`), code.
- F2. Greenfield creates the container after launch and keeps its ID only in `outputs.json`; nothing writes it back or rebuilds (Explore, spot-checked `resolve-target.md:155-173`, `check-credentials.md:118-128`), code. Greenfield cannot pass the build today.
- F3. GTM is already the default (`subroutines/decisions/container-type.md:33-40`), code.
- O1. The operator creates an empty GTM container in the Google UI and gives its ID at info-gathering (election home 2a's question). Apply then always configures an existing container, and creates GA4 after launch when the client has none. Deterministic, no model cost, about 2-3 operator minutes per new client (estimate). Removes greenfield container creation and the parent-account input for GTM.
- O2. The framework creates the empty container before the build through the API. Needs OAuth and a Google change before the per-run election, plus a new writer of the ID into the business file. Deterministic API call, seconds (estimate), more moving parts.
- O3. Build without analytics, rebuild and redeploy after apply. Weakens the `MISSING_ANALYTICS_ID` halt and adds a second deploy; the site ships untracked first.
- Recommendation: O1, fewest moving parts and no change before the election. `ga4-direct` removal is off route unless a slot shows its greenfield path breaks the same way and has a live consumer.
