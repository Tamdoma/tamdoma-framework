# Chart: workers-deploy-run

## Destination
A website blueprint run goes from deployment-prep through bring-up to the client review deploy without a halt, crash or hand edit: prep and bring-up accept the same inputs and registry, bring-up knows the production source is on the remote before any Cloudflare change, site-client-review can dispatch its review deploy, prep accepts a workers.dev-only project with no zone yet, and on static sites and review serving preview noindex and security headers survive from prep through go-live (EmDash parity belongs to emdash-convert-fit).

Route: pending handoff review

## Forks taken
- [systemic structure](../shared-contracts/forks/systemic-structure.md): 4a applies here: prep checks registry entries before the checkpoint (#177) and the source is proven on the remote before any Cloudflare change (#178)
- [Review deploy route](forks/review-deploy-route.md): add the `review-deploy` route and state it in both site-client-review dispatches; each phase procedure accepts only its own `deploy_action` and the unused `default` route is deleted (operator "1a", then "2c" 2026-10-16)
- [Headers owner](forks/headers-owner.md): the build's CSP writer is the only author of `_headers` (CSP, baseline security headers, workers.dev noindex), checked whole after build and at prep; EmDash parity goes to emdash-convert-fit (operator "1a | 2a" 2026-10-16). Probe P-headers passed 2026-10-16.
- [Prep carryover](forks/prep-carryover.md): prep maps `""`/`UNSET_*` zone ids to `null`, go-live refuses a missing zone or empty custom domains before DNS work, deploy.yaml is documented as machine-written, no guard for a project's own Worker (operator "1a, 2a, 3a, 4a" 2026-10-16)

## Open forks
- [Remote source proof](forks/remote-source-proof.md): Q1 taken (bring-up pushes, then proves the remote tip equals local HEAD before any Cloudflare change; probe passed 2026-10-16). Q2 reopened by probe P1: an API-started build records no commit, so how does bring-up make sure the first build compiled the pushed commit, and for which build paths?

## Fog
None.

## Off route
- `output_dir` meaning change: locked by closed leaf workers-subfolder-deploy D3/D9 (repo-clone relative). Doc alignment at kit/quickref.md:44-45, subroutines/prep/emit-deploy-config.md:86-89, subroutines/prep/resolve-deploy-target.md:80-84 and the blueprint seed placeholder (local-business-website.md:1056) stays in scope (B,C leftovers 2026-10-16) (C map rebuttal R1).
