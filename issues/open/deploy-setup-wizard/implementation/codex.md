# Position

Codex's implementation position is that the current implementation brief is still a scaffold, not an execution contract: it says planning approval was pending even though the lifecycle state is now `I-draft`, and its execution structure has not yet absorbed the synthesized planning decision. The implementation plan should therefore be rewritten during synthesis around the settled planning contract, with this independent pass treating the synthesized planning brief as fixed input rather than reopening naming, classifier, state-boundary, or smoke-guard decisions.

The lowest-risk execution shape is a two-layer implementation: first extract and prove the shared Cloudflare transport core, then build the setup skill on top of that core. The live deploy client currently combines bearer auth, redaction, 429 retry handling, capped 5xx retry, Cloudflare envelope parsing, deploy halt mapping, and deploy-owned endpoint methods inside `createCfRestClient`, so extracting the request core before setup probes prevents a second copy of security-sensitive transport behavior (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). The already-shared secret primitive is `_shared/libraries/secret-env`, and both the deploy env resolver and REST client already consume it for `readSecret` and `redact`, so setup should bind there directly instead of importing deploy's `env-resolver.ts` (`.claude/skills/_shared/libraries/secret-env/index.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`).

The shared transport should be intentionally narrow. It should expose account-scoped Cloudflare request behavior and typed response handling, but it should not know `ProjectDeployConfig`, deploy phase names, setup phase names, smoke policy, or which halt code a caller wants. Deploy-specific endpoint methods such as `connectRepository`, `attachCustomDomain`, and `createCanonicalRedirect` should remain in the deploy skill because they take project deploy config or production-domain policy, while setup should own account/zone/build-token/GitHub-App probe wrappers with setup phase names (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`).

The setup skill should follow the operator-facing Cloudflare precedent rather than invent a new workflow shell. `dev-cf-domain-purchase` already allows `AskUserQuestion`, `WebFetch`, and `Bash`, disables model invocation, uses `context: fork`, publishes an operator-readiness schema, routes dashboard-only work through `connectors/browser-automation`, and treats account-status reporting as a read-only mode (`.claude/skills/dev-cf-domain-purchase/SKILL.md`, `.claude/skills/dev-cf-domain-purchase/data/operator-readiness.schema.json`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md`). `dev-cf-workers-deploy` already owns explicit `prep | bring_up | go_live` actions, refuses go-live without explicit cutover confirmation, and keeps repository creation plus first push outside deploy scope, so setup should generate deploy handoffs instead of blending setup into the deploy skill (`.claude/skills/dev-cf-workers-deploy/SKILL.md`).

One implementation sharp edge needs to be named early: the smoke config cannot be "bring-up only" in schema shape even though runtime must be bring-up only. `project-deploy.schema.json` requires `worker.zone_id`, at least one `worker.custom_domains` entry, `worker.canonical_host`, and a `go_live` object, so the setup smoke generator must emit a schema-valid project deploy config with a disposable, approved hostname shape while never invoking `go_live` (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`). That is not a reason to weaken the guard; it is a reason to test the generated smoke config against the deploy schema and test that setup never calls the deploy `go_live` path.

The implementation should reuse deploy's existing validation and evidence style. Deploy already validates YAML and JSON with Ajv, writes evidence through schema-checked atomic JSON, writes logs as `DONE\nLog: ...`, writes typed deploy errors, and has Bun tests that assert dry-run non-mutation, missing-env halts, GitHub-App halt mapping, and quickref/halt-code consistency (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/atomic-write.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`). The setup implementation should add parallel setup schemas/tests instead of ad hoc JSON/YAML parsing.

# Recommended Direction

Implement the issue in three execution slices, but keep them inside one issue because the planning acceptance criteria are full setup plus guarded smoke, not a doctor-only slice.

1. Extract and migrate the shared Cloudflare transport core first.
   - Create a narrow shared module under `.claude/skills/_shared/libraries/` for Cloudflare request transport.
   - Move only the auth/redaction/retry/envelope behavior out of deploy `cf-rest.ts`.
   - Keep deploy endpoint methods and halt mapping in deploy-owned wrappers.
   - Add or update deploy tests so dry-run behavior, GitHub-App halt mapping, build polling, canonical redirect skip, and redaction remain stable after migration.

