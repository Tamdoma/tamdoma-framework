No disagreements with the merge's facts or its reading of my round.

Conceded: GitHub OAuth apps take at most 10 callback URLs (docs.github.com, creating-an-oauth-app: "You can enter up to 10 callback URLs", read 2026-09-29), so one agency app stops at five sites. 2a, one app per site, stands.

One addition, not a dispute: the external operations list should also name `EMDASH_SITE_URL`, since the OAuth callback origin and the passkey rpId follow it at go-live (api/site-url.ts:23-31). It is already owned by the deploy-runtime round, so a cross-reference is enough.
