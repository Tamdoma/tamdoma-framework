# Position

This leaf is small in code but real in consequence, and it should stay a *value* fix, not a *machinery* fix. `@astrojs/sitemap` is already wired and `site` already prefers `process.env.SITE` (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`). The entire defect is that the go-live production build never gets `SITE` set to the canonical custom domain, so the sitemap inherits the `workers.dev` host or the `[your-domain]` placeholder. The fix is to feed the canonical host — which the deploy go-live config already holds as `canonical_host` — into the build env at go-live, and to verify the result. Resist adding a sitemap abstraction; the host-equality check (build side here, submit side in leaf 01) is the actual guarantee.

# Recommended Direction

1. **Inject canonical `SITE` at go-live.** In `dev-cf-workers-deploy`'s go-live path, set `SITE = canonical_host` for the production build so `@astrojs/sitemap` emits canonical-host URLs. Because `process.env.SITE` is first in the resolution order, this is additive and leaves local/staging untouched.
2. **Rebuild if needed.** If go-live reuses the bring-up `dist/` (built against `workers.dev`), the sitemap is already non-canonical; the canonical sitemap requires a rebuild with `SITE` set. Confirm the go-live build/rebuild point (open item) before choosing inject-only vs inject-and-rebuild.
3. **Verify host equality.** Add a check (prefer an existing verification surface over a new gate) asserting the emitted/deployed `sitemap.xml` host == canonical domain; fail on `workers.dev`, on the `[your-domain]` placeholder, and on relative entries.
4. **Document the expectation** in the dev-build-astro kit and go-live notes — no secret values.

# Risks

- **Reusing a stale `dist/` (highest).** If go-live ships the bring-up build without rebuilding, the `SITE` injection has no effect on the already-emitted sitemap. This is the crux; resolve the rebuild question first.
- **Placeholder leak.** If `canonical_host` is somehow absent, `site` falls through to `[your-domain]`. The verification must fail closed on the placeholder, not just on `workers.dev`.
- **Disturbing local/staging.** Mitigated by keeping `process.env.SITE` first and only setting it at the go-live build; do not reorder the resolution chain.
- **Cross-leaf coupling.** Leaf 01's host-match guard and this leaf's canonical build must agree on what "canonical host" means (apex vs `www`). Use the same `canonical_host` value as the single source of truth.

# Simpler Alternative

Pure leaf-01 guard, no build change (the seed's original "out of scope" framing). Rejected at the grill because it makes every first go-live HALT at the indexing checkpoint with no automatic remedy. Fixing the root cause here is the lower-friction outcome.

# Checklist

- [ ] Confirm go-live build/rebuild point in `dev-cf-workers-deploy` (open item).
- [ ] Inject `SITE = canonical_host` at the go-live production build.
- [ ] Ensure deployed `sitemap.xml` is from the canonical build (rebuild if stale).
- [ ] Host-equality verification (canonical pass; workers.dev / placeholder / relative fail) with fixtures.
- [ ] Document the go-live `SITE` expectation.
- [ ] No change to local/staging resolution; no new sitemap dependency; no blueprint/indexer edits.

## Rebuttal Addendum

Pending the peer (Codex) independent position.

## Addendum Log

- 2026-06-25: Initial independent planning position written against the materialized `plan.md` (post-grill). Peer `codex.md` and both rebuttal addendums pending; leaf remains `P-draft`.
