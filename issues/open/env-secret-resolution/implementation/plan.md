# Implementation Brief — env-secret-resolution

Seed: `issues/open/env-secret-resolution.md`
Planning brief: `issues/open/env-secret-resolution/planning/plan.md`

## Inherited Intent Snapshot

- Requested change: Resolve external-API secrets (starting with `AHREFS_API_KEY`) from a project `.env` via bun/`process.env`, with no shell ceremony (`setx`, `$env:`, profile exports, session restarts).
- Execution outcome sought: Every in-scope external-API leaf authenticates from a `.env`-loaded bun context, never from shell-inherited environment in raw `curl` prose.
- Why this implementation matters now: Operator-supplied keys silently fail to reach the non-interactive, non-login Bash subshell the agent runs, so credential leaves halt as "missing key" even when the key is set.
- Constraints and exclusions: Reuse the established `process.env` resolution + redaction; no bespoke loader; no weakened redaction; no silent ambient fallback; exclude the surfacing run and one-off local fixes; keep the hook-layer `{ secret_env }` manifest convention out of scope.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved and the issue is execution-ready.

## Implementation Scope

- Extract a framework-shared secret library to `.claude/skills/_shared/libraries/secret-env/`: a non-throwing read-and-register primitive, a thin throwing `resolveSecret` convenience, the `registerSecret`/`redact` set lifted verbatim from the deploy skill, and a framework-neutral structured halt carrying the single code `MISSING_ENV`.
- Migrate `dev-cf-pages-deploy` onto the shared library in this issue: `resolveAccount` becomes a thin Cloudflare wrapper that composes the shared read-and-register primitive with its own `DeployHalt("MISSING_ENV", …)`; the duplicated skill-local `redact.ts` is deleted so exactly one executable resolver and one redaction set survive.
- Add one bun Ahrefs execution surface for `test-audit-backlink-portfolio`: an `ahrefs-rest.ts` HTTP library plus a single bun runner exposing explicit operations, so the full pull procedure (not just the HTTP call) runs under bun with `.env` auto-load and the shared resolver applied uniformly.
- Convert all six external-API leaves (`prep/ahrefs-credentials-doctor`, `data/ahrefs-anchors-pull`, `data/ahrefs-backlinks-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-competitor-pull`, `analysis/competitor-discovery`) from inline non-interactive-shell `curl` prose to explicit bun-runner invocations, preserving every existing behavioral contract.
- Align convention and docs: tracked `.env.example` with `AHREFS_API_KEY=`; confirm `.env` gitignore coverage; update/cross-reference `.claude/docs/secret-env-operator-setup.md` so the canonical secret doc records the bun-`.env`-auto-load transport for agent-executed leaves.

## Non-Goals

- No bespoke secret loader and no new secret mechanism competing with the established `process.env` pattern.
- No weakening of secret redaction.
- No silent ambient-environment fallback that re-hides the brittle path.
- No folding of the hook-layer declarative `{ secret_env }` manifest-redaction convention into this resolver — it is named only as an out-of-scope boundary.
- No editing or re-running of the backlink-audit run that surfaced the bug; no one-off per-machine operator workaround.
- No request-shape economics changes (`limit`/`order_by`/`aggregation`/`select` trims) — those belong to `ahrefs-cost-contract`, which rebases onto this issue.

## Deliverables

