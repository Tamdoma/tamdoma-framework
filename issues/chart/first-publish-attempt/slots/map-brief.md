# Brief: opening map for chart first-publish-attempt (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/first-publish-attempt/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/first-publish-attempt/forks/signposts.md, section Taken. 1a systems lens: name the stocks (deploy_pending.json with previous_version_id, uploaded_version_id, started_at and attempt tag; the Cloudflare Worker and its active deployment and versions; deploy_log.json), the flows (first-publication wrangler deploy versus the live-site versions upload --tag plus versions deploy path, deployedVersionId parse of stdout, reconcilePendingSite reading the active deployment, resetPendingAttempt), and the loop the defect breaks (the first-publication path records nothing that ties a Cloudflare version to the attempt, so after a crash reconcile cannot tell its own upload from another actor's and halts by design; the only exit is a manual Worker delete). Prefer one attempt-identity mechanism shared by first and later publications over a second recovery path or an orphan-deleting heuristic; delete the second derivation, never widen what reconcile adopts: a version not provably this attempt's must still halt (3a). Live Cloudflare calls: the operator approved one throwaway Worker create, read and delete (tamdoma-proof-562) with the existing token TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN on account TAMDOMA_CF_ACCOUNT_ID, which A already proved can upload and delete a Worker script (2026-11-05); name any other live call your option needs so A can ask the operator before charting continues. Wrangler 4.54.0 is the pinned version (deploy-core.ts comment). 4a no client .spec. 7a a site stuck today recovers on rerun.

## Live surfaces (start here, go wider as needed)

- .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts (runSingleSiteDeploy first-publication path, deployWorker, deployedVersionId, uploadWorkerVersion with --tag, reconcilePendingSite, resetPendingAttempt, readActiveDeployment)
- .claude/skills/dev-cf-pages-deploy/scripts/run-network.ts (call site)
- the pending-record shape and its schema, and the Redeploy and reconciliation design doc
- Wrangler 4.54.0 versions upload, versions deploy, deploy and deployments list behavior (docs or the installed package)

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/first-publish-attempt/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/first-publish-attempt/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/first-publish-attempt/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
