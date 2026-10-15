# Needs sheet, workers-deploy-run (2026-10-16)

No new keys or accounts. Presence checked by name with akrogon `gaps` on a scratch readiness (result `[]`):
- TAMDOMA_GITHUB_REPO_TOKEN (framework .env, registry github_token_env): create and delete the throwaway repo (same use as form-uploads proof, 2026-10-15).
- TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN, TAMDOMA_CF_ACCOUNT_ID (framework .env, registry tamdoma-primary): Worker deploys, Builds connection, trigger, build start and read.
- git push through the configured origin uses the gh credential helper (`gh auth git-credential`, account ivanjuras, scopes repo/workflow/read:org/gist), the identity bring-up uses in a site repo.

Probe P1 push-and-build (consumers: bring-up source proof leaf; forks remote-source-proof Q1, Q2)
- Fixtures: private repo Tamdoma/wdr-probe-20261016, Worker wdr-probe-20261016 on withered-silence-050f.workers.dev, one Builds repo connection, one trigger.
- Steps: create repo (GitHub REST, repo token); scratch git repo with a static page and wrangler.jsonc, origin set to the throwaway repo; run `resolveTransportRemote` (expect configured), `pushProductionBranch`, `verifyRemoteProductionCommit` (expect equal); push again (expect no-op); make a diverged local commit and push (expect GITHUB_PUSH_FAILED, no force); `wrangler deploy`; PUT /builds/repos/connections; POST /builds/triggers; POST /builds/triggers/{uuid}/builds {branch: main}; poll GET /builds/builds/{uuid}; read `build_trigger_metadata.commit_hash` and compare with the pushed HEAD.
- Cleanup: DELETE trigger, connection, Worker script, repo; read each back absent.
- Limits: one build; does not prove push-event builds.

Probe P2 headers (consumers: headers owner leaf; fork headers-owner Q1)
- Fixtures: Worker wdr-headers-probe-20261016 on withered-silence-050f.workers.dev.
- Steps: static page plus the rendered `_headers` (CSP line, nosniff, Referrer-Policy, X-Frame-Options under `/*`; `https://:version.:subdomain.workers.dev/*` X-Robots-Tag noindex); `wrangler deploy`; GET the workers.dev URL; `wrangler versions upload`, GET its version URL; switch to the review config (main kit/lens-review-worker.mjs, run_worker_first, ASSETS) and repeat both reads; `wrangler delete`; read back absent.
- Limits: one page; does not prove custom-domain hosts are excluded (rule host pattern cannot match a custom domain by construction).

Effects: one private repo and up to two public workers.dev URLs for about 15 minutes, test page only, noindex on. No DNS, custom domain, billing plan or retention change. Stop line: no write to any existing repo, Worker, trigger or zone.