- `.claude/skills/_shared/libraries/secret-env/`: framework-neutral secret primitives + redaction set + neutral `MISSING_ENV` halt, with a focused unit verifier wired into `framework:verify`.
- `dev-cf-pages-deploy` migrated onto the shared library, deploy halt taxonomy and `ResolvedCloudflareAccount` shape untouched.
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` plus one bun runner exposing the six leaf operations.
- All six Ahrefs leaves rewritten to invoke the bun runner; no authenticated `curl` prose remaining.
- Tracked `.env.example`; reconciled `.claude/docs/secret-env-operator-setup.md`.
- Offline unit lane + opt-in live `.env` preflight.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: one shared read+redaction primitive (not per-consumer copies); one bun runner with operations (not six per-leaf executors and not prose-around-a-thin-client); the host's global-`fetch`-swap test idiom (not a new DI seam).

## Risks

Severity-ordered, each tied to the smallest safe fix and an explicit verification.

1. **(High) A neutral halt thrown straight through deploy strips `DeployHalt` phase/context while the `MISSING_ENV` substring test still passes.** The deploy serializer narrows on `DeployHalt` and `DeployError.error_code` is typed `HaltCode` (`.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`). Fix: the shared module's throwing `resolveSecret` is for the Ahrefs path only; `resolveAccount` composes the **non-throwing** read-and-register primitive with its own `DeployHalt("MISSING_ENV", …)`, so deploy keeps emitting a `DeployHalt`. Verify: `deploy-core.test.ts` passes unchanged.
2. **(High) Removing `MISSING_ENV` from the deploy halt union breaks two deploy tests.** The schema-enum test deep-equals `HALT_CODES` against the deploy error schema enum and checks quickref coverage; the missing-token test expects a `MISSING_ENV` message (`.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`). Fix: leave `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`, the schema enum, and the quickref untouched; reuse the literal code `MISSING_ENV`. Verify: schema-enum + missing-token tests pass unchanged.
3. **(Medium) Cost-header capture is lost if only the HTTP call moves to bun.** `x-api-units-cost-total-actual` is read off the response and folded into `manifest.quota_cost` with null/`cost_warning` accounting (`.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md`). Fix: each client method returns `{ rows, costUnits }` and the full pull procedure runs inside the bun runner operation, not in leaf prose.
4. **(Medium) A `node`-invoked path silently breaks `.env` auto-load.** bun auto-loads `.env`; node does not, and the repo ships `dotenv` for node-invoked verifiers (`package.json`). Fix: pin every converted operation to `bun <runner>` from a `.env`-discoverable CWD; add an acceptance assertion that no `node`-invoked Ahrefs path exists.
5. **(Medium) Redaction gap on Ahrefs error bodies.** Fix: register the key exactly once at resolve time and route every success and error body through `redact` at the single `request<T>` choke point, mirroring `cf-rest.ts` (`.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`).
6. **(Medium) Half-conversion — a leaf says "bun" but still leaves the agent composing an authenticated call.** Fix: after conversion, scan all six leaves for residual `Authorization: Bearer`, authenticated `curl`, and "Read `AHREFS_API_KEY`" prose; each must invoke the runner operation only.
7. **(Low) Redaction state splitting across two module copies.** Fix: delete the deploy-local `redact.ts` and import the shared set so only one `registerSecret` set is live.
8. **(Low) Cross-issue file collision with `ahrefs-cost-contract`.** Fix: land this issue first; the cost trims then apply to the bun form. Sequencing only, no semantic conflict.

## Ordered Execution Structure

Sequence so the regression net is green before any new consumer is added.

1. **Extract the shared library first.** Create `.claude/skills/_shared/libraries/secret-env/`:
   - Lift `registerSecret`/`redact`/`redactRecord` verbatim from `.claude/skills/dev-cf-pages-deploy/scripts/libraries/redact.ts` (already Cloudflare-agnostic, a module-level `Set<string>`).
   - Add a non-throwing read-and-register primitive: reads `process.env[envVar]`, registers a present value for redaction, and signals absence to the caller without throwing.
   - Add a thin throwing `resolveSecret(envVar, remediationSurface)` convenience for the Ahrefs path: composes the primitive and throws a framework-neutral `SecretHalt("MISSING_ENV", …)` naming `.env`/the var when absent.
   - `SecretHalt` is framework-neutral (no Cloudflare/Ahrefs branding) and carries the single code `MISSING_ENV` plus a remediation field. Do not introduce `MISSING_SECRET`.
2. **Migrate `dev-cf-pages-deploy`.** Re-point `resolveAccount` (`env-resolver.ts`) to compose the shared non-throwing primitive with its own `DeployHalt("MISSING_ENV", …)`; import the shared `redact`; delete the local `redact.ts`. Keep `resolveAccount`'s `ResolvedCloudflareAccount` return shape unchanged (`contracts.ts`). Do **not** touch `halt-codes.ts`, the deploy error schema enum, or the quickref.
3. **Prove deploy unchanged before touching Ahrefs.** Run the explicit direct lane `bun test .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — it is **not** in `framework:verify` (no `test:deploy` script in `package.json`), so this is a deliberate run, plus the opt-in `test/smoke/real-cloudflare.test.ts`. Confirm the redaction test, the schema-enum test, and the missing-env test pass.
4. **Build the Ahrefs HTTP library** at `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`, modeled on `cf-rest.ts`: a `request<T>` core (global `fetch` + retry/backoff + `redact(body)` on every success and error body), `Authorization: Bearer <AHREFS_API_KEY>`, base `https://api.ahrefs.com/v3`. One typed method per endpoint family — limits-and-usage, `site-explorer/all-backlinks`, anchors, referring-domains, competitor, `keywords-explorer/serp-overview` — each returning `{ rows, costUnits }` where `costUnits` is the `x-api-units-cost-total-actual` header (absent → `null` + warning). Resolve `AHREFS_API_KEY` once via the shared throwing `resolveSecret`; register it; redact at the single `request<T>` choke point.
5. **Add one bun runner with explicit operations.** A single runner under `.claude/skills/test-audit-backlink-portfolio/scripts/` (sibling of the existing `scripts/smoke-promotion.ts`) exposes `credentials-doctor`, `anchors`, `backlinks`, `referring-domains`, `competitor-pull`, and `competitor-discovery`, backed by `ahrefs-rest.ts` and shared typed helpers. The runner owns the full leaf procedure: canonical CSV header projection, `x-api-units-cost-total-actual` capture into the manifest, temp-file + atomic-rename manifest mutation, competitor-context branching, discovery filters/dedupe/caps, and per-competitor failure accounting. This is the resolved topology — **not** six per-leaf executors and **not** prose-around-a-thin-client.
6. **Convert the six leaves** to invoke the runner operation, preserving each leaf's behavioral contract:
   - `prep/ahrefs-credentials-doctor.md` → `credentials-doctor` (limits-and-usage); re-point the `MISSING_API_KEY` halt at `.env`/`AHREFS_API_KEY`.
   - `data/ahrefs-anchors-pull.md` → `anchors`; `data/ahrefs-backlinks-pull.md` → `backlinks`; `data/ahrefs-referring-domains-pull.md` → `referring-domains`; preserve canonical CSV headers and quota-cost accounting.
   - `data/ahrefs-competitor-pull.md` → `competitor-pull`; preserve `CompetitorInvocationContext` orchestration of the three endpoint leaves and per-competitor failure accounting without a top-level halt.
   - `analysis/competitor-discovery.md` → `competitor-discovery` (serp-overview); preserve discovery cap, filters, exclusions, dedupe, and manifest writes.
   - Rewrite every "read from the environment" line to "resolved from `.env` via bun/`process.env`"; remove all authenticated `curl`/`Authorization: Bearer` prose.
