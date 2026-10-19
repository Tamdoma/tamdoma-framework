# Worker brief U3 — live proof script + docs

Worktree: /home/ivan/.akrogon/worktrees/framework/fresh-bringup-u3
Leaf: fresh-bringup, unit U3 of plan.md (D6 live proof, docs).

## 1. Goal

Write `.claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts`, a single Bun script that runs one real first launch on a throwaway EmDash project under the recorded grant (D6 in plan.md), plus the two SKILL.md doc lines. Do NOT run the script — A runs it.

## 2. Acceptance criteria

The script, when run as `bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts`, must:

1. Derive `worker = probe-<YYYYMMDD>-fresh-bringup-1` (UTC date from `new Date()`), scratch dir under `mkdtemp(os.tmpdir())`, and write `inventory.json` in the evidence dir BEFORE any create, then update it after each created resource. Inventory keys: worker_name, worker_tag, d1_name, d1_id, kv_title, kv_id, r2_name, repo_name, repo_id, connection_uuid, trigger_uuid, access_app_ids, access_token_id.
2. Create the private GitHub repo via `POST https://api.github.com/orgs/Tamdoma/repos` (bearer `TAMDOMA_GITHUB_REPO_TOKEN`), `GET /repos/Tamdoma/<name>` for the numeric `id`.
3. Fixture bootstrap: `cp -R` the repo's `.claude/skills/dev-build-astro/test/emdash-kit/site` into scratch; `bun install` there; write a temporary inert `wrangler.jsonc` (`{ name: worker, main: "src/inert.ts", compatibility_date, workers_dev: true }` + `src/inert.ts` returning `new Response("ok")`); deploy with the project-local `node_modules/.bin/wrangler deploy` and env `{ PATH, CLOUDFLARE_API_TOKEN: process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: process.env.TAMDOMA_CF_ACCOUNT_ID }`; then `GET /accounts/<id>/workers/scripts` (api.tokenauth) to record `worker_tag`. Remove the inert files — the real deploy comes from `runEmdashBringUp`.
4. `git init`, commit the site, add remote `https://x-access-token:<TAMDOMA_GITHUB_REPO_TOKEN>@github.com/Tamdoma/<repo>.git` (never print the URL), `git push -u origin main`. Set a local git identity (`git config user.email/name`) in the scratch repo.
5. Write `inputs/deploy.yaml` in the scratch project (copy the shape of `.claude/skills/dev-build-emdash/test/fixture/inputs/deploy.yaml`, change: `account_label: tamdoma-primary`, `repo.owner: Tamdoma`, `repo.name`, `repo.id` from step 2, `worker.name`, `worker.workers_dev_url: https://<worker>.withered-silence-050f.workers.dev` — read the subdomain from the registry file, `worker.emdash: { location: "enam" }`, `worker.liveness_routes: ["/"]`, `builds: {}`) and `inputs/deploy-registry.yaml` mirroring `.spec/shared/infrastructure/deploy-accounts.yaml` shape (env names only, no values).
6. Produce the package: run `startLocalEmDash` from `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` on the scratch site, then the export flow (`bun .claude/skills/dev-build-emdash/scripts/export.ts --project <scratch>` or the function it exposes) so `.emdash/site-package.emdash` and a conversion receipt `{ written_paths, packagePath }` exist. Read export.ts first and call it exactly as the CLI does.
7. Launch: `cliMain(["--launch","--project",scratch,"--registry",registryYaml,"--deploy-config",deployYaml,"--evidence-dir",evidenceDir,"--handoffs",handoffsDir,"--conversion-receipt",receiptPath])` from `.claude/skills/dev-build-emdash/scripts/launch-core.ts`. The admin email comes from `TAMDOMA_EMDASH_ADMIN_EMAIL` via the registry's `admin_email_env`.
8. Assert and record into `report.json` (evidence dir): persisted `builds.repo_connection_uuid` + `production_trigger_uuid` in deploy.yaml; `GET /accounts/<id>/builds/workers/<tag>/triggers` lists the recorded trigger; `worker.emdash.resources.d1_database_id` present and no other D1 matching `worker-emdash` beyond it (list read); `launch.json` shows `claim`, verified `import`, `liveness`; `go_live.config_sync_smoke` recorded; gate closed (launch.json `gateClose`). D1 location evidence: `GET /accounts/<id>/d1/database/<d1_id>` shows `running_in_region`/`location` containing `enam` (probe proved `ENAM`) — assert case-insensitive.
9. Cleanup on success AND failure (try/finally), in this order, each with its authenticated absence read recorded in `report.json`: `DELETE /builds/triggers/<uuid>` then `GET /builds/workers/<tag>/triggers` empty; `GET /builds/workers/<tag>/builds?per_page=100` polled every 15s up to 10 min until every `build_outcome` is terminal (`success|fail|skipped|cancelled|terminated` — pending at bound stops cleanup and records a blocker with the build uuids); `DELETE /builds/repos/connections/<uuid>` then second DELETE → 404 code 12022; `closeGate`-equivalent `DELETE /access/apps/<id>` per recorded app id and `DELETE /access/service_tokens/<id>` then `GET` lists show neither id and no `emdash-gate-worker-<tag>`/`emdash-gate-<tag>` names; `wrangler delete --name <worker>` then `GET /workers/scripts/<worker>` → 404 code 10007; `wrangler d1 delete <d1_name> -y` then `GET /d1/database/<d1_id>` → 404 code 7404; `wrangler kv namespace delete --namespace-id <kv_id>` then KV list lacks id and title; R2: `DELETE` every object (cursor pagination) then `DELETE /r2/buckets/<r2_name>` then bucket list lacks the name; `DELETE /repos/Tamdoma/<repo>` then `GET` → 404. If launch threw before gate close, still run the recorded cleanup for whatever exists in inventory.
10. Stdout prints only non-secret lines (created names/uuids are fine, no tokens/secrets). Exit 0 on full pass; nonzero with the blocker recorded if cleanup or assertions fail.
11. Docs: `dev-cf-workers-deploy/SKILL.md` — `connectors/builds-wiring` stage line gains "(emdash bring-up provisions a missing repo connection and production trigger after Access is proven; no preview trigger)"; the `runtime: emdash` bullet drops the audit-only claim and notes post-import launch liveness. `dev-build-emdash/SKILL.md` — the `launch/launch` row gains "post-import liveness before gate close".