2. Scaffold `dev-cf-workers-setup` around the domain-purchase/operator-readiness shape.
   - Add `SKILL.md`, `kit/quickref.md`, `data/`, `scripts/`, `subroutines/`, and setup-specific contracts.
   - Add `data/setup-readiness.schema.json` with the five planning-approved classes.
   - Add a setup halt vocabulary and setup evidence schema instead of reusing deploy halt phases.
   - Use `connectors/browser-automation` only for dashboard-only flows and keep doc-anchor freshness behind `WebFetch`.

3. Add the actual setup probes, writes, and smoke handoff generation.
   - Read env-var names from `.spec/shared/infrastructure/deploy-accounts.yaml`, never from hardcoded quickref examples, because the live registry and quickref currently differ on the token env var name (`.spec/shared/infrastructure/deploy-accounts.yaml`, `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`).
   - Verify/repair only non-secret account registry fields allowed by `deploy-accounts.schema.json`, leaving zone/hostname/repo details in the generated smoke project config (`.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`, `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`).
   - Derive GitHub owner/repo IDs through authenticated `gh api`, classify private-repo access failures explicitly, and gate repo creation or first push behind operator approval.
   - Generate deploy `prep` and `bring_up` handoffs for the smoke and refuse any setup route that would dispatch deploy `go_live`.

The final synthesized implementation plan should replace the placeholder implementation brief with an ordered checklist at this granularity, including concrete paths, schema names, test commands, and preservation constraints.

# Risks

1. The transport extraction can accidentally change deploy behavior. The existing deploy tests cover important behavior, but the migration should add focused tests around the extracted shared request primitive so failures point to the shared layer rather than only to `deploy-core` (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).

