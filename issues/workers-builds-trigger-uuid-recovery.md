# Seeded Issue

## User Intent Snapshot

The operator expects the Workers Builds wiring step of bring-up to be safely repeatable and self-recording: if a bring-up run is interrupted after it creates the GitHub-repo connection and the production/preview build triggers, re-running it should not silently create duplicate triggers, and the resolved connection/trigger UUIDs should be recoverable into `deploy.yaml` without guesswork. The automation should leave the deploy state reconstructable, not stranded.

## Observed Symptom

`createBuildTrigger` issues a non-idempotent `POST /accounts/{id}/builds/triggers` (`cf-rest.ts:143-152`), while `connectRepository` is an idempotent `PUT` (`cf-rest.ts:101-118`). The resolved `repo_connection_uuid`, `production_trigger_uuid`, `preview_trigger_uuid`, and `first_build_uuid` are computed in memory and only persisted at the very end of the pipeline, in the bring-up evidence write (`deploy-core.ts:309-331`). If the run throws anywhere between trigger creation and that write — for example at the liveness gate (`deploy-core.ts:308`) — the evidence file is never written, the UUIDs are lost, and `deploy.yaml builds:` stays empty. The REST library exposes no list/readback for connections or triggers (only `listBuildTokens`, `listWorkerScripts`, and per-build `buildStatus`), and the live list endpoints return 404/empty on the deployed API version, so the orphaned triggers cannot be read back. A naive re-run then creates a second set of triggers.

## Expected Behavior

Workers Builds wiring is recoverable and idempotent-by-reconciliation. Before creating a trigger, the lane resolves whether an equivalent trigger already exists for the (connection, branch) pair and reuses it instead of blindly POSTing a duplicate; UUIDs are persisted incrementally (or the wiring step is replayable to read existing state) so an interruption after mutation but before the final evidence write does not strand the deployment. When readback is genuinely unavailable on the API version, the lane records exactly which resources it created (with enough identity to find them in the dashboard) before proceeding to later, failure-prone steps.

## Violated Intent

Framework deploy primitives should be safe to re-run and should never leave external state mutated-but-unrecorded. A non-idempotent create whose only persistence happens after a later, independently-failing step (liveness) violates both: a single late failure both loses the identifiers and makes the retry path duplicate real Cloudflare resources. Recovery then depends on manual dashboard archaeology the automation was meant to remove.

## Why This Is Systemic

The persistence-after-everything ordering and the create-without-reconcile pattern are in the shared `deploy-core.ts` bring-up pipeline and `cf-rest.ts` client, inherited by every project that uses Workers Builds wiring. The exposure is amplified by the liveness-root assumption (separate seed): because index-less landing packages reliably fail the post-wiring liveness probe, the exact crash window that strands the trigger UUIDs is not rare — it is the default outcome for a whole blueprint's worth of deployments.

## Broken Systemic Contract

The lane's wiring contract assumes the pipeline runs to completion so the terminal evidence write captures all resolved UUIDs. It pairs a non-idempotent POST with no readback and no incremental persistence, so the "create then record at the end" contract breaks under any mid-pipeline failure: the mutations are durable but their identifiers are not, and the retry contract (re-run is safe) is silently false for triggers.

## Scope Of The Problem

- `cf-rest.ts:143-152` `createBuildTrigger` non-idempotent POST with no pre-create reconcile, and the absence of any connection/trigger list method in the client interface.
- `deploy-core.ts` bring-up ordering: trigger creation and first-build precede the single evidence write (`deploy-core.ts:309-331`); a throw at the liveness gate (`deploy-core.ts:308`) discards all in-memory UUIDs.
- The `builds:` block of `project-deploy` config / bring-up evidence as the only persistence point for trigger and connection UUIDs.

Out of scope: the liveness-root assumption that makes the crash window common (separate seed); GitHub repo provisioning (separate seed); the workers.dev disable / custom-domain steps of go-live.

## Recommended Direction

1. Add connection/trigger readback to the REST client (list connections, list triggers by connection) so the wiring step can resolve-or-create instead of always POSTing; when the API version lacks list endpoints, detect that explicitly and fall back to recorded-before-proceed.
2. Make trigger creation reconcile-first: look up an existing trigger for the (connection, branch, config) tuple and reuse it; only POST when absent.
3. Persist resolved UUIDs incrementally — write `repo_connection_uuid` and each `trigger_uuid` to the deploy artifact as soon as they are resolved, before the build-poll and liveness steps that can fail independently.
4. On any post-mutation failure, emit a recovery record naming the created resources (UUIDs if known, otherwise the worker/connection identity needed to find them in the dashboard) so re-runs and operators can reconcile without duplicating.

## Acceptance Criteria

- Re-running bring-up after a mid-pipeline failure does not create duplicate build triggers; existing triggers are detected and reused.
- An interruption after trigger creation but before the final evidence write still leaves the resolved connection/trigger UUIDs recorded (or deterministically re-resolvable).
- When the API version exposes no list/readback, the lane records the created resources before proceeding to failure-prone steps, and says so explicitly rather than silently relying on the terminal write.
- Existing successful end-to-end runs persist the same UUIDs as today (no regression).

## Constraints And Exclusions

- Do not weaken the requirement that the first build reaches terminal success before liveness; the fix is about persistence/idempotency, not skipping gates.
- Secret/token handling and redaction are unchanged.
- This seed is Workers Builds wiring only; liveness, repo provisioning, and prep→consume schema drift are separate seeds.

## Sanitized Evidence Summary

- A bring-up run created the repo connection and both build triggers and ran the first build to success, then threw at the liveness gate before the evidence write; the trigger/connection UUIDs were lost and `deploy.yaml builds:` remained empty.
- The REST client exposes no connection/trigger list method; live list endpoints returned 404/empty on the deployed API version, so the orphaned triggers could not be read back.
- `createBuildTrigger` is a POST (non-idempotent); `connectRepository` is a PUT (idempotent) — so re-running wiring would duplicate triggers while reusing the connection.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`

## Field Findings (landing-pages Phase 22, 2026-06-15)

- The crash window is real and was hit on the first bring-up: triggers created, first build succeeded, run threw at liveness, UUIDs lost, `builds:{}` left empty. Recovery via list endpoints failed (404/empty). Only the worker tag and a build-token UUID were recoverable. The operator accepted the record gap for this workspace; the systemic fix is reconcile-first creation plus incremental persistence.
