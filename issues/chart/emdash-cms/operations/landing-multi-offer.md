# Operations: landing-multi-offer

Every external operation named by a brief or design in this issue. The proof column names the fork Probe line, or `UNPROVEN`. Fork files are under `issues/chart/emdash-cms/forks/`.

## offer-walk-binding
None. The leaf changes local workflow code only.

## offer-join-deploy
| Operation | Proof |
|---|---|
| GitHub `GET /repos/{owner}/{repo}` (hub check: repo exists and `id` matches) | deploy-runtime S5: "`GET /repos/Tamdoma/emdash-probe` with `TAMDOMA_GITHUB_REPO_TOKEN` returned 200 (private, admin permissions). A missing repo returned 404." |
| Cloudflare `GET /accounts/{id}/workers/scripts` (hub check: Worker listed) | deploy-runtime S5 reads that returned 200, "`GET /workers/scripts` (Worker `tag` for Builds and Access)". Also deploy-runtime P0. |
| Cloudflare `GET /accounts/{id}/workers/domains` (hub check: each recorded domain attached to the recorded Worker) | deploy-runtime S7: 200 with `hostname` and `service` per entry, and `emdash-probe.tamdoma.ai` maps to `service: emdash-probe`. (A,B) |
| GitHub `GET /repos/{owner}/{repo}/branches/{branch}` (join prep baseline when `live_commit_sha` is missing, join bring_up head check) | landing-hub S8 (`forks/landing-hub.md:48-50`): 200 with `name` and `commit.sha` `e6aa0ff…`, missing branch 404. Limit: the head is not proven to be the deployed version. (A,B,C) |
| HTTPS `GET https://<custom domain><route>` (hub liveness, join bring_up and go-live route checks) | deploy-runtime S5 deployed domain: "`/` and `/about` returned 200" on the custom domain, resolved through DoH and `curl --resolve`. deploy-runtime S4 for a fresh domain. |
| `git push` of the join commit to the production branch (operator, existing prep push checkpoint) | deploy-runtime S4: repo created with `gh repo create --private --source . --push`, and Build 2 was an empty pushed commit. |
| Workers Builds builds and deploys the pushed commit on the existing Worker (no local `wrangler deploy`) | deploy-runtime S4: "Build 2 (`e6aa0ff`, ...) built and deployed with no local wrangler call." deploy-runtime S5 Builds API: a build polled to `success` in about 48 s. |
| Cloudflare `GET /accounts/{id}/workers/scripts/{name}/deployments` (join bring_up waits for a deployment created after `prep_at`) | deploy-runtime S2 (`forks/deploy-runtime.md:47`, "shows it replacing the placeholder version") and deploy-runtime S5 (`forks/deploy-runtime.md:62`) reads that returned 200. Limit: no proven field ties a deployment to a commit sha. (A,B,C) |
| Workers Builds build record carrying the pushed commit sha (deploy correlation) | Not used by this issue. deploy-runtime S5 (`forks/deploy-runtime.md:65`) proves `GET /builds/workers/{tag}/builds` 200 and `GET /builds/builds/{uuid}` polled to `success`, with no commit sha quoted. Join bring_up uses `prep_at` and the candidate sha instead. (A,B,C) |
| Real join run on the agency test hub (criterion 13): push, Builds deploy, route checks | Composed of the proven rows above. The end-to-end join is the leaf's own criterion 13. (A,B,C) |

Local only, not external: `git worktree add`, `bun install --frozen-lockfile`, `bun run build` for the unchanged-output gate, the local static server and headless browser visits in `captureSite`, and the rendered form redirect fixture. No form submission is sent. (A,B)

## offer-analytics-join
| Operation | Proof |
|---|---|
| GTM UI: Admin → Export Container (before and after import) | Operator dashboard step at run time, not an agent call. Not probed, by operator decision (landing-hub S5, and the operator's 2026-09-30 note "Let's not test it out right now"). |
| GTM UI: Admin → Import Container → existing workspace → Merge → "Overwrite conflicting tags, triggers and variables" | Operator dashboard step, not probed (landing-hub S5). Its rule gates the step on the preview. |
| GTM UI: import preview review and screenshot saved | Operator dashboard step, not probed. Required by the landing-hub S5 rule. |
| GTM UI: Submit and publish the workspace version | Operator dashboard step, not probed. |
| Playwright load of offer routes, capture and abort of GA4 collect requests (`/g/collect`) | landing-hub S7 (`forks/landing-hub.md:45-46`): two collect requests on `https://mdconsultingny.com` captured by `context.route(/\/g\/collect/)` and aborted, `en`, `dl`, `tid` read. The leaf proves the checker on local fixtures and this live mechanic. The live run on real offers follows the deferred import. (A,B) |
| Consent click on `[data-consent-accept]` when `privacy.consent.mode` is `simple_banner` | Own page code, not an external call. landing-hub S7 limit (`forks/landing-hub.md:47`): the probed site showed no consent banner. The leaf's local fixture proves the click on the marker that the `simple_banner` contract now requires. `external_cmp` halts, so no CMP click exists. (A,C) |

The four GTM UI rows run at the blueprint's operator checkpoints in a real offer walk. They are deferred by the operator decision of 2026-09-30, and the leaf does not complete a real import. (A,B)

No GTM API and no GA4 Admin API call is named.