## 3. Read-first list

- `plan.md` in the leaf folder, decision D6 and the readiness.yaml cleanup block (leaf folder `readiness.yaml`, grants[].fixtures[].cleanup).
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `cliMain` export, args.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — request shapes/endpoints used (`/builds/...`, `/access/...`, `/workers/scripts`, `/d1`, `/kv`, `/r2`).
- `.claude/skills/dev-build-emdash/test/fixture/inputs/deploy.yaml` + `deploy-registry.json` — input shapes.
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — `startLocalEmDash` signature.
- `.claude/skills/dev-build-emdash/scripts/export.ts` — CLI args and receipt shape.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` — the fixture project to copy.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Files owned by this unit:
- `.claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts` (new)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (two lines)
- `.claude/skills/dev-build-emdash/SKILL.md` (one line)

Needed interfaces (exist after U1/U2): `cliMain` (launch-core), `closeGate` semantics in `access-gate.ts` (the script replicates deletes with raw fetch — do not import closeGate, the gate record path lives in the launch evidence dir; simplest: read `access-gate.json` beside deploy.yaml after launch for `app_ids` and `token_id`).

Wrangler spawn: same env triple as the runner (`PATH`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`), cwd = scratch project, binary = `<scratch>/node_modules/.bin/wrangler`.

Shared test resource: none beyond the grant itself (live run is A's, sequential).

## 5. Do-not, reasons and exceptions

- Never print or write secrets/token values; token only inside process env and the git remote URL (which must never be printed — use `git remote add` then unset `GIT_TRACE`). The `x-access-token` remote is a leak risk in `git remote -v`/error output — after push, `git remote remove origin` and use `-c http.extraHeader` or re-add only when needed.
- Do not create the preview trigger or a second Worker: grant bounds = one throwaway project.
- Do not touch `worker.emdash` beyond `location: enam` in deploy.yaml — D1 name/KV/R2 derive from worker name inside prep/allocation.
- Do not run the script: live resources are A's call under the grant; your job is a correct, reviewed script.
- Do not use `redirect: "follow"` in any fetch where a redirect is a failure — the launch path handles its own fetches; your absence/read calls may follow defaults.
- A mismatch (e.g., `startLocalEmDash` cannot produce an exportable site, or `export.ts` needs a different invocation) comes back to A with evidence; the exception is a revised brief from A.
- Restated: scope/interface changes come back to A; secrets never appear in output; no running of the script.

## 6. Ordered steps

1. Read the read-first files; confirm `cliMain` arg list, `startLocalEmDash` signature, `export.ts` CLI.
2. Write the script skeleton: inventory, GitHub repo create, fixture copy + inert deploy + worker tag, git push, deploy.yaml + registry writes.
3. Package + launch + assertions.
4. Cleanup + absence reads + report.json.
5. The two SKILL.md edits.
6. `bunx tsc --noEmit` on the file alone (repo's tsc flags) and `bunx biome check <file>` — keep it clean since `lint` covers `.claude/`.
7. Dry-compile check: `bun build --target=bun <file> --outfile=/dev/null` or run `bun <file> --help` if you add a `--dry-run`/help flag (optional, only if trivially safe — no network calls may fire).

Advisory size: 1 new file ~500-700 lines + 3 doc lines, under 60 turns.

## 7. Commands

No live commands — the script is not run. Static checks only:
- `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts`
- `bunx biome check .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts .claude/skills/dev-build-emdash/SKILL.md .claude/skills/dev-cf-workers-deploy/SKILL.md`

Keep output via `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Done when the script type-checks, lints clean, reads as a faithful implementation of every cleanup/absence step in the grant, and the two SKILL.md lines are in. Commit `feat(fresh-bringup): live proof script and docs`.

Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
