# Chart: cf-workers-setup-friction

## Destination
First Cloudflare Workers deploy setup asks only for what deploy needs, every readiness item is one the operator can act on, deploy path resolution matches the documented repo-path convention, and the registry edit path is usable by its intended owner. One GitHub issue (#4), one completion owner, three independently checkable leaves.

## Forks taken
- [readiness-semantics](forks/readiness-semantics.md): judge necessity by the chosen operation; optional creds are not mandatory commitments; App probe is informational.
- [deploy-path](forks/deploy-path.md): reproduce the EACCES/path failure at HEAD first; close as stale if it does not reproduce, otherwise normalize repo-path fields once at the deploy boundary.
- [registry-authority](forks/registry-authority.md): allow orchestrator edits to `deploy-accounts.yaml` only, via the spec-path allowlist, with env-name-only validation.

## Forks open
None.

## Fog
None.

## Off route
- Changing the handoff contract to accept native absolute local paths: foreclosed by deploy-path (normalize at boundary, keep `invoke-contract.md:124` forms).
- Broad quickref rewrite: the seed's "quickref lists both fields" is stale at HEAD (31 lines, no registry example). Only the readiness wording that the leaf changes is in scope.

## Territory map
See INTAKE.md agent findings and /tmp/915ee1dd-chart/map-merged.md (Charts 3-5).

Handed off 2026-09-16
