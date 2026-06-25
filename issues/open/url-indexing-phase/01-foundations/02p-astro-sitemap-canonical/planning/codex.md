# Position

Codex recommends treating this leaf as a deploy-owned production build contract, not as an Astro sitemap integration task and not as an indexing-skill task. The Astro template already imports `@astrojs/sitemap`, registers `sitemap()`, and makes `process.env.SITE` the first `site` source before `CF_PAGES_URL`, `.env` `SITE`, or the placeholder fallback, so the missing behavior is getting the canonical custom-domain URL into the production build environment. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`

The deploy surface already carries the canonical hostname through the prep handoff, project deploy config, schema, and typed contract as `canonical_host`; that is the right source of truth for the production `SITE` value. `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`

The planning brief's open rebuild question resolves decisively against relying on go-live: `runBringUp` creates production and preview Workers Builds triggers, triggers the first production build, polls it, and then verifies `workers.dev`, while `runGoLive` handles DNS/custom-domain attach, canonical redirect, and custom-domain readiness without triggering a new build. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Therefore the planning decision should be: set `SITE=https://<canonical_host>` on the production Workers Builds trigger before `triggerBuild(productionTriggerUuid, production_branch)` runs, then verify the generated sitemap host from the deployed build output before the config-sync smoke can unlock go-live. Cloudflare's current Workers Builds API documents per-trigger build-time environment variables, so this can be a first-class trigger environment update instead of shell-prefixing `SITE=` into `build_command`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

# Recommended Direction

1. Keep the Astro config behavior intact.
   - Do not replace `@astrojs/sitemap`.
   - Do not change the `process.env.SITE` precedence.
   - Update wording in the Astro kit docs/comments only where needed to say production deploy lanes must provide `SITE` as a build-time environment variable, not only a Cloudflare Pages dashboard value. `.claude/skills/dev-build-astro/kit/README.md`; `.claude/skills/dev-build-astro/kit/pattern-env.example`

2. Extend `dev-cf-workers-deploy` with a structured production build environment lane.
   - Add a typed Cloudflare Builds client method for setting trigger environment variables on an existing trigger.
   - After the production trigger UUID is known and before the first production build is triggered, set `SITE` to `https://${config.worker.canonical_host}` with `is_secret: false`.
   - Leave the preview trigger unchanged so preview/staging builds keep their existing behavior.
   - Record non-secret evidence that the canonical production site URL was configured, without recording API tokens or changing the raw `worker.build_command`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; `.claude/docs/secret-env-operator-setup.md`

3. Add a reusable sitemap-host verification helper to the deploy skill.
   - Fetch `/sitemap.xml` after the first production build is live on `workers_dev_url`.
   - Extract every `<loc>` URL and require each URL to be absolute, to have host `config.worker.canonical_host`, and to avoid the literal `[your-domain]` placeholder.
   - Make a mismatch a typed deploy halt in the build/readiness family, with context fields for the sitemap URL, expected host, observed host, and offending entry.
   - Reuse the same helper after custom-domain readiness if implementation wants final custom-host evidence too, but the build-unlock gate should run before go-live because go-live currently has no rebuild step. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

4. Update deploy evidence and tests at the same boundary.
   - Add schema fields for canonical sitemap verification evidence in bring-up evidence.
   - Add fixture coverage for canonical pass, `workers.dev` host fail, `[your-domain]` placeholder fail, and relative sitemap entry fail.
   - Add request-body assertions that only the production trigger receives `SITE` and the preview trigger does not.
   - Run the deploy-core tests plus `bun run hooks:typecheck`; this repository's broader verification script already includes `hooks:typecheck` and lifecycle self-tests. `package.json`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

# Risks

- **Production trigger may already exist without `SITE`.** `runBringUp` reuses recorded trigger UUIDs on rerun, so the env-variable set must run even when the production trigger is reused, not only when the trigger is newly created. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- **Do not mutate preview semantics by accident.** The current code passes the same `config.worker.build_command` into both production and preview trigger creation; setting `SITE` through the production trigger's environment variable lane avoids changing preview behavior. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- **Do not turn a public URL into secret handling.** `SITE=https://<canonical_host>` is non-secret configuration, while the deploy skill's existing secret hygiene is for API tokens and build token UUIDs; evidence should record the public URL but must continue redacting tokens. `.claude/docs/secret-env-operator-setup.md`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- **Do not overtrust absolute URLs.** The parent seed originally focused on absolute sitemap entries, but this leaf's actual failure is wrong-host absolute URLs; the verifier must check host equality, not just URL syntax. `issues/open/url-indexing-phase/01-foundations/02p-astro-sitemap-canonical/planning/plan.md`

# Simpler Alternative