2. A schema-valid smoke config still contains go-live-shaped fields. Because `project-deploy.schema.json` requires custom domains, canonical host, zone ID, and `go_live`, the setup skill must make the runtime guard stronger, not weaker: schema validity is not permission to call `go_live` (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`).

3. Token-scope verification is partly empirical. Read-only probes can prove some access, but mutating permissions for future Workers Builds and custom-domain paths cannot be fully proven without mutation, so the classifier must represent unprovable items as approval or blocked-external-state rather than success (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).

4. The quickref/env drift can leak into operator guidance if implementation hardcodes examples. The live registry uses `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, while the quickref example uses `TAMDOMA_CF_WORKERS_BUILDS_TOKEN`; setup must read the registry and likely update the quickref as a tied documentation repair (`.spec/shared/infrastructure/deploy-accounts.yaml`, `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`).

5. Dashboard automation must not become raw browser-core scripting inside the skill. The Cloudflare domain skill and shared browser connector both say dashboard work routes through `connectors/browser-automation`, with browser-core engine details hidden inside that connector (`.claude/skills/dev-cf-domain-purchase/SKILL.md`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md`).

# Simpler Alternative

If the implementation synthesis needs to reduce first-execution risk without shrinking final acceptance, use a doctor-first staging order inside the same issue: land the shared transport extraction, deploy migration, setup scaffold, classifier schema, read-only probes, and exact typed halts first; then add non-secret registry repair and smoke handoff/bring-up in the next execution slice before marking implementation complete.

Do not choose a "doctor only is done" alternative. That would fail the planning acceptance criteria because the operator must reach a guarded disposable smoke, not just receive a report.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer says planning approval is pending and so it reflects `I-draft` implementation planning.
- [ ] Extract a narrow shared Cloudflare transport module under `.claude/skills/_shared/libraries/` with auth, redaction, 429 retry, capped 5xx retry, and envelope parsing only.
- [ ] Migrate `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` to use the shared transport while keeping deploy endpoint methods, deploy phase strings, and deploy halt mapping local.
- [ ] Preserve deploy tests and add focused migration coverage for redaction, retry/halt mapping, dry-run no-fetch behavior, and response envelope failure mapping.
- [ ] Scaffold `.claude/skills/dev-cf-workers-setup/` with required skill sections, quickref, scripts, data schemas, subroutine folders, and setup-specific contracts.
- [ ] Add `data/setup-readiness.schema.json` with `automated`, `operator_secret`, `operator_approval`, `operator_dashboard_action`, and `blocked_external_state` item classes.
- [ ] Add setup evidence/error schemas and typed setup halts for missing secret, missing approval, provider access, local tool, and provider UI/API drift.
- [ ] Implement registry/env inspection from `.spec/shared/infrastructure/deploy-accounts.yaml`, reading env names only and never logging secret values.
- [ ] Implement account/build-token/worker-script/zone probes through setup-owned wrappers over the shared Cloudflare transport.
- [ ] Implement GitHub owner/repo ID discovery through authenticated `gh api` and classify private-repo failures without falling back to unauthenticated assumptions.
- [ ] Implement doc-anchor data and optional `WebFetch` freshness checks before provider-UI guidance.
- [ ] Implement smoke project config generation that validates against `project-deploy.schema.json` while keeping zone/hostname/repo identity out of the account registry.
- [ ] Generate deploy `prep` and `bring_up` handoffs and add an explicit setup guard that refuses deploy `go_live`.
- [ ] Cross-link the new setup skill from `dev-cf-workers-deploy`, `secret-env-operator-setup.md`, and `.claude/docs/reference-index.md`.
- [ ] Run targeted setup tests, deploy regression tests, `bun run hooks:verify`, and `framework:verify`.

## Rebuttal Addendum

Claude's implementation position is directionally right and usefully sharpens the transport extraction. My independent position said "extract the request core"; Claude names the missing mechanical contract: the current `request()` closure does not only transport HTTP, it also calls deploy-owned halt codes and phase-derived failure mappings, so a literal move would smuggle deploy ownership into `_shared` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). The synthesis should adopt Claude's halt-ownership inversion: the shared module should throw a neutral typed Cloudflare transport error with redacted body, status, retry/quota/rate-limit classification, and opaque caller context, while deploy and setup wrappers map that error into their own halt vocabularies (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`).

I would phrase that shared error context slightly more narrowly than Claude does. The shared core may echo a caller-supplied operation or phase label for diagnostics, but it must not define deploy or setup phase strings, infer halt codes from those strings, or import `ResolvedCloudflareAccount`; `ResolvedCloudflareAccount` is deploy's contract type, while the shared transport only needs a token plus base URL (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`). That keeps the shared layer genuinely transport-shaped: auth header construction, redaction, `Retry-After` handling, capped 5xx retry, Cloudflare envelope parsing, dry-run shaping if the caller supplies it, and typed failure reporting.

Claude is also right that `createCfRestClient` should remain a deploy-owned facade with its current public signature and method set. `deploy-core.ts` imports that factory directly, and deploy tests construct it in fixture cases, so migration safety comes from preserving the facade while changing only its internals (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`). The final plan should require behavioral parity for deploy halts, dry-run no-fetch behavior, redacted error bodies, and dry-run evidence fields; I would avoid the phrase "byte-identical evidence" because deploy evidence contains run-specific values and timestamps, so exact byte identity is the wrong acceptance test (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`).

One disagreement: I would not leave setup importing deploy-owned `atomic-write.ts` as the likely path. Claude correctly flags it as a second sharing decision, but cross-skill import from a deploy-local library is the same coupling shape we are rejecting for `cf-rest.ts`, just lower risk (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/atomic-write.ts`). The synthesized implementation plan should either promote the generic schema-checked atomic JSON writer to `_shared` if both skills use the same primitive, or give setup a setup-owned writer if the setup evidence format needs a different boundary. What it should not do is silently reach into `dev-cf-workers-deploy/scripts/libraries/` from the new setup skill.

The readiness schema point needs one precision pass too. `dev-cf-domain-purchase/data/operator-readiness.schema.json` is the right precedent for strict schema ownership and operator-readiness reporting, but it is not itself the five-class per-item classifier the setup issue requires (`.claude/skills/dev-cf-domain-purchase/data/operator-readiness.schema.json`). The implementation plan should say "modeled on its strict artifact posture" rather than imply a field-for-field clone; setup's schema must represent `automated`, `operator_secret`, `operator_approval`, `operator_dashboard_action`, and `blocked_external_state` as first-class item classes because that is the planning-approved contract.

Everything else in Claude's staging fits the host codebase. Stage 0 before any setup Cloudflare call is the correct safety gate; Stage 1 as read-only doctor is a good first runnable milestone; Stages 2 and 3 must still land before the issue is done because the approved acceptance remains registry repair, smoke handoff generation, and guarded `prep` plus `bring_up`, not merely a report (`issues/open/deploy-setup-wizard/planning/plan.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`). The one synthesis change I want is to make "doctor-first" a sequencing label only, never a reduced definition of completion.

## Addendum Log

- Placeholder file created during seed import of `issues/open/deploy-setup-wizard.md`.
- Added Codex's independent implementation position from the implementation scaffold, synthesized planning brief, and grounded live Cloudflare/deploy/secret-env skill surfaces without reading `implementation/claude.md`.
- Added Codex's implementation rebuttal against Claude's independent implementation position, adopting neutral transport errors and facade-preserving migration while rejecting silent setup imports from deploy-owned local libraries.
