# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `01-foundations`
Issue root: `issues/open/url-indexing-phase/01-foundations/02p-astro-sitemap-canonical/`

Status: Ready for execution approval (planning approved; implementation synthesized).

## Inherited Intent Snapshot

**Requested change.** Ensure the production Astro build resolves `site` to the canonical custom domain so the deployed `sitemap.xml` carries canonical-host absolute URLs, and verify it before go-live can rely on the build.

**Execution outcome sought.** A bring-up'd site whose sitemap host equals the canonical domain, with a verification that fails closed on the `[your-domain]` placeholder, `workers.dev`, and relative hosts.

**Why this implementation matters now.** Without it, leaf-01's host-match guard HALTs every first bring-up/indexing checkpoint, or burns credits on non-canonical URLs.

**Constraints and exclusions.** No new sitemap dependency; no change to local/staging `site` resolution or `process.env.SITE` precedence; no blueprint or indexer-skill edits; no `build_command` mutation; no new `project-deploy.schema.json` field; preview trigger untouched.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Feed the canonical host value; do not add machinery. Two code-bearing changes plus their typed evidence carry the whole leaf.

**Execution trigger.** This synthesized plan plus operator approval to execute. The planning open item (build/rebuild point) is resolved: the lever is the bring-up production trigger.

## Implementation Scope

Both code-bearing changes land inside `runBringUp` and its REST client. Nothing in `runGoLive`; nothing in the Astro kit beyond docs.

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — one new single-purpose typed method that sets `SITE` on a production Workers Builds trigger.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — call that method in `runBringUp` (after production-trigger resolution, before `triggerBuild`); add an exported deployed-sitemap host verifier and call it after first build success, before `persistConfigSyncSmoke`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json` — one new typed halt code.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, `data/deploy-log.schema.json` — typed bring-up sitemap evidence.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — env-PATCH, verifier, schema-parity, redaction coverage.
- `.claude/skills/dev-build-astro/kit/README.md`, `kit/pattern-env.example` — production-build `SITE` documentation only.

## Non-Goals

- No change to local-dev/staging `site` resolution or the `process.env.SITE` precedence.
- No edit to `pattern-astro-config-template.mjs` (the precedence is already correct and load-bearing).
- No new sitemap dependency, no new `project-deploy.schema.json` field, no `build_command` mutation, no second injection path.
- No blueprint (phase 02) or indexer-skill (leaf 01) edits.
- No change to the preview trigger's build environment.
- No general-purpose env-var client surface — the setter owns `SITE` alone.

## Deliverables

1. `CfRestClient.setTriggerBuildEnvironment(triggerUuid: string, site: string): Promise<void>` — single-purpose, sets `SITE` (non-secret) on a production trigger via the Workers Builds per-trigger env-var endpoint, through the existing `request`/`requestCf` transport and its phase-mapped typed halt; dry-run inert.
2. Unconditional injection in `runBringUp` between production-trigger resolution and `triggerBuild`, so reused trigger UUIDs are written as well as freshly created ones; preview trigger untouched.
3. Exported `verifyDeployedSitemap(baseUrl, canonicalHost, phase)` host-equality gate, called after first build success and before `persistConfigSyncSmoke`, failing closed on the placeholder, `workers.dev`, relative entries, zero `<loc>`, and non-200; dry-run inert.
4. One typed halt code `SITEMAP_HOST_MISMATCH` (flat `HALT_CODES` append + `deploy-error.schema.json` enum mirror) and typed `sitemap_verification` bring-up evidence (`contracts.ts` + `deploy-log.schema.json` closed `oneOf` skipped/verified).
5. Tests across env-PATCH ordering/rerun/preview-preservation, sitemap pass/fail fixtures, schema parity, and redaction.
6. Production-build `SITE` documentation in the dev-build-astro kit (no secret values).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. A single-purpose setter and one exported verifier, both riding existing transport and evidence shapes; no new abstraction, no new dependency.

## Risks

- **Endpoint/body shape is an external Cloudflare contract not yet in the repo client.** The path (`PATCH /builds/triggers/:trigger_uuid/environment_variables`), the body envelope (bare variable map vs an `environment_variables` wrapper), and the per-variable object (`{ value, is_secret }`) must be confirmed against Cloudflare's Workers Builds API reference at the top of execution. Codex's grounding reports the **bare variable-map** body (`{ SITE: { value, is_secret: false } }`), not a wrapper; lock that shape and test the exact JSON body, but verify against the live reference first. On a runtime reject, the existing `requestCf`/`CfTransportError` path surfaces endpoint/status/body as `BUILDS_CONNECTION_FAILED` — never compose `build_command`.
- **PATCH replace-vs-merge semantics.** If the endpoint replaces the whole environment map, a future second build var would be clobbered. The single-purpose setter that only ever sends `{ SITE: … }` makes this latent risk harmless (no second key to lose); record whether the API merges when confirming the shape.
- **Placeholder parse-throw is the primary failure case.** `https://[your-domain].com` brackets parse as an IPv6 literal and make `new URL` throw a `TypeError`. The verifier must catch the throw and convert it to `SITEMAP_HOST_MISMATCH`, not let it escape; this needs a direct placeholder fixture test (planning F5).
- **`<loc>` extraction by regex.** Correct here because the sitemap is machine-generated and only host equality is read, but it must tolerate whitespace/namespaced roots and must not pass on zero matches. It must not grow into an XML parser, crawler, or protocol validator.
- **Dry-run drift.** Both new surfaces must be inert in dry run (the method via the `requestCf` dry-run short-circuit, the verifier via an explicit `{ skipped: true, reason: "dry_run" }` branch) or every existing dry-run bring-up test breaks.
- **Schema closure.** `deploy-log.schema.json` is `additionalProperties: false` over a closed bring-up evidence object; `contracts.ts`, `deploy-log.schema.json`, and the evidence assembly must change together, or live bring-up evidence writes fail validation in `writeJsonAtomic`. `SITE`/canonical host may appear in serialized evidence; tokens may not.

