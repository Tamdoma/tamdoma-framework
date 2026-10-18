# Launch order

## Question
Q1: In what order does a first EmDash launch validate, provision, protect and check, so no refusal comes after a mutation a read could have made earlier and no sensor measures a stock that does not exist yet?

### Carries
- #234, #236, #237. D6 lock (recovery) and [recovery](recovery.md) build quiescence.

## Findings
See [forks-merged](../slots/forks-merged.md) System view and the stock and flow table in [forks-map-B](../slots/forks-map-B.md) F1.

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../slots/forks-merged.md), [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R3, R4.

- Inputs (#234): the local EmDash build gets `SITE=emdash.site_url` in its child env, overriding any parent SITE, and keeps its diagnostics. Deterministic checks that refuse after Access opens today (conversion receipt, package path and package existence, prep's entry, build-script, upload-scope, hostname and schema checks) run before the first external mutation. Prep moves whole before `openGate`, so its local config and evidence writes move with it. External mutations keep their order, and `commitExactFiles` stays after the gate proof. Reuse the existing checks, do not write a second set. (A,B; B leaf-review F1, F4)
- Wiring (#236): a missing repo connection or production trigger on a first launch is provisioned with the static flow's calls (connectRepository, production createBuildTrigger, persistBuildResource), reusing recorded ids, with no preview trigger. No enabled trigger exists before Access is proven: it is created disabled and enabled after the gate proof, or created after it. (A,B R4)
- Sensors (#237): before claim, setup readiness with Access headers and no redirect follow, a redirect is a failure. Configured content liveness runs after the verified import and before gate close, with no login redirect accepted. `liveness_routes` keeps its meaning. (A,B R3)
- Split: inputs is local and transfers. Wiring and sensors share one live proof, a fresh EmDash bring-up on a disposable Worker under a recorded grant (P3 plus the gated HTTP captures), pending. (A; B R3 agreed to the split)
- `require is not defined` stays unreproduced. The inputs leaf proves the full kit build with its pinned dependencies and SITE set. (B P1)

Rejected: create connection and trigger before the gate (an enabled trigger can serve unclaimed setup before protection, B R4). Rewriting `liveness_routes` to the setup URL (B).

## Proof records
G4c charting proof, 2026-10-18T12:30Z, grants G4 and G4c (operator 2026-10-18 "5 yes | 6 yes | 7 ok"), script `../slots/g4c-bringup-probe.ts`, run `bun --env-file=<framework>/.env <script> <wrangler 4.143.1>`:
- Identity: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` through the framework's own `resolveAccount` and `createCfRestClient` (registry tamdoma-primary), `TAMDOMA_GITHUB_REPO_TOKEN`, `TAMDOMA_EMDASH_ADMIN_EMAIL`. Values never printed.
- Pre-absence: script settings 404, repo `Tamdoma/probe-20261018-bringup-1` 404.
- Worker `probe-20261018-bringup-1` on workers.dev (`withered-silence-050f`), version 66d3558b. The framework `openGate(workerGatePlan(tag, admin, baseUrl))` created one Access app (worker destination) and a service token. `proveGate` passed: anonymous `GET /`, `GET /_emdash/admin/setup` and `POST /_emdash/api/setup/admin` returned 302 to `tamdoma.cloudflareaccess.com`, authed `GET /` 200. The first anonymous `GET /` returned 200 before propagation and the retry gated it. The Access worker gate works on workers.dev.
- GitHub `POST /orgs/Tamdoma/repos` 201 (private, id 1424349888). The framework `connectRepository` (`PUT /builds/repos/connections`, provider account 224952403) returned uuid ec75f191-6bcb-4e7c-b339-42bb2d8470b7: the Cloudflare GitHub app sees a newly created Tamdoma repo.
- Cleanup: `closeGate` apps absent 1/1, token absent. Connection `DELETE` 200. Worker `wrangler delete` exit 0, settings GET 404 code 10007. Repo `DELETE` 204, GET 404.
- Follow-up `../slots/g4c-connection-read-probe.ts` (repo `probe-20261018-bringup-2`, id 1424350754, connection 7dc4be0a-…): `GET /builds/repos/connections/{uuid}`, `GET /builds/repos/github/224952403/{repo_id}` and the list return 404 code 12000 before and after delete, so no read endpoint exists. A second `DELETE` returns 404 code 12022 "No repo connection associated with that uuid was found for this account", which is the authenticated absence check. Same check on ec75f191: 404 12022. Repo deleted 204, GET 404.
- Limits: a minimal Worker, not an EmDash bring-up. No trigger or build in this run (proven in form-uploads P3 and emdash-cms S10). The first unauthenticated probe can pass before Access propagates, and `proveGate` retries cover it.
- PG4 read-only, 2026-10-18T12:50Z, script `../slots/pg4-builds-paging-probe.ts`, identity `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`: `GET /builds/workers/{tag}/builds` on Worker all-american-carpet-cleaning (54 builds) is paged. The default page is 50 with `result_info.next_page: true, total_pages: 2, total_count: 54`. `page=2` returned the last 4, and `per_page=100` returned all 54 with `next_page: false`. A complete builds read follows `next_page` until false. No mutation.
