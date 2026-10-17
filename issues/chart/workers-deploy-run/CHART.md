# Chart: workers-deploy-run

## Destination
A website blueprint run goes from deployment-prep through bring-up to the client review deploy without a halt, crash or hand edit: prep and bring-up accept the same inputs and registry, bring-up knows the production source is on the remote before any Cloudflare change, site-client-review can dispatch its review deploy, prep accepts a workers.dev-only project with no zone yet, and on static sites and review serving preview noindex and security headers survive from prep through go-live (EmDash parity belongs to emdash-convert-fit).

Route: lifecycle epic, 7 leaves, debate no; #270 filed separately (operator "1a | 2a3a" 2026-10-16)

## Forks taken
- [systemic structure](../shared-contracts/forks/systemic-structure.md): 4a applies here: prep checks registry entries before the checkpoint (#177) and the source is proven on the remote before any Cloudflare change (#178)
- [Review deploy route](forks/review-deploy-route.md): add the `review-deploy` route and state it in both site-client-review dispatches; each phase procedure accepts only its own `deploy_action` and the unused `default` route is deleted (operator "1a", then "2c" 2026-10-16)
- [Headers owner](forks/headers-owner.md): the build's CSP writer is the only author of `_headers` (CSP, baseline security headers, workers.dev noindex), checked whole after build and at prep; EmDash parity goes to emdash-convert-fit (operator "1a | 2a" 2026-10-16). Probe P-headers passed 2026-10-16.
- [Prep carryover](forks/prep-carryover.md): prep maps `""`/`UNSET_*` zone ids to `null`, go-live refuses a missing zone or empty custom domains before DNS work, deploy.yaml is documented as machine-written, no guard for a project's own Worker (operator "1a, 2a, 3a, 4a" 2026-10-16)
- [Remote source proof](forks/remote-source-proof.md): static bring-up pushes, then proves the remote tip equals local HEAD before any Cloudflare change (operator "1a" 2026-10-15); every push-then-build site pins the build to the commit it pushed and reads the build record back before recording live (operator reopened round "1a | 2a" 2026-10-16). Probes P1 and P1b passed 2026-10-16.

## Open forks
None.

## Fog
None.

## Off route
- `output_dir` meaning change: locked by closed leaf workers-subfolder-deploy D3/D9 (repo-clone relative). Doc alignment at kit/quickref.md:44-45, subroutines/prep/emit-deploy-config.md:86-89, subroutines/prep/resolve-deploy-target.md:80-84 and the blueprint seed placeholder (local-business-website.md:1056) stays in scope (B,C leftovers 2026-10-16) (C map rebuttal R1).

Handed off 2026-10-16
