# Rebuttal B: client-review-integrations

Verified A's portal claims against `~/Work/infra/tamdoma/portal/workers/api/src/`:

- **F2 facts confirmed.** Exchange is `POST /v1/auth/token`, request `{apiKey, requestedScopes[], ttlSec?}`, response `token`/`kind`/`clientId`/`partnerId`/`grantedScopes`/`expiresAt` (openapi.json TokenExchangeRequest/Response) — the Lens-style divergence, absorbed by `exchange_path`/`token_field`. `POST /v1/resources` accepts only `LinkResourceInput` (`kind: "link"` const) — F4 ship-link-only is correct.
- **F3 — agree it is material; recommend the two-credential option.** `scopes.ts` ceilings are disjoint exactly as A states: CLIENT carries `reports.write`/`updates.write`/`resources.write`/`info-requests.read`/`vault.read` and excludes `info-requests.write`/`catalog.read`; PARTNER carries `info-requests.write`/`catalog.read`/`vault.read` and excludes the three write scopes. Dropping `create-info-request` and `list-modules` silently shrinks the seeded scope, so the fix is two profile credentials (client key + partner key) with per-command key-kind selection — the exchange response already returns `kind`, so a command can assert it got the right key kind and fail with a typed error rather than a portal 403.
- **F6 — partially disagree.** `clientId` in the exchange response solves the path parameter only for the client key; under the two-credential model a partner-key session returns `clientId: null`, so `pull-client-credentials` must stay a client-key command (which fits: `vault.read` is in both ceilings, but the vault path is per-client). No flag needed either way — agreed on that.
- **F9 — prefer three leaves over my earlier two.** The credential split makes push (client-key) and pull/catalog (partner-key) independent behind the skeleton; A's three-leaf split maps cleanly onto the key-kind boundary.

No other disagreement.