## Ordered Execution Structure

### Step 1 — Confirm the external endpoint shape
- [x] Confirm `PATCH /builds/triggers/:trigger_uuid/environment_variables`, the request-body envelope (default to the bare variable map per Codex grounding), and the per-variable `{ value, is_secret }` shape against Cloudflare's Workers Builds API reference. Record the confirmed shape and the merge-vs-replace behavior in `## Doc/Code Tensions`.

### Step 2 — Single-purpose REST method (`cf-rest.ts`)
- [x] Add `setTriggerBuildEnvironment(triggerUuid: string, site: string): Promise<void>` to the `CfRestClient` type (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:7`) and the returned object, as a sibling of `createBuildTrigger` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:166`).
- [x] Implement via the existing `request` helper against `accountBase` + `/builds/triggers/${triggerUuid}/environment_variables`, `method: "PATCH"`, body set to the confirmed shape carrying `SITE: { value: site, is_secret: false }`, phase `"connectors/builds-wiring"` (maps to `BUILDS_CONNECTION_FAILED` via `haltCodeForPhase`), dry-run result `{}` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:97`-`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:121`).

### Step 3 — Inject in `runBringUp` (`deploy-core.ts`)
- [x] After the `persistBuildResource` for `production_trigger_uuid` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:481`) and before `triggerBuild` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:497`), call `await client.setTriggerBuildEnvironment(productionTriggerUuid, ` + "`https://${config.worker.canonical_host}`" + `)`.
- [x] Place it unconditionally — not inside the `?? createBuildTrigger` branch — so reused UUIDs are written (planning F6). Leave the preview trigger block (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:482`-`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:496`) untouched.

### Step 4 — Deployed-sitemap host verifier (`deploy-core.ts`)
- [x] Add exported `verifyDeployedSitemap(baseUrl: string, canonicalHost: string, phase: string)` near `checkLiveness` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:262`): fetch `new URL("/sitemap.xml", baseUrl)`, require HTTP 200, extract every `<loc>` with `/<loc>\s*([^<\s]+)\s*<\/loc>/g`.
- [x] For each entry, construct `new URL(loc)` (no base) inside a catch; a parse throw (relative entry or the `[your-domain]` bracket placeholder) and any `host !== canonicalHost` both `halt("SITEMAP_HOST_MISMATCH", …)` with `{ sitemap_url, expected_host, observed_entry }`. Zero `<loc>` entries and non-200 also halt.
- [x] Return typed evidence `{ skipped: false, sitemap_url, expected_host, checked_entry_count, status: "ok" }`.
- [x] Call it in `runBringUp` after first build success and before `persistConfigSyncSmoke` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:501`-`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:504`), with `dryRun ? { skipped: true, reason: "dry_run" } : await verifyDeployedSitemap(config.worker.workers_dev_url, config.worker.canonical_host, "validation/sitemap-host")`.

### Step 5 — Typed surfaces
- [x] Append `SITEMAP_HOST_MISMATCH` to `HALT_CODES` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts:3`) and to the `error_code` enum (`.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json:8`). `HALT_CODES` is a flat array; there is no halt-code "family" to file into.
- [x] Add `sitemap_verification` to `BringUpEvidence` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:247`) and to the bring-up branch of `deploy-log.schema.json` — `required` + `properties`, as a `oneOf` skipped/verified shape mirroring the existing `liveness` `$def` (`.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json:23`, `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json:84`). Populate it in the evidence object (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:511`).

