# Position

Codex recommends implementing the planning decision as a narrow extraction plus a narrow executable Ahrefs lane, with the implementation plan explicitly treating the current implementation brief as stale scaffold. The authoritative planning decision is already specific enough to execute: shared resolver at `.claude/skills/_shared/libraries/secret-env/`, Cloudflare migration in this issue, all six Ahrefs leaves converted to Bun, and hook-layer `{ secret_env }` kept out of scope. `issues/open/env-secret-resolution/planning/plan.md`

The main implementation risk is that "add an Ahrefs client" is not enough by itself. The affected Ahrefs surfaces are markdown subroutine procedures, not existing TypeScript runners, so the implementation must add a small Bun-invoked runner surface that the leaves can call; otherwise the leaf can still fall back to an agent-executed `curl` or ambient shell read and the `.env` guarantee remains theoretical. `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`

The Cloudflare extraction should be conservative. `registerSecret` and `redact` are already framework-neutral, while `resolveAccount` and `DeployHalt` are Cloudflare-shaped; move the generic redaction and secret lookup primitive into `_shared/libraries/secret-env/`, then keep `resolveAccount` as the deploy-skill wrapper that preserves Cloudflare account typing and the existing deploy halt behavior. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/redact.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`

# Recommended Direction

Implement in five ordered slices.

1. Create `.claude/skills/_shared/libraries/secret-env/` with the generic secret state and helper exports first. The shared lane is the correct placement because the reference index classifies `.claude/skills/_shared/libraries/` as reusable skill-library infrastructure, while `.claude/shared/` contains asset/catalogue material. `.claude/docs/reference-index.md`, `.claude/skills/_shared/libraries/`, `.claude/shared/`

2. Migrate `dev-cf-pages-deploy` second, before touching Ahrefs. Keep `resolveAccount(entry)` as the Cloudflare-specific wrapper over the shared primitive, preserve `ResolvedCloudflareAccount`, and prove the existing deploy regression net still covers missing env and token redaction. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

3. Add the Ahrefs execution surface as a thin Bun runner plus library, not as prose-only documentation. The library should own request construction, retry/status handling, redaction of response bodies, and typed endpoint helpers; the runner should own leaf-level file/manifest side effects so the markdown leaves can invoke one explicit `bun` command from a `.env`-discoverable project root. `.claude/skills/test-audit-backlink-portfolio/SKILL.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md`

4. Convert the six affected leaves by replacing credential prose and endpoint prose with explicit Bun invocations, while preserving each leaf's existing behavioral contract: canonical CSV headers, quota header accounting, temp-file plus atomic rename, competitor context bundling, discovery filtering, and per-competitor failure accounting. `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`

5. Finish with documentation and verification wiring. Add `.env.example` because `.env` is already ignored, update the operator secret setup doc so Bun auto-loading is the agent-executed leaf path rather than a replacement for CI or operator-owned transports, and wire focused tests into the existing `package.json` verification shape. `.gitignore`, `.claude/docs/secret-env-operator-setup.md`, `package.json`

For the Ahrefs runner shape, prefer one command surface with explicit operations such as `credentials-doctor`, `anchors`, `backlinks`, `referring-domains`, `competitor-pull`, and `competitor-discovery`, backed by shared typed helpers. That keeps the markdown dispatch model stable while preventing six nearly identical scripts from duplicating secret resolution, redaction, quota parsing, and manifest mutation. `.claude/skills/test-audit-backlink-portfolio/SKILL.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`

Do not merge the hook-layer `{ secret_env }` convention into this implementation. The live hook code validates and redacts manifest bindings, and the allowlist is currently empty; that is a different boundary from executable leaf code resolving `AHREFS_API_KEY` at runtime. `.claude/hooks/infrastructure/pack-manifest-shared.ts`, `.claude/hooks/infrastructure/secret-field-registry.ts`

# Risks

The largest correctness risk is a half-conversion where leaf docs say "Bun" but still leave the agent to manually compose an authenticated call. That would not reliably use Bun's `.env` auto-load path, especially because the framework also has Node-invoked verification scripts and the repo is `type: commonjs`. `package.json`, `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`

The largest regression risk is redaction state splitting across two module copies. The implementation should remove or re-export the old deploy-local redaction module rather than leaving parallel `registerSecret` sets alive. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/redact.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`

