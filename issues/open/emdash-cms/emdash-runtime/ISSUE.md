# Issue: emdash-runtime

- [emdash-deploy-profile](emdash-deploy-profile/brief.md): `runtime: static|emdash` in `dev-cf-workers-deploy`, with EmDash bindings (production always includes `send_email`, and a separate drill renderer has none) (A,B,C), pinned resource IDs, secrets from env, EmDash preflight with the paid-plan and sender checks, wrangler pinned to 4.143.1, Builds `BUN_VERSION` and the site URL switch at go-live.
- [emdash-access-gate](emdash-access-gate/brief.md): Access app, policy and service-token calls in `cf-rest.ts`, plus a gate library that opens, proves and closes a whole-Worker gate (launch) or a path-scoped freeze (upgrade), with the service-token secret held in memory only.