### Step 6 — Docs
- [x] Add a short Workers Builds build-time `SITE` note to `.claude/skills/dev-build-astro/kit/README.md` and `.claude/skills/dev-build-astro/kit/pattern-env.example`, alongside the existing Pages wording; no secret values. Leave `pattern-astro-config-template.mjs` unchanged.

## Review Addendum

QA reviewer pass completed on 2026-06-25.

- No blocking implementation findings.
- Verified the Workers Builds env-var PATCH uses the bare variable-map body and production-trigger endpoint documented by Cloudflare, and the exact body is covered by `REST production trigger build environment sends SITE as a non-secret variable`.
- Verified `runBringUp` sets `SITE` after production trigger persistence and before `triggerBuild`, including reused production triggers; the preview trigger receives no env PATCH.
- Verified sitemap host checks pass canonical URLs and fail closed with `SITEMAP_HOST_MISMATCH` for `workers.dev`, `[your-domain]`, relative entries, zero `<loc>` entries, and non-200 responses.
- Verified typed surfaces stay aligned across runtime halt codes, deploy-error schema, bring-up evidence type, deploy-log schema, evidence assembly, and quickref parity.
- Left the redaction regression item unchecked because the current test/code contract still records `build_token_uuid` in recovery evidence; secret token strings remain covered, but the checklist wording is stronger than the verified behavior.

## Regression Checklist

