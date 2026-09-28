# Design: repair-shutdown-deploy

## Binding decisions, verbatim

### Retirement steps (framework chart legacy-route-retirement, operator 2026-09-28)
- QA-A1 ("A1"): the old networks are frozen as deployed. No migration to v2, no move tool, no move checks. They stay live, get no new content or fixes, and can still be shut down. Reason: they do not need changes, and a move costs days plus a new look.
- QC-C1 ("c1"): keep only the legacy piece that decommission stage 1 needs to redeploy a frozen 0.3.0 site without its client link. Everything else of the legacy route is deleted and no instruction mentions it. Reason: a leaving client is handled by the normal shutdown tool. Foreclosed: total wipe with manual Cloudflare shutdown (C2).
- QD-O1 ("o1"): repair decommission stage 1 first, for 0.3.0 and 0.4.0 networks, proven offline with fixture adapters for external effects. The legacy deletion waits for that repair and keeps only what the repair proves it needs. Reason: new networks need a working shutdown anyway, and it makes QC-C1 true. Foreclosed: delete first and repair later (O2), and dropping shutdown for frozen networks (O3).

### Excluded decisions
- Q1 (delete the legacy route and every mention) belongs to `remove-legacy-route`. This leaf deletes nothing legacy.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: production Cloudflare authentication is unchanged. The proof uses the existing dry-run path, which already skips the whoami and quota calls. Fixture adapters replace only external effects (upload, registrar, archive, Worker deletion, browser checks), never an authentication or quota result.
- Secrets: none needed. The leaf proves the contract offline. It is not proof of production authentication or activation.
- No vanity tests: criterion 5 drives the real teardown and deploy code paths and replaces only the external boundary.
- Negative and edge cases: baseline mismatch, unknown mode, early stage 2, abort restore, 0.3.0 and 0.4.0 ledgers.
- End to end: criterion 5's fixture run is the artifact.

## Leaf architecture

Owned surfaces:
- `.claude/skills/admin-satellite-network-decommission/` scripts, contracts, subroutines (including `connectors/deploy-link-removed.md`), fixtures and tests.
- `.claude/skills/dev-cf-pages-deploy/` handoff parsing, the new shutdown operation, preflight branches it needs, the external-call boundary seam for fixture adapters, and tests.
- `package.json` test entries for the new proof.

Interface: one link-removal/link-restore handoff contract, documented in `dev-cf-pages-deploy`, consumed by `teardown-core.ts`. The shutdown side owns link-plan version handling, target and route resolution, and verification, and hands deploy and live verification one normalized list of routes and links. v2 link-plan producers stay unchanged. The existing `peer-skill-mocks/deployer-mock.ts` stops standing in for the whole deploy entry.

Dependencies: the 0.3.0 legacy pieces the shutdown operation needs stay working. `remove-legacy-route` deletes everything else and re-runs this leaf's 0.3.0 fixture.

Exclusions:
- No legacy deletion.
- No change to normal satellite deploy, v2 update or cadence behaviour.
- No change to the frozen networks' consumer repos or live sites.
