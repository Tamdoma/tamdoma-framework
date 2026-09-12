# Which portal key kinds does the bridge hold?

## Question
The portal's client key cannot create info requests or list the catalog; the partner key cannot push reports, updates or resources. Two credentials with per-command key kind, or a client-key-only bridge that drops `create-info-request` and `list-modules`?

### Carries
- Report constraint: no portal-side changes; commands never take a client-id flag.
- Runner exchanges one profile credential per command (`integrations/_internal/auth.ts:20-56`).

## Findings
See ../slots/map-merged.md F3, F6 and ../slots/map-rebuttal-B.md.
- (A) `~/Work/infra/tamdoma/portal/workers/api/src/scopes.ts:40-80`: CLIENT ceiling has reports/updates/resources write, info-requests.read, vault.read; PARTNER ceiling has info-requests.write, catalog.read, vault.read and no write scopes for reports/updates/resources.
- (B, verified) Same. Recommends two credentials; the exchange response returns `kind`, so a command asserts its key kind and fails typed instead of a portal 403.
- (B) `pull-client-credentials` stays a client-key command because the vault path needs the `clientId` the client-key session returns; a partner session returns `clientId: null`.

## Resolution
Operator 2026-09-12: "2a". Two credentials: a client key for push commands and vault reads, a partner key for `create-info-request` and `list-modules`. Each command declares its key kind; the exchange response `kind` is asserted and a wrong kind fails with a typed error. No client-id flag; `clientId` comes from the client-key session. Reason: delivers the seeded command list without portal changes. Foreclosed: client-key-only with dropped commands; widening the portal ceiling.