7. **Convention + docs.** Add a tracked `.env.example` with `AHREFS_API_KEY=`; confirm `.env`, `.env.local`, `.env.*.local` stay gitignored (`.gitignore` lines 10-14). Update/cross-reference `.claude/docs/secret-env-operator-setup.md` to record bun-`.env`-auto-load as the agent-execution transport, complementing (not superseding) the operator-owned model.
8. **Verification.** Offline unit lane for the library + runner operations and the shared-resolver verifier (the resolver verifier wired into `framework:verify` beside the `validators:*` scripts); the explicit deploy regression run from step 3; then the operator's opt-in live `.env` preflight.

## Test Idiom And Offline Seam

Follow the host precedent literally: `cf-rest-mock.ts` swaps `globalThis.fetch` and restores the original in `afterEach` (`.claude/skills/dev-cf-pages-deploy/test/_helpers/cf-rest-mock.ts`). The planning brief's "injectable transport" wording is a misnomer — `cf-rest.ts` calls global `fetch` directly with no constructor-injected seam. The Ahrefs offline lane uses a global-`fetch` swap in `_helpers/ahrefs-rest-mock.ts`, **not** a new DI parameter. The new library/runner tests are `bun:test` `.test.ts` files matching the deploy skill's REST-client idiom.

## Review Addendum

- Topology resolved: one bun runner with operations, backed by shared typed helpers — Claude conceded its per-leaf-executor framing to Codex's single-runner shape (the skill has one script today; six executors would duplicate quota/manifest plumbing), while keeping the full-procedure-under-bun + return-cost requirement.
- Transport seam resolved: global-`fetch` swap (host precedent), confirmed against `cf-rest.ts` and `cf-rest-mock.ts`. The "injectable transport" wording is corrected in this brief, not carried forward.
- Halt ownership resolved: shared non-throwing read-and-register primitive + thin throwing `resolveSecret`; `resolveAccount` owns its `DeployHalt`. This supersedes the planning brief's implicit "resolveSecret throws straight through deploy."
- Halt code resolved: single `MISSING_ENV`; the planning brief's `MISSING_ENV`/`MISSING_SECRET` pairing is collapsed to one code, since deploy now owns its own `DeployHalt` and the neutral halt only serves Ahrefs remediation.
- Deploy gate resolved: an explicit direct `bun test … deploy-core.test.ts`, called out as its own step because `framework:verify` does not run it.
- Simpler-alternative (convert only `credentials-doctor` first) recorded and rejected as the primary path: planning already settled all six now, and partial conversion leaves two secret-resolution styles in one skill. It remains the honest emergency fallback only if the migration or six-leaf conversion overruns.

