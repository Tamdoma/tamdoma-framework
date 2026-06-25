# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `01-foundations`
Issue root: `issues/open/url-indexing-phase/01-foundations/02p-astro-sitemap-canonical/`

## User Intent Snapshot

**Requested change.** Ensure a website's live `sitemap.xml` emits **canonical absolute URLs** (host == the canonical custom domain) so the indexing phase submits real, canonical URLs — not the `[your-domain]` placeholder host (the primary failure here) or a `workers.dev` host.

**Outcome sought.** The production Astro build resolves `site` to the canonical custom domain, so the deployed `sitemap.xml` lists canonical-host absolute URLs.

**Why this matters now.** The indexer's host-match guard (leaf 01) HALTs on a wrong-host sitemap. Without this leaf, every blueprint would HALT at the indexing checkpoint on the first real go-live, or worse, burn credits on non-canonical URLs.

**Constraints and exclusions.** No new sitemap library (the template already wires `@astrojs/sitemap`). No edit to the three blueprints (phase 02) or the indexer skill (leaf 01). Do not weaken the existing local-dev/staging `site` resolution.

**Decision trigger.** Operator approval; "done" when a production build provably yields a canonical-host sitemap.

## Operator-Locked Decisions (from the planning grill, 2026-06-25)

1. **Sitemap correctness is IN scope** (not the seed's "out of scope; subroutine HALTs"): "Canonical site + host-match guard." The build-time `site` canonicalization is THIS leaf; the host-match guard is leaf 01.
2. The fix targets the **production build**, where the canonical custom domain is known. (Synthesis correction: that build runs at **bring-up**, not at go-live — see Findings F4 and the Decision.)

## Observed Symptom

`@astrojs/sitemap` is already wired in `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`, and `site` resolves as:
`site: process.env.SITE || process.env.CF_PAGES_URL || SITE || 'https://[your-domain].com'`.
The production Astro build runs **remotely in Cloudflare Workers Builds**, not on the operator's machine. In that environment neither `process.env.SITE` nor `process.env.CF_PAGES_URL` is set (the latter is a Cloudflare *Pages* variable; this framework deploys via Workers Builds), so `site` falls through to the hardcoded `'https://[your-domain].com'` placeholder. The emitted `sitemap.xml` therefore carries an absolute-but-wrong host — the `[your-domain]` placeholder as the realistic default, with `workers.dev` and relative entries as the other wrong-host shapes to reject.

## Expected Behavior

At bring-up, the production Workers Builds trigger carries `SITE = https://<canonical_host>` (the deploy config already carries `canonical_host`, e.g. `www.example.test`) before the first production build is triggered, so the deployed `sitemap.xml` lists canonical-host absolute URLs. Local dev and staging behavior are unchanged (the `process.env.SITE` override sits first in the existing resolution order, so this is additive); the preview trigger is left untouched.

## Scope Of The Leaf

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` — preserve the `site` resolution order (`process.env.SITE` stays authoritative) and `@astrojs/sitemap` wiring; no behavior change.
- `.claude/skills/dev-build-astro/kit/README.md` and `kit/pattern-env.example` — document that production deploy lanes must provide `SITE` as a build-time environment variable (Workers Builds), not only a Cloudflare Pages dashboard value.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — add a typed Cloudflare Builds client method to set per-trigger build-time environment variables on an existing trigger, with response validation and the existing REST error-context behavior.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — in `runBringUp`, after `productionTriggerUuid` is resolved and before `triggerBuild`, set `SITE = https://${config.worker.canonical_host}` (non-secret) on the **production** trigger only; add the deployed-sitemap host verification before `persistConfigSyncSmoke`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` and `deploy-error.schema.json` — typed bring-up evidence fields and a typed halt for the sitemap-host check.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — fixture and request-body coverage.

Out of scope: the indexer skill (leaf 01), blueprint markdown (phase 02), any new sitemap dependency.

## Non-Goals

- No change to local-dev or staging `site` resolution behavior.
- No new sitemap integration or plugin.
- No blueprint edits; no indexer-skill edits.
- No change to the preview/staging trigger's build environment.
- No new user-configurable build-vars field on `project-deploy.schema.json` (the value is derived at runtime from the existing `canonical_host`).

## Deliverables

1. A typed `cf-rest.ts` client method that sets `SITE` on the production Workers Builds trigger, called in `runBringUp` after the production trigger UUID is resolved and before `triggerBuild`, on reused triggers as well as newly created ones.
2. A deployed-sitemap host verification gate in `runBringUp` (after first production build success, before config-sync smoke persistence) that fetches `workers_dev_url + /sitemap.xml` and asserts every `<loc>` is absolute with host == `canonical_host`, failing closed on the `[your-domain]` placeholder, `workers.dev`, and relative entries.
3. Typed bring-up evidence (`deploy-log.schema.json`) and a typed halt (`deploy-error.schema.json`) for the verification.
4. Documentation of the production-build `SITE` expectation in the dev-build-astro kit and deploy notes (no secret values).

## Inputs Reviewed

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` (the `site` resolution order; `@astrojs/sitemap` already wired).
- `.claude/skills/dev-build-astro/kit/pattern-env.example` and `kit/README.md` (URL resolution order: `process.env.SITE` -> `CF_PAGES_URL` -> `.env SITE` -> hardcoded fallback).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runBringUp` trigger create/reuse, `triggerBuild`, poll, config-sync smoke; `runGoLive` domain attach/redirect/readiness with no build).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (`createBuildTrigger`; no env-var field today).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`additionalProperties: false`; carries `canonical_host`).
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`, `deploy-error.schema.json`, `deploy-handoff.schema.json`, `scripts/libraries/contracts.ts`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (`canonical_host: "www.example.test"`).
- `.claude/docs/secret-env-operator-setup.md` (env transport conventions; token redaction).

## Findings

- **F1.** The sitemap plugin is present; the gap is purely the `site` *value* at the production build. The fix is to feed the canonical host, not to add sitemap machinery.
- **F2.** The deploy config already knows `canonical_host` (`deploy-core.test.ts`: `canonical_host: "www.example.test"`), so the canonical value is available to derive `SITE` at runtime — no new config field needed.
- **F3.** Because `process.env.SITE` is first in the resolution order, setting it for the production build is additive and does not disturb local/staging.
- **F4.** The production Astro build runs **remotely in Cloudflare Workers Builds at bring-up** (`deploy-core.ts` `triggerBuild(productionTriggerUuid, production_branch)`), not locally and not at go-live. There is no local `dist/` to rebuild; `runGoLive` only does DNS/custom-domain attach, redirect, and readiness. So the canonical lever is the bring-up production trigger, and a "rebuild" would just be re-invoking `triggerBuild` after the env is set — avoided entirely in the happy path by setting `SITE` before the first trigger.
- **F5.** In the Workers Builds environment there is no `CF_PAGES_URL`, so an unset `SITE` resolves to the `[your-domain]` placeholder. The verifier's primary reject case is the placeholder, with `workers.dev` and relative entries as the remaining wrong-host shapes.
- **F6.** `runBringUp` reuses a recorded `production_trigger_uuid` on rerun rather than recreating the trigger, so the `SITE` write must run after the UUID is resolved on reused triggers too — it cannot live only in the create-trigger path.

## Judge Synthesis

Both consultants converged independently on the spine — value-not-machinery, keep `@astrojs/sitemap` and the `process.env.SITE` precedence, inject at the bring-up production trigger (before `triggerBuild`, after UUID resolution, on reused triggers too), never at go-live, derive `SITE = https://<canonical_host>` from `config.worker.canonical_host`, and verify host-equality on the deployed sitemap fetched from `workers_dev_url`, failing closed on the placeholder, `workers.dev`, and relative entries with a typed halt and typed evidence. That independent agreement on the injection point and failure host is strong evidence the plan is aimed correctly.

