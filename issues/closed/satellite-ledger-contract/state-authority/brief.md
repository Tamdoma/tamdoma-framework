# Brief: state-authority

## What
Declare the site-state transition table once, have producers write per-site state, and make the deploy preflight accept the state the domain phase leaves.

## Why
Every site on the last network passed audit and deploy refused all of them with `LEDGER_STATE_NOT_BUILT`. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts:16` holds a private three-edge allow-set, `subroutines/validation/preflight/index.ts:119` requires exactly `built`, `dev-cf-domain-purchase/subroutines/validation/post-purchase.md:7` writes `domain_ready`, `.claude/workspaces/seo/satellite-network/runbook.md:20-21` says `approved -> deploying`, and `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:82-107` never writes a per-site state at all.

## Done-criteria
1. `.claude/workspaces/seo/satellite-network/lib/site-state.ts` exports the full site-state transition table derived from the `site_state` enum in `schemas/ledger.schema.json`; `ledger.ts`, `admin-satellite-resume/scripts/force-reset.ts` and `satellite-ledger.ts` import it and hold no private copy. A schema test asserts every enum value appears in the table.
2. `satellite-ledger.ts` exports `writeSiteState(networkId, siteId, state)` validated against the table; `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` calls it after per-site-build (`built`), per-site-audit (`audited`) and the domain phase (`domain_ready`).
3. Deploy preflight accepts the state the domain phase leaves (`domain_ready`) and rejects others with a state-contract halt code that names expected and actual state; `LEDGER_STATE_NOT_BUILT` no longer exists. `runbook.md` cites the table.
4. Deploy fixtures are rebuilt from the producer side: a site advanced through build, audit and domain by the real writer deploys; a site left at `planned` halts with the state-contract code.
5. hooks:verify, the satellite workspace tests and `dev-cf-pages-deploy` tests pass.