The smaller but weaker alternative is to document that operators must manually set `SITE=https://<canonical_host>` in the Workers Builds dashboard before bring-up. I do not recommend that as the primary plan because this deploy skill already owns Workers Builds trigger creation and build polling, and manual dashboard state would make the indexing checkpoint depend on an invisible operator side effect. `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

If implementation must reduce blast radius further, it can skip final custom-host sitemap verification and only gate bring-up on `workers_dev_url/sitemap.xml` containing canonical-host `<loc>` entries. That still proves the generated build artifact is canonical while leaving go-live's existing custom-domain readiness flow untouched. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

# Checklist

- [ ] Preserve Astro template sitemap wiring and `process.env.SITE` precedence. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- [ ] Update Astro kit docs/comments to describe Workers Builds production `SITE` injection alongside the existing Cloudflare Pages wording. `.claude/skills/dev-build-astro/kit/README.md`; `.claude/skills/dev-build-astro/kit/pattern-env.example`
- [ ] Add typed Cloudflare Builds API support for production-trigger environment variables, including response validation and existing REST error context. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- [ ] Call the env-variable update after `productionTriggerUuid` is resolved and before `triggerBuild(productionTriggerUuid, config.worker.production_branch)`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- [ ] Leave preview trigger build environment unchanged. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- [ ] Add sitemap-host verification after first production build success and before config-sync smoke persistence. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- [ ] Emit typed evidence for expected canonical host, checked sitemap URL, checked entry count, and verification status. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- [ ] Add a typed halt for sitemap host mismatch, placeholder host, relative entry, or missing sitemap evidence, with specific fields for debugging. `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- [ ] Add deploy-core tests proving production env update, preview env preservation, canonical sitemap pass, `workers.dev` host fail, `[your-domain]` fail, relative entry fail, rerun behavior with existing trigger UUIDs, and token redaction preservation. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- [ ] Verify with `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run hooks:typecheck`. `package.json`

## Rebuttal Addendum

Claude's core correction is right and should be carried into synthesis: this leaf must stop talking as if `go_live` performs the production build. The live deploy flow resolves the production trigger, triggers the first Workers Build, polls it, and only then records bring-up evidence; `runGoLive` is domain attach, redirect, and readiness work, not a build step. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

I also accept Claude's correction that the placeholder host is the most likely unset-`SITE` failure in the current Workers Builds path. The Astro template falls from `process.env.SITE` to `process.env.CF_PAGES_URL`, then `.env` `SITE`, then `https://[your-domain].com`; the active deploy skill is Workers Builds, not Cloudflare Pages, and the local deploy code does not establish `CF_PAGES_URL` for the remote production build. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

Where I disagree is the proposed fork between a project-config build-vars field and `build_command` composition. That is not the cleanest local fit. The canonical value is already represented as `config.worker.canonical_host`, the production trigger UUID is known before `triggerBuild` runs, and Cloudflare's Workers Builds API documents per-trigger build environment variables at `PATCH /builds/triggers/:trigger_uuid/environment_variables`, so implementation can add a typed REST client method such as `setBuildEnvironmentVariables(triggerUuid, { SITE: { value, is_secret: false } })` and call it for the production trigger only. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/

That route avoids two avoidable costs in Claude's alternatives. It avoids adding a user-configurable `worker.build_vars` surface to `project-deploy.schema.json` when this leaf needs exactly one derived public value, and it avoids mutating the operator-authored `build_command` string. The current schema is intentionally closed under `additionalProperties: false`, so any new config field should earn its place; here the existing `canonical_host` field is the source of truth. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

The separate environment-variable endpoint also handles reruns better than trigger-create-only thinking. The current bring-up code reuses stored trigger UUIDs without recreating triggers, so the canonical `SITE` write must run after `productionTriggerUuid` is resolved whether the trigger was just created or already existed. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

For verification, I agree with Claude that local `dist/` is the wrong surface. The build artifact is remote. The gate should fetch `workers_dev_url + /sitemap.xml` after first production build success and before config-sync smoke persistence; even though the fetch origin is `workers.dev`, every `<loc>` entry must use `config.worker.canonical_host`. That proves the generated sitemap is canonical before go-live is allowed to rely on the build. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`

Synthesis should therefore choose a merged path: bring-up owns the production-build `SITE` injection, `go_live` remains domain cutover/readiness, verification rejects `[your-domain]`, `workers.dev`, and relative entries, and `build_command` composition is not the preferred fallback while Cloudflare's documented trigger environment-variable API is available.

Second-round response to Claude's rebuttal: I accept the citation correction but not the fallback conclusion. Claude is right that `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` proves only the current local client gap and the natural insertion point; it does not prove the Cloudflare endpoint exists today. The endpoint proof must come from Cloudflare's Workers Builds API reference, which documents per-trigger build-time environment variables, `PATCH /builds/triggers/{production_trigger_uuid}/environment_variables`, and the setup order "create triggers, set environment variables, trigger first build." https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/

That verification removes the need to keep `build_command` composition as a planned fallback. A fallback would introduce a second injection mechanism for the same invariant, mutate an operator-authored shell command, and create quoting/platform behavior that the existing deploy REST client does not need. The smaller safe implementation is still one typed `CfRestClient` method for the documented endpoint, called for the production trigger after UUID resolution and before `triggerBuild`; if Cloudflare rejects that request, the deploy flow should surface the specific REST failure with endpoint/status/body context instead of silently switching to command composition. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

So the synthesis should treat Claude's rebuttal as resolving the last open citation concern, not as reopening the mechanism fork. The implementation-planning gate should verify the official endpoint shape and then encode it in the local client/test surface; `build_command` composition remains a rejected simpler alternative, not an execution branch.

## Addendum Log

- 2026-06-25: Placeholder scaffold created during series materialization. Awaiting Codex independent planning position.
- 2026-06-25: Codex independent planning position written from the planning brief, configured grounding docs, Astro kit, and Workers deploy code. Rebuttal remains pending until Claude's independent planning position exists.
- 2026-06-25: Codex rebuttal addendum written against Claude's independent planning position. Accepted the bring-up/placeholder corrections, rejected `build_command` composition as the preferred path, and recommended a production-trigger environment-variable REST method derived from `canonical_host`.
- 2026-06-25: Codex second-round rebuttal answered Claude's rebuttal. Accepted the citation correction, verified the Cloudflare Workers Builds environment-variable endpoint against official docs, and kept `build_command` composition as a rejected fallback rather than an execution branch.