The single residual fork was the injection **mechanism**:

- Claude initially proposed extending the create-trigger body or a typed config build-vars field, then conceded (rebuttal) that a **separate env-set call** is correct because trigger UUIDs are reused on rerun. Claude wanted to keep `build_command` composition as a grounded fallback against an unverified external endpoint.
- Codex proposed a single typed `setBuildEnvironmentVariables(triggerUuid, { SITE: { value, is_secret: false } })` method against `PATCH /builds/triggers/:trigger_uuid/environment_variables`, and (round 2) verified that endpoint against Cloudflare's official Workers Builds API reference, arguing `build_command` composition should be a **rejected** alternative, not a planned fallback.

Resolution (Codex's path): the typed REST method is the sole injection mechanism. A `build_command` fallback would introduce a second injection path for the same invariant, mutate an operator-authored shell string, and add quoting/platform behavior the deploy REST client otherwise never needs. The endpoint is confirmed at implementation-planning time against Cloudflare's API reference and then encoded in the local client/test surface; if Cloudflare rejects the request at runtime, the deploy flow surfaces the specific REST failure (endpoint, status, body) rather than silently switching mechanisms. This is the better host-fit and matches the standing no-silent-fallback error-handling posture. The fail-closed sitemap verifier remains the correctness net regardless of mechanism. Claude's round 2 already accepted demoting `build_command` from a co-equal fork; the only step beyond that is recording it as rejected rather than as a contingency note, which the no-fallback posture warrants.

## Decision

1. **Injection point:** bring-up, in `runBringUp`, after `productionTriggerUuid` is resolved and before `triggerBuild`. Runs on reused triggers as well as newly created ones. `runGoLive` is unchanged (domain cutover/readiness, no build).
2. **Mechanism:** a single typed `cf-rest.ts` client method that sets `SITE = https://<canonical_host>` (non-secret) on the production trigger via the documented Workers Builds per-trigger environment-variable endpoint. No `build_command` composition; no new config field. Confirm the endpoint shape at implementation-planning time; on a runtime reject, surface the typed REST failure with endpoint/status/body context.
3. **Verification:** fetch `workers_dev_url + /sitemap.xml` after first production build success and before `persistConfigSyncSmoke`; assert every `<loc>` is absolute with host == `canonical_host`; fail closed (typed halt in the build/readiness family) on the `[your-domain]` placeholder, `workers.dev`, and relative entries. Emit typed evidence (expected host, checked sitemap URL, checked entry count, status).
4. **Hygiene:** preview trigger untouched; `SITE` recorded as public config while tokens/build-token UUIDs stay redacted; local-dev/staging resolution unchanged; no new sitemap dependency.
5. **Docs:** record the production-build `SITE` expectation in the dev-build-astro kit and deploy notes (no secret values).

## Dependencies

- **Cross-leaf:** leaf 01's host-match guard and this build-time canonicalization must agree on the canonical host shape (apex vs `www`); both use `config.worker.canonical_host` as the single source of truth.
- **Blocked downstream surface:** go-live is gated behind the config-sync durability model (`assertConfigSyncSmokeSettled`), so end-to-end go-live verification cannot run until that model settles. The bring-up verification gate keeps this leaf testable independently of that block.

## Detailed Checklist

### Workstream A — Canonical `SITE` at the bring-up production build
- [ ] Confirm the Cloudflare Workers Builds per-trigger environment-variable endpoint shape (`PATCH /builds/triggers/:trigger_uuid/environment_variables`) against the official API reference before coding the client method.
- [ ] Add a typed `cf-rest.ts` method to set trigger build-time environment variables on an existing trigger, with response validation and the existing REST error-context behavior.
- [ ] In `runBringUp`, after `productionTriggerUuid` is resolved and before `triggerBuild`, call it for the **production trigger only** with `SITE = https://${config.worker.canonical_host}`, `is_secret: false`.
- [ ] Ensure the write runs on reused trigger UUIDs (rerun path), not only on newly created triggers.
- [ ] Leave the preview trigger's build environment unchanged.

### Workstream B — Deployed-sitemap host verification
- [ ] After first production build success and before `persistConfigSyncSmoke`, fetch `workers_dev_url + /sitemap.xml`.
- [ ] Extract every `<loc>`; require each to be absolute with host == `config.worker.canonical_host`.
- [ ] Fail closed (typed halt, build/readiness family) on the `[your-domain]` placeholder, `workers.dev` host, relative entries, and missing sitemap evidence, with fields for sitemap URL, expected host, observed host, and offending entry.
- [ ] Emit typed bring-up evidence: expected canonical host, checked sitemap URL, checked entry count, verification status.

### Workstream C — Docs
- [ ] Document the production-build `SITE` expectation in `dev-build-astro/kit/README.md` and `kit/pattern-env.example` (Workers Builds build-time env var, alongside existing Pages wording), no secret values.

### Workstream D — Tests
- [ ] `deploy-core.test.ts`: production env update; preview env preservation; canonical sitemap pass; `workers.dev` host fail; `[your-domain]` placeholder fail; relative-entry fail; rerun with an existing trigger UUID still sets `SITE`; token redaction preserved while the public `SITE` is recorded.

### Preservation constraints
- [ ] Do not change local-dev/staging `site` resolution or the `process.env.SITE` precedence.
- [ ] Do not edit the three blueprints or the indexer skill.
- [ ] Do not add a new sitemap dependency or a new `project-deploy.schema.json` config field.
- [ ] Do not mutate `config.worker.build_command`.

## Acceptance Criteria

- The production Workers Builds trigger carries `SITE = https://<canonical_host>` before the first production build; the deployed `sitemap.xml` lists canonical-host absolute URLs.
- A bring-up verification asserts sitemap host == canonical domain and fails closed on `workers.dev`, the `[your-domain]` placeholder, and relative entries, with a typed halt and typed evidence.
- The `SITE` write runs on reused production triggers as well as newly created ones; the preview trigger is unchanged.
- `SITE` is recorded as public config while API tokens and build-token UUIDs remain redacted.
- Local-dev and staging behavior unchanged.
- `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run hooks:typecheck` are green.

## Constraints And Exclusions

- IN scope per grill ("Canonical site + host-match guard"); the host-match guard itself belongs to leaf 01.
- No new sitemap library; reuse `@astrojs/sitemap`.
- No blueprint or indexer-skill edits.
- No `build_command` composition and no new config field; the canonical value is derived at runtime from `canonical_host`.

## Done Means

A freshly bring-up'd site serves a `sitemap.xml` whose URLs all carry the canonical custom domain, verified before go-live can rely on the build, so leaf 01's host-match guard passes on a correctly configured site.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/kit/pattern-env.example`
- `.claude/skills/dev-build-astro/kit/README.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/docs/secret-env-operator-setup.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed "out of scope; subroutine HALTs" vs grill "in scope."** The operator chose to fix the root cause (canonical `site` at the production build) in addition to the leaf-01 guard. Resolved: this leaf owns the build-time canonicalization; leaf 01 owns the runtime host-match guard.
- **"Absolute URL" framing (seed) vs real failure mode.** The real risk is a wrong-but-absolute host, which an absolute-only guard misses. Resolved by host-equality checks on both build (here) and submit (leaf 01).
- **Go-live rebuild behavior confirmed absent in live deploy code.** `runBringUp` creates Workers Builds triggers, triggers the first production build, and polls it; `runGoLive` handles domain attach, redirect, and readiness without triggering a rebuild. Resolved: set canonical build-time `SITE` before the bring-up production trigger build runs; go-live is not an implicit rebuild.
- **Cloudflare Pages wording vs Workers Builds deploy path.** The Astro kit docs describe `CF_PAGES_URL` and a dashboard `SITE`, but this framework's deploy path is `dev-cf-workers-deploy` using Workers Builds triggers. Resolved: keep the Astro `process.env.SITE` precedence as the stable contract and inject canonical `SITE` through the Workers Builds production-trigger environment-variable endpoint.
- **Wrong-host priority clarified for Workers Builds.** Because the active deploy path is Workers Builds, no live code guarantees `CF_PAGES_URL` during the production build. Resolved: treat `[your-domain]` placeholder leakage as the primary unset-`SITE` failure while still failing closed on `workers.dev` and relative entries.
- **Per-trigger env-var endpoint not yet in the repo client.** `cf-rest.ts:createBuildTrigger` carries no env-var field today; the endpoint is an external Cloudflare contract. Resolved: confirm `PATCH /builds/triggers/:trigger_uuid/environment_variables` against Cloudflare's Workers Builds API reference at implementation-planning time, then encode it in a typed client method; on runtime reject, surface the typed REST failure rather than falling back to `build_command` composition.

## Addendum Log

- 2026-06-25: Materialized from parent seed after planning grill. Scope expanded per operator decision "Canonical site + host-match guard." Go-live `SITE`-injection/rebuild point recorded as an open item.
- 2026-06-25: Codex planning position grounding confirmed go-live does not rebuild and resolved the Cloudflare Pages wording against the live Workers Builds deploy path.
- 2026-06-25: Codex rebuttal grounding clarified placeholder-host leakage as the primary unset-`SITE` Workers Builds failure while preserving the wrong-host rejection set.
- 2026-06-25: Synthesis. Open item #1 resolved: injection point is the bring-up production trigger (before `triggerBuild`, after UUID resolution, on reused triggers too), not go-live. Mechanism resolved to a single typed Workers Builds per-trigger env-var client method derived from `canonical_host`, with `build_command` composition rejected (no silent fallback; endpoint confirmed at implementation-planning time, typed REST failure surfaced on reject). Verification placement, typed halt/evidence, preview-untouched, and `SITE`-as-public-config locked. No remaining fork; phase awaits approval to begin implementation planning.