The blast-radius risk is Cloudflare halt compatibility. If the shared resolver throws a new neutral error directly through deploy flows, deploy tests may still pass on message text while downstream deploy code loses `DeployHalt` phase/context semantics; the wrapper should preserve deploy-specific error shape where deploy callers already expect it. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

The testing risk is live Ahrefs cost and secrecy. Default tests must use injected/offline transport, while the live `.env` preflight remains opt-in and must verify no secret value reaches logs, manifest writes, or worker output. `.claude/skills/dev-cf-pages-deploy/test/_helpers/cf-rest-mock.ts`, `issues/open/env-secret-resolution/planning/plan.md`

# Simpler Alternative

The only acceptable simplification is to keep the Ahrefs execution runner very small: one CLI file plus one request library, no new framework-wide dispatcher, no browser-pack integration, and no generalized secret-store abstraction. This still satisfies the contract because the issue needs one shared resolver, one Ahrefs Bun execution path, and the deploy migration, not a broad secret-management subsystem. `issues/open/env-secret-resolution/planning/plan.md`, `.claude/docs/secret-env-operator-setup.md`

Do not defer the Cloudflare migration as a simplification. The planning decision explicitly chose one executable resolver in this issue, and `deploy-core.test.ts` gives a regression net for the deploy side. `issues/open/env-secret-resolution/planning/plan.md`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

# Checklist

Implementation plan rewrite:

- [ ] Replace the scaffolded `implementation/plan.md` pending sections with an execution-grade plan inherited from the synthesized planning plan.
- [ ] Capture the runner-surface requirement explicitly: the Ahrefs fix needs Bun-invoked executable operations, not only a reusable request helper.
- [ ] Keep the hook-layer `{ secret_env }` manifest convention out of implementation scope.

Shared secret library:

- [ ] Create `.claude/skills/_shared/libraries/secret-env/` with `resolveSecret`, `registerSecret`, `redact`, and any necessary narrow halt type.
- [ ] Preserve redaction behavior from the deploy-local implementation, including exact masking of registered values.
- [ ] Avoid broad fallback behavior, implicit dotenv loading, and catch-all error shaping.
- [ ] Add focused tests for missing secret, present secret registration, and redaction of success/error bodies.

Cloudflare migration:

- [ ] Update `dev-cf-pages-deploy` imports so `resolveAccount` uses the shared secret primitive and `cf-rest.ts` uses the shared redactor.
- [ ] Preserve `ResolvedCloudflareAccount` and deploy-specific halt context.
- [ ] Remove or re-export the old local redaction code so there is not a second live secret registry.
- [ ] Run the deploy regression slice that covers redaction and missing env.

Ahrefs Bun execution:

- [ ] Add `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` with injected fetch/transport support and typed endpoint helpers.
- [ ] Add a small Bun CLI/runner that exposes leaf operations for credentials doctor, target pulls, competitor discovery, and competitor pull orchestration.
- [ ] Resolve `AHREFS_API_KEY` through the shared resolver in the Bun process, from a `.env`-discoverable current working directory.
- [ ] Redact response bodies before they enter errors, logs, or manifest-adjacent diagnostics.
- [ ] Preserve current API request parameters exactly, leaving `ahrefs-cost-contract` to change request-shape economics later.

Leaf conversion:

- [ ] Update `prep/ahrefs-credentials-doctor.md` to call the Bun runner for limits-and-usage and to halt with `.env`/`AHREFS_API_KEY` remediation when missing.
- [ ] Update `data/ahrefs-anchors-pull.md`, `data/ahrefs-backlinks-pull.md`, and `data/ahrefs-referring-domains-pull.md` to call the Bun runner and preserve CSV headers plus quota accounting.
- [ ] Update `analysis/competitor-discovery.md` to call the Bun runner for SERP overview and preserve discovery filters, dedupe, caps, and manifest fields.
- [ ] Update `data/ahrefs-competitor-pull.md` so it still orchestrates the three endpoint leaves through `CompetitorInvocationContext` and records per-competitor failures without top-level halt.
- [ ] Search the six leaves for leftover authenticated `curl`, `Authorization: Bearer`, and raw "Read `AHREFS_API_KEY`" instructions after conversion.

Docs and verification:

- [ ] Add tracked `.env.example` with `AHREFS_API_KEY=`.
- [ ] Confirm `.env`, `.env.local`, and `.env.*.local` remain ignored.
- [ ] Update `.claude/docs/secret-env-operator-setup.md` to explain the Bun `.env` path for agent-executed authenticated leaves.
- [ ] Add offline Ahrefs fixture tests for request shape, status/body error propagation, quota header handling, manifest mutation, redaction, and missing secret.
- [ ] Add a static or fixture assertion that converted Ahrefs paths are Bun-invoked and not Node-invoked.
- [ ] Run the targeted new tests, deploy core tests, and `framework:verify`; run the live `.env` preflight only as the explicit acceptance lane.

## Rebuttal Addendum

Claude's implementation position improves the execution contract in three places, and Codex should accept those refinements into synthesis.

First, the deploy side must preserve the deploy halt taxonomy. `MISSING_ENV` is already part of `HALT_CODES`, `DeployError.error_code` is typed to that union, and `deploy-core.test.ts` verifies the schema enum against the runtime halt codes plus quickref coverage; removing or renaming that code would turn a shared extraction into a deploy regression. The shared secret primitive can still be framework-neutral, but the implementation plan should say clearly that the deploy wrapper preserves `MISSING_ENV` and the deploy-specific `DeployHalt` shape where deploy callers expect it. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

Second, Claude is right that "injectable transport" overstates the existing Cloudflare precedent. `cf-rest.ts` calls global `fetch`, and the deploy mock replaces `globalThis.fetch`; the Ahrefs offline lane should match that local idiom unless the implementation discovers a stronger reason to introduce a constructor-injected transport. The important contract is offline controllability plus redacted success/error bodies, not a new dependency-injection style. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`, `.claude/skills/dev-cf-pages-deploy/test/_helpers/cf-rest-mock.ts`

Third, Claude correctly sharpens the verification list: the direct deploy test lane is required because `package.json` wires `framework:verify` broadly but does not expose a dedicated `test:deploy` script. The implementation plan should name `bun test .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` explicitly, then keep the real Cloudflare smoke test opt-in. `package.json`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts`

Codex's pushback is on the runner shape. Claude's "per-leaf bun executor" framing correctly rejects prose-around-a-client, but it may overshoot the lowest-complexity shape if it becomes six separate script entrypoints with duplicated argument parsing, manifest loading, redaction setup, and error emission. The planning contract needs a Bun-executed surface, not necessarily one file per leaf. A single runner with explicit operations, backed by operation-specific modules if needed, still moves the whole leaf procedure into Bun while keeping one command contract for docs and tests. That shape better preserves DRY while satisfying the same constraints: canonical CSV headers, quota header capture, temp-file atomic writes, competitor context, and per-competitor failure accounting. `.claude/skills/test-audit-backlink-portfolio/SKILL.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`

On the halt code naming, Codex concedes the implementation plan should prefer one public missing-secret code for this issue: `MISSING_ENV`. The earlier `MISSING_ENV`/`MISSING_SECRET` alternative creates needless taxonomy drift when the existing deploy tests and operator language already use `MISSING_ENV`. The Ahrefs leaves can still translate their prose `MISSING_API_KEY` condition into a structured halt that names `.env` and `AHREFS_API_KEY`; the stable machine code should be `MISSING_ENV`. `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`

Codex does not accept Claude's fallback as a normal simplification. Converting only `prep/ahrefs-credentials-doctor` would be useful as a temporary emergency landing plan if the issue becomes blocked, but it should not enter the synthesized implementation plan because planning already settled all six leaves and partial conversion preserves two secret-resolution styles inside one skill. The simpler primary plan remains: one shared resolver, deploy migrated in issue, and all six Ahrefs authenticated leaves moved to an explicit Bun execution surface. `issues/open/env-secret-resolution/planning/plan.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`

## Addendum Log

- 2026-06-09: Codex implementation rebuttal added. It accepts Claude's deploy-taxonomy, global-fetch test-seam, direct deploy-test, and single `MISSING_ENV` refinements, while preserving Codex's preference for one explicit Bun runner surface over six duplicate per-leaf entrypoints.
- 2026-06-09: Codex independent implementation position added. It sharpens the synthesized planning contract into an implementation sequence and flags that the Ahrefs fix needs an explicit Bun runner surface, not only a reusable HTTP client.
- 2026-06-08: Scaffold created during seed import.