## Regression Checklist

Shared library (`.claude/skills/_shared/libraries/secret-env/`):

- [x] `registerSecret`/`redact`/`redactRecord` lifted verbatim; identical masking behavior confirmed.
- [x] Non-throwing read-and-register primitive returns the value and signals absence without throwing.
- [x] Throwing `resolveSecret` composes the primitive and throws `SecretHalt("MISSING_ENV", …)` naming `.env`/the var; framework-neutral; single code `MISSING_ENV` (no `MISSING_SECRET`).
- [x] Unit verifier (halt-on-missing names `.env`/var; `redact` masks the value in success + error strings) wired into `framework:verify` beside the `validators:*` scripts in `package.json`.

Deploy migration (`dev-cf-pages-deploy`):

- [x] `resolveAccount` (`env-resolver.ts`) composes the shared non-throwing primitive with its own `DeployHalt("MISSING_ENV", …)`; imports the shared `redact`; local `redact.ts` deleted.
- [x] `MISSING_ENV` left intact in `halt-codes.ts`, the deploy error schema enum, and `kit/quickref.md`.
- [x] `ResolvedCloudflareAccount` return shape unchanged (`contracts.ts`).
- [x] Regression gate: `bun test .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` passes unchanged (redaction + schema-enum + missing-env); opt-in `test/smoke/real-cloudflare.test.ts` holds.

Ahrefs library + runner (`test-audit-backlink-portfolio`):

- [x] `scripts/libraries/ahrefs-rest.ts`: `request<T>` (global `fetch` + retry/backoff + `redact` on every body), bearer auth, base `https://api.ahrefs.com/v3`; one typed method per endpoint family, each returning `{ rows, costUnits }`.
- [x] `AHREFS_API_KEY` resolved once via shared `resolveSecret`; registered; every response/error body redacted at the single `request<T>` choke point.
- [x] One bun runner (sibling of `scripts/smoke-promotion.ts`) exposing `credentials-doctor`/`anchors`/`backlinks`/`referring-domains`/`competitor-pull`/`competitor-discovery`; each preserves canonical CSV headers, cost capture (incl. null → `cost_warning`), temp-file + atomic-rename manifest mutation, competitor-context branching, per-competitor failure accounting.
- [x] All six leaf markdowns invoke the runner operation; each `MISSING_API_KEY` halt re-pointed at `.env`/`AHREFS_API_KEY`; no authenticated `curl`/`Authorization: Bearer`/"Read `AHREFS_API_KEY`" prose remains.

Convention, docs, runtime:

- [x] Tracked `.env.example` with `AHREFS_API_KEY=`; `.env`/`.env.local`/`.env.*.local` gitignore confirmed.
- [x] Each converted operation `bun`-invoked from a `.env`-discoverable CWD; assertion that no `node`-invoked Ahrefs path exists.
- [x] `.claude/docs/secret-env-operator-setup.md` updated for the agent-execution bun-`.env` transport; no contradiction with the new contract.

Verification:

- [x] Offline unit lane: library `bun:test` (halt-on-missing, redaction masks key in success/error bodies, request shape, status/body error propagation, cost-header parse incl. absent → `cost: null` + warning) via global-`fetch` swap (`_helpers/ahrefs-rest-mock.ts`); runner operation tests for CSV headers, manifest mutation, competitor failure accounting.
- [ ] Live acceptance: real `AHREFS_API_KEY` in `.env`, run the affected blueprint preflight in API mode, reach the credentials/quota check with no shell export/`setx`/restart; missing-key halt fires and names `.env`/`AHREFS_API_KEY`; secret never echoes to logs/manifest/output even live.
- [ ] Regression: no sibling leaf reads ambient shell env for the secret; deploy resolver still works; `framework:verify` passes with the new `_shared` import edge.

## Rollout Notes

