# Position

The implementation brief should move from its stale blocked scaffold into an execution plan that directly implements the synthesized planning decision: set canonical `SITE` on the Cloudflare Workers Builds production trigger before the first production build, then verify the deployed sitemap on the `workers.dev` URL before config-sync smoke is recorded. The current lifecycle phase is `I-draft`, while the implementation brief still says it is blocked by planning approval, so synthesis should first normalize that brief before it becomes executable.

The smallest host-fit patch is to extend the existing deploy client and bring-up flow, not the Astro template. The Astro template already prioritizes `process.env.SITE`, keeps `CF_PAGES_URL` second, and has `@astrojs/sitemap` wired, so the runtime gap is the missing production build-time value, not missing sitemap machinery. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`

The source of truth for the canonical host already exists on the deploy config as `worker.canonical_host`, while `project-deploy.schema.json` rejects unmodeled worker fields through `additionalProperties: false`; adding a generic build-vars field would widen config surface for one derived value. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

# Recommended Direction

Implement this as four tightly scoped workstreams.

1. Add one typed Workers Builds environment-variable method to `CfRestClient`: `setBuildEnvironmentVariables(triggerUuid, variables)`, with a narrow variable type such as `Record<string, { value: string; is_secret: boolean }>` or a named equivalent. It should call `PATCH /builds/triggers/${triggerUuid}/environment_variables`, use the existing `request` helper, and fail through the same Cloudflare REST transport/halt path used by `createBuildTrigger` and `triggerBuild`. The official Cloudflare Workers Builds docs currently describe per-trigger build-time variables, `PATCH /builds/triggers/{production_trigger_uuid}/environment_variables`, and the setup order "create triggers -> set environment variables -> trigger first build." `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/

2. In `runBringUp`, call that method after `productionTriggerUuid` is resolved and persisted, and before `triggerBuild`. The call must run for both new triggers and reused `config.builds.production_trigger_uuid` values, because the current bring-up flow reuses recorded trigger UUIDs on rerun. Only the production trigger gets `SITE = https://${config.worker.canonical_host}` with `is_secret: false`; the preview trigger is untouched. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

3. Add a deployed sitemap verifier in the bring-up validation lane after a successful first build poll and before `persistConfigSyncSmoke`. The verifier should fetch `new URL("/sitemap.xml", config.worker.workers_dev_url).toString()`, parse `<loc>` entries as XML text with a small deterministic helper, require at least one entry, and require every entry to be absolute with `url.host === config.worker.canonical_host`. It should fail closed on `[your-domain]`, any `workers.dev` host, relative entries, malformed URLs, missing sitemap, and non-2xx fetches. The existing bring-up flow records config-sync smoke only after liveness succeeds, so the sitemap gate belongs immediately before or alongside that liveness-to-smoke boundary. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

4. Extend typed evidence and tests at the existing schema/test surfaces. `BringUpEvidence` and `deploy-log.schema.json` should carry sitemap verification evidence such as `sitemap_check: { skipped }` for dry-run or `{ skipped: false, url, expected_host, entry_count }` for live verification. `DeployHalt`/`HALT_CODES`/`deploy-error.schema.json` need one focused halt code for sitemap canonical-host failure in the bring-up validation family. Tests should cover the env-var PATCH before build trigger, preview untouched, reused trigger still patched, canonical sitemap pass, placeholder fail, workers.dev fail, relative fail, schema acceptance, and token redaction. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

For documentation, update the Astro kit README and env example to say that this framework's Workers Builds production lane receives `SITE` as a build-time environment variable, while the existing local development and Cloudflare Pages wording remains true for those lanes. `.claude/skills/dev-build-astro/kit/README.md`; `.claude/skills/dev-build-astro/kit/pattern-env.example`

# Risks

1. The implementation brief is stale even though the lifecycle is now `I-draft`. If synthesis does not rewrite the blocked header and execution trigger, a later implementer could treat the issue as still gated by planning instead of execution-plannable.

2. The current `CfRestClient` has no response type for env-var PATCH. The implementation should not invent a loose `any` path; it should either accept a simple Cloudflare success envelope with a narrow result shape or reuse the existing request path with a deliberately typed dry-run result. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

3. XML parsing can accidentally become too clever. This verifier only needs `<loc>` extraction and URL host checks for Astro sitemap output; it should not grow into a crawler, indexer, or sitemap protocol validator.

4. Schema churn must stay exact. `deploy-log.schema.json`, `deploy-error.schema.json`, `contracts.ts`, and the schema parity test need to land together, because the existing tests assert runtime halt codes and schema enums stay aligned. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

5. The Cloudflare Builds API token remains a user-scoped token requirement. The implementation should not treat `SITE` as a secret and should not add it to secret redaction paths; it is public build config, while API tokens and build-token UUID handling stay under the existing deploy account conventions. `.claude/docs/secret-env-operator-setup.md`

# Simpler Alternative

