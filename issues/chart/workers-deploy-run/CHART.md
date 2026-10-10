# Chart: workers-deploy-run

## Destination
A website blueprint run goes from deployment-prep through bring-up to the client review deploy without a halt, crash or hand edit: prep and bring-up accept the same inputs and registry, bring-up knows the production source is on the remote before any Cloudflare change, and site-client-review can dispatch its review deploy.

Route: pending handoff review

## Forks taken
- [systemic structure](../shared-contracts/forks/systemic-structure.md): 4a applies here: prep checks registry entries before the checkpoint (#177) and the source is proven on the remote before any Cloudflare change (#178)

## Open forks
- [Remote source proof](forks/remote-source-proof.md): When static bring-up finds the source is not on the remote, does it stop with a repair step or push it, and does it reuse the verifyRemoteProductionCommit call EmDash bring-up runs?
- [Review deploy route](forks/review-deploy-route.md): What route form gives dev-cf-workers-deploy a review-deploy route?

## Fog
None.

## Off route
- `output_dir` meaning change: locked by closed leaf workers-subfolder-deploy D3/D9 (repo-clone relative). Doc alignment at kit/quickref.md:44 and kit/emit-deploy-config.md:86-89 stays in scope (C map rebuttal R1).