- [x] Local-dev/staging `site` resolution and the `process.env.SITE` precedence unchanged.
- [x] Preview trigger receives no env PATCH; preview build environment unchanged.
- [x] Existing dry-run bring-up tests pass: env method short-circuits, `sitemap_verification.skipped === true`.
- [x] Existing rerun test still holds: a recorded `production_trigger_uuid` still issues the env PATCH with no duplicate trigger POSTs.
- [x] Go-live tests unaffected (no `runGoLive` change).
- [ ] `JSON.stringify(evidence)`/error redaction still excludes tokens and build-token UUIDs; `SITE`/canonical host may appear (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:537`).
- [x] Sitemap fixtures: canonical pass; `workers.dev` fail; `[your-domain]` placeholder fail; relative-entry fail; zero-`<loc>` fail; non-200 fail — each as `SITEMAP_HOST_MISMATCH` (or fetch halt) validating `deploy-error.schema.json`.
- [x] `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` green.
- [x] `bun run hooks:typecheck` green.

## Rollout Notes

Bring-up sets `SITE = https://<canonical_host>` on the production trigger before the first production build; document for operators (no secret values). `SITE` is public build config and is **not** secret — `is_secret: false`, no redaction path. API tokens and build-token UUIDs keep their existing redaction. Cross-leaf: leaf 01's host-match guard and this canonicalization both read `config.worker.canonical_host` as the single source of truth for apex-vs-`www` agreement.

## Done Means

A freshly bring-up'd site serves a `sitemap.xml` whose URLs all carry the canonical custom domain, verified before go-live can rely on the build, so leaf 01's host-match guard passes on a correctly configured site; the wrong-host shapes (placeholder, `workers.dev`, relative) fail closed with a typed halt and typed evidence.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/kit/README.md`
- `.claude/skills/dev-build-astro/kit/pattern-env.example`
- `.claude/docs/secret-env-operator-setup.md`

## Doc/Code Tensions

- **Stale blocked header vs live `I-draft` lifecycle.** The prior scaffold said implementation was blocked on planning approval, but planning was approved and the leaf had advanced. Resolved: this synthesis rewrites the brief into an executable plan with `Status: Ready for execution approval`.
- **Workers Builds env-var body shape not yet in the repo client.** `cf-rest.ts` carried no env-var method before this implementation; the body envelope is an external Cloudflare contract. The 2026-05-29 Cloudflare Workers Builds API reference confirms `PATCH /builds/triggers/{production_trigger_uuid}/environment_variables` before first build and shows the **bare variable-map** body shape, e.g. `{ "NODE_ENV": { "value": "production", "is_secret": false } }`. Resolved: encode the same bare map once as `{ SITE: { value: "https://<canonical-host>", is_secret: false } }` in the typed method and its exact-body test; runtime rejects continue through `connectors/builds-wiring` -> `BUILDS_CONNECTION_FAILED`.
- **PATCH replace-vs-merge unverified.** The Cloudflare API reference documents the PATCH shape but does not state merge-vs-replace semantics. Resolved by the single-purpose setter (only `SITE` is ever sent), which makes replace-semantics harmless for the current contract.
- **"Bring-up validation family" wording vs flat `HALT_CODES`.** `HALT_CODES` is a flat string array with no grouping. Resolved: `SITEMAP_HOST_MISMATCH` is appended and mirrored into the error-schema enum; only the verifier needs the new code, while the env-set REST failure rides the existing `connectors/builds-wiring` → `BUILDS_CONNECTION_FAILED` mapping.

## Addendum Log

- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval.
- 2026-06-25: Claude independent implementation position written against the synthesized planning decision and live `dev-cf-workers-deploy` surfaces.
- 2026-06-25: Codex independent implementation position written; agreed the execution spine, proposed a generic env-var map method, and corrected the PATCH body toward the bare variable-map shape against the Workers Builds API reference.
- 2026-06-25: Both rebuttal addendums written. Convergence on the entire execution spine; the only deltas were method generality (single-purpose vs generic map), the placeholder parse-throw specificity, the flat-array halt-code correction, and evidence-field naming.
- 2026-06-25: Implementation synthesis. Resolved method shape to the single-purpose `setTriggerBuildEnvironment(triggerUuid, site)` setter (host fit, YAGNI, neutralizes the merge-vs-replace risk); locked the explicit caught-throw → `SITEMAP_HOST_MISMATCH` on the `[your-domain]` placeholder with a direct test; recorded the PATCH body shape (bare variable map, per Codex grounding) as the Step 1 external-API confirmation gate; named the evidence field `sitemap_verification`; corrected the flat-array halt-code surface. No fork required operator arbitration. Phase advanced `I-draft` → `I-synth`; awaiting execution approval.