- Land this issue before `ahrefs-cost-contract`; that issue's request-shape trims must apply to the bun runner form established here.
- The first runtime `_shared` import edge is novel but unblocked — no pretool hook gates import topology (`.claude/hooks/pretool/pretool-read.ts` gates only `.spec/.../deliverables/` reads). Smoke-check it against `framework:verify`.
- The deploy regression gate does not fire under `framework:verify`; it must be run deliberately as a named step.
- Live preflight is operator-driven and opt-in; default test runs never make a live Ahrefs call.

## Done Means

All six Ahrefs external-API leaves resolve `AHREFS_API_KEY` from `.env` via bun/`process.env` through the shared `.claude/skills/_shared/libraries/secret-env/` resolver + redaction + neutral `MISSING_ENV` halt, invoked through one bun runner with explicit operations; `dev-cf-pages-deploy` consumes the shared read-and-register primitive while keeping its own `DeployHalt`, with `deploy-core.test.ts` green and `MISSING_ENV` intact in the deploy union; the `.env.example`/gitignore convention is in place; leaf docs and `secret-env-operator-setup.md` reflect the new contract; the offline unit lane passes and the live `.env` preflight succeeds with the secret never leaked.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/redact.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts
- .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts
- .claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts
- .claude/skills/dev-cf-pages-deploy/test/_helpers/cf-rest-mock.ts
- .claude/skills/_shared/libraries/
- .claude/skills/test-audit-backlink-portfolio/SKILL.md
- .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/hooks/infrastructure/pack-manifest-shared.ts
- .claude/hooks/pretool/pretool-read.ts
- .claude/docs/secret-env-operator-setup.md
- .gitignore
- package.json

## Doc/Code Tensions

- Planning brief carried "injectable transport per `cf-rest-mock.ts`," but `cf-rest.ts` calls global `fetch` directly and `cf-rest-mock.ts` swaps `globalThis.fetch` — there is no constructor-injected seam. **Resolved:** the offline lane uses a global-`fetch` swap in `_helpers/ahrefs-rest-mock.ts`; the "injectable" wording is corrected here. (diverged → resolved)
- Planning brief left the neutral halt able to throw straight through deploy, while also requiring deploy to keep `DeployHalt` — these conflict, because a thrown neutral halt would hand deploy a `SecretHalt`. **Resolved:** the shared module exposes a non-throwing read-and-register primitive (for deploy to compose under its own `DeployHalt`) plus a thin throwing `resolveSecret` (for Ahrefs). (diverged → resolved)
- Planning brief's halt type carried `MISSING_ENV`/`MISSING_SECRET`. With deploy owning its own `DeployHalt`, the neutral halt only serves Ahrefs remediation. **Resolved:** single code `MISSING_ENV`, matching the value already in the deploy schema enum and quickref; `MISSING_SECRET` dropped. (diverged → resolved)
- Planning verification grouped "deploy core tests, and `framework:verify`," which can read as if `deploy-core.test.ts` runs under verify. It does not — no `test:deploy` script exists (`package.json`). **Resolved:** the deploy gate is an explicit direct `bun test … deploy-core.test.ts` as its own step. (diverged → resolved)

- Bun on this Windows checkout treats `.claude/...` script and test arguments as package/filter names unless they are prefixed with `./`. **Resolved:** package scripts and local verification use explicit `./.claude/...` paths while preserving the same target files. (diverged -> resolved)

## Addendum Log

- 2026-06-09: Implementation QA pass fixed the runner's discovery quota accounting. `competitor-discovery` now records each SERP call in `manifest.pulls[]` as `analysis/competitor-discovery@cluster:<cluster_id>` and adds the returned cost into `manifest.quota_cost`; the focused Ahrefs runner test asserts this.
- 2026-06-09: Implementation synthesis. Both consultants converged; no operator escalation. Locked the rebuttal-round refinements over the planning decision: single bun runner with operations (not six per-leaf executors, not prose-around-a-thin-client); global-`fetch`-swap test seam (the "injectable transport" wording corrected); shared non-throwing read-and-register primitive + thin throwing `resolveSecret`, with `resolveAccount` owning its own `DeployHalt`; single `MISSING_ENV` code (dropped `MISSING_SECRET`); explicit direct `bun test … deploy-core.test.ts` as the deploy gate since it is absent from `framework:verify`.
- 2026-06-08: Scaffold created during seed import.