The tempting simpler alternative is to prefix `config.worker.build_command` with `SITE=https://...` before creating the build trigger. Reject it. It would mutate an operator-authored shell command, create quoting and platform-specific behavior, and would still need a separate path for reused triggers unless the whole trigger were patched. The typed env-var endpoint is slightly more code, but it matches the Cloudflare resource model and keeps one mechanism for this invariant.

A narrower verifier-only alternative is also insufficient. It would correctly fail wrong-host sitemaps, but it would not fix the root cause, so first bring-up would still HALT for every correctly configured site until an operator manually set `SITE`.

# Checklist

- [ ] Refresh `implementation/plan.md` from the synthesized planning brief so it no longer says planning approval blocks implementation planning.
- [ ] Add the typed `CfRestClient.setBuildEnvironmentVariables` contract and implementation using `PATCH /builds/triggers/:trigger_uuid/environment_variables`.
- [ ] Add dry-run behavior for the env-var method that preserves current dry-run bring-up evidence shape plus the new sitemap check shape.
- [ ] Call the env-var method in `runBringUp` after production trigger UUID resolution and before `triggerBuild`.
- [ ] Derive `SITE` exactly as `https://${config.worker.canonical_host}` and mark it `is_secret: false`.
- [ ] Do not patch the preview trigger.
- [ ] Do not add a generic `worker.build_vars` or mutate `worker.build_command`.
- [ ] Add a focused sitemap verification helper for `workers_dev_url + /sitemap.xml`.
- [ ] Fail on missing sitemap, non-2xx fetch, no `<loc>` entries, malformed URLs, relative URLs, placeholder host, `workers.dev` host, and any host other than `canonical_host`.
- [ ] Add typed bring-up evidence for sitemap verification to `contracts.ts` and `deploy-log.schema.json`.
- [ ] Add one runtime halt code and schema enum entry for sitemap canonical-host failure.
- [ ] Extend `deploy-core.test.ts` for env-var PATCH ordering, rerun behavior, preview preservation, sitemap pass/fail fixtures, schema parity, and redaction.
- [ ] Update `kit/README.md` and `pattern-env.example` with Workers Builds production `SITE` wording.
- [ ] Run `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Run `bun run hooks:typecheck`.

## Rebuttal Addendum

Claude's implementation position is directionally aligned with the planning synthesis and strengthens the execution shape in several places. I agree with the exact placement: after `production_trigger_uuid` is persisted and before `triggerBuild`, so reused production triggers receive the same `SITE` write as newly created triggers; the preview trigger path stays untouched. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

I also agree that the sitemap verification belongs after the first production build reaches `success` and before `persistConfigSyncSmoke`. That placement keeps the config-sync durability marker from being written for a deployment whose sitemap is already known to point at the wrong host. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The one material correction is the Cloudflare PATCH body shape. Claude proposed confirming whether the body needs an `environment_variables` envelope; the current official Workers Builds API reference shows the `PATCH /builds/triggers/{trigger_uuid}/environment_variables` request body as the variable map itself, for example `{ "NODE_ENV": { "value": "production", "is_secret": false } }`, not `{ "environment_variables": { ... } }`. The implementation plan should lock the bare-map shape for `SITE` and test that exact JSON body. https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/

On method shape, I would synthesize between our two positions: keep the `CfRestClient` method semantically tied to trigger build environment variables, but do not make it a broad project-level build-vars surface. A typed `setBuildEnvironmentVariables(triggerUuid, variables)` is acceptable if the only caller passes a literal `SITE` map and no config field exposes arbitrary variables; Claude's narrower `setTriggerBuildEnvironment(triggerUuid, site)` is also acceptable if synthesis prefers maximum YAGNI. The important invariant is one mechanism, no `build_command` mutation, and no new `project-deploy.schema.json` field. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

I agree with adding a distinct sitemap halt rather than overloading liveness. The current halt/schema/test surfaces keep halt codes explicit and schema-checked, so `SITEMAP_HOST_MISMATCH` or an equivalently named focused code is the right operator signal. It should carry `sitemap_url`, `expected_host`, and the offending entry or observed host; non-2xx and zero-`<loc>` cases can use the same focused sitemap failure family rather than being collapsed into generic route liveness. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

Two refinements for synthesis: first, fail-closed URL parsing should be implemented as a small boundary helper that converts malformed, relative, placeholder, and wrong-host entries into the typed deploy halt with context, instead of letting raw parser errors escape. Second, `deploy-log.schema.json` is closed over the bring-up evidence object, so `contracts.ts`, `deploy-log.schema.json`, and the dry-run/live evidence assembly must change together in the same implementation slice. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

## Addendum Log

- 2026-06-25: Codex independent implementation position written from the implementation brief, synthesized planning decision, configured grounding, live deploy/Astro surfaces, and current Cloudflare Workers Builds API documentation.
- 2026-06-25: Codex implementation rebuttal added against Claude's independent implementation position; accepted the shared placement and typed-halt direction, corrected the Workers Builds env-var PATCH body to the bare variable-map shape, and narrowed the remaining synthesis choices.
