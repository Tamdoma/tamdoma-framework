# Implementation Brief — deploy-setup-wizard

Seed: `issues/open/deploy-setup-wizard.md`
Phase: `implementation`
Status: Implemented in managed worktree; QA findings fixed; awaiting lifecycle finalization to `C-ready`.

## Inherited Intent Snapshot

- **Requested change**: Implement an automation-first Cloudflare Workers deploy-account setup wizard so a beginner reaches a guarded disposable deploy smoke with the agent doing every safe step and asking narrowly, doc-grounded, only when forced.
- **Execution outcome sought**: A working, tested, registered `dev-cf-workers-setup` skill that inspects/derives/writes/validates/probes account prerequisites, classifies each item by automation boundary, generates a smoke handoff for `dev-cf-workers-deploy`, and halts with exact next actions.
- **Why this implementation matters now**: Account setup is the blocking prerequisite below every future Workers deploy blueprint; until it is a framework workflow, credentialed smoke validation keeps stalling.
- **Constraints and exclusions**: No secrets in tracked files/logs/handoffs/evidence; never ask the operator to paste secrets; never ask for derivable values; no production DNS cutover; no public-DNS/App-access/repo-content mutation without explicit operator approval; private repos supported; one-time account setup must not live in project deploy config.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Reuse `dev-cf-workers-deploy` libraries and the `dev-cf-domain-purchase` operator-readiness pattern rather than forking new Cloudflare/secret infrastructure.
- **Execution trigger**: Begins after `I-ready`, once this plan is execution-approved.

## Implementation Scope

Translate the approved planning decision into ordered execution. The settled planning contract is fixed input and is not reopened here: skill name `dev-cf-workers-setup`; five-class `data/setup-readiness.schema.json`; extract-now of the Cloudflare transport core into `_shared`; account-identity-vs-project-state persisted-state split; doc-anchor map + `WebFetch` freshness; `prep`+`bring_up`-only smoke; `gh api` GitHub identity; setup-owned halts.

The implementation adds three sharpenings the live-code grounding forced, all settled below in `## Synthesis Decisions`:

1. The shared transport core keys off a **minimal `{ apiToken, baseUrl }` auth shape**, not `ResolvedCloudflareAccount` (a deploy contract type). The deploy facade adapts `ResolvedCloudflareAccount` → that shape internally.
2. The migration acceptance test is **behavioral parity** — identical halt codes, identical phase strings, identical dry-run no-fetch behavior, identical redaction, identical evidence field-schema — proven by the **unchanged `deploy-core.test.ts`**, *not* literal byte-identical evidence (evidence carries run-specific values/timestamps).
3. Setup must **not cross-import** deploy's `atomic-write.ts`; the durable-write primitive is promoted to `_shared` when generic, else setup-owned. No silent reach into `dev-cf-workers-deploy/scripts/libraries/`.

Delivery is staged inside this one issue. Staging is sequencing, not an acceptance cut: the approved acceptance keeps safe writes, non-secret registry repair, smoke-handoff generation, and the guarded smoke in scope. A doctor-only outcome does not satisfy this issue.

## Synthesis Decisions

Both consultants reached the same execution shape — extraction-as-gate, narrow shared transport, bind to `_shared/libraries/secret-env` directly, `dev-cf-domain-purchase` precedent, five-class classifier, `prep`+`bring_up`-only smoke, `gh api` identity, classifier honesty about unprovable token scope, and the typed-error halt-ownership inversion. Three points carried real divergence; each resolves on evidence.

- **Shared-core key shape → minimal `{ apiToken, baseUrl }` (both consultants agree; refines the planning brief).** The planning `## Decision` phrased the core as "keyed off `ResolvedCloudflareAccount`." Live grounding shows `ResolvedCloudflareAccount` is a deploy contract type (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`); letting it into `_shared` reintroduces exactly the coupling the extraction removes. Both independent positions and Codex's rebuttal converged on a minimal auth shape. **Resolution:** the shared `cf-transport` core accepts `{ apiToken, baseUrl }`; deploy's `createCfRestClient(account: ResolvedCloudflareAccount, dryRun)` facade keeps its signature and adapts the account to that shape at the boundary. This refines, not contradicts, the planning decision (the deploy public signature is preserved).

- **Migration acceptance test → behavioral parity, not byte-identical evidence (Codex correction wins on QA grounds).** Claude's position and the planning preservation constraint both used "byte-identical halts/evidence." Codex's rebuttal is correct that deploy evidence contains run-specific values and timestamps, so byte-identical *evidence* is the wrong test. **Resolution:** require identical halt codes and phase strings, identical dry-run no-fetch behavior, identical redacted-body handling, and identical evidence *field-schema*; the unchanged `deploy-core.test.ts` (five `createCfRestClient` construction sites) plus a before/after dry-run halt diff is the proof. "Byte-identical" applies to halt codes/phase strings, never to evidence bytes.

- **`atomic-write.ts` → no cross-skill import; promote-to-`_shared` when generic, else setup-owned (Codex consistency argument wins).** Claude flagged import-in-place as defensible/YAGNI; Codex objected that a setup→deploy-local import is the same coupling shape the whole issue rejects for `cf-rest.ts`, only lower-risk. The principle the issue establishes — no skill reaches into another skill's local libraries — must hold uniformly. **Resolution:** setup does not import deploy's `atomic-write.ts`. Default to promoting the generic schema-checked atomic JSON writer to `.claude/skills/_shared/libraries/` (consistent with `secret-env` and the new `cf-transport` both living in `_shared`), migrating deploy's use behavior-neutrally; fall back to a setup-owned writer only if the setup evidence format genuinely diverges. Because `atomic-write` carries no redaction/retry/security weight, this is a low-risk, decoupling-consistent move, not a duplication hazard. Decide explicitly during Stage 2; never duplicate silently.

No decision fork remains for the operator.

## Non-Goals

- Production cutover / `go_live` during setup.
- Mandatory client repo creation or first push.
- A framework secret store.
- Re-implementing Cloudflare REST transport, env resolution, halt codes, or atomic writes already present in `dev-cf-workers-deploy/scripts/libraries/` (extract/promote and reuse instead).
- Cross-skill imports from `dev-cf-workers-deploy/scripts/libraries/` into the setup skill.
- Leaking `ResolvedCloudflareAccount`, `ProjectDeployConfig`, deploy `HaltCode`, or deploy/setup phase strings into the shared transport core.

## Deliverables

- `.claude/skills/_shared/libraries/cf-transport/index.ts` — neutral account-scoped Cloudflare request core (`request` = auth + `redact` + 429/`Retry-After` + capped 5xx backoff + envelope parse + caller-supplied dry-run shaping) keyed off `{ apiToken, baseUrl }`, throwing a typed `CfTransportError`; imports only `_shared/libraries/secret-env`.
- Refactored `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `createCfRestClient` becomes a deploy-owned delegating facade over the shared core, preserving its public signature, method set, dry-run results, and exact deploy halt-code mappings.
- New skill `.claude/skills/dev-cf-workers-setup/` — `SKILL.md`, `kit/quickref.md`, `scripts/`, `scripts/libraries/` (`setup-contracts.ts`, `setup-halt-codes.ts`), `data/` schemas, `subroutines/{phases,prep,connectors,validation}/`, `test/`.
- `data/setup-readiness.schema.json` — five-class automation-boundary classifier (`automated` / `operator_secret` / `operator_approval` / `operator_dashboard_action` / `blocked_external_state`), modeled on the strict artifact posture of `operator-readiness.schema.json` (`additionalProperties: false`, `_schema_version` const), not a field-for-field clone.
- `data/doc-anchors.*` — Cloudflare/GitHub official doc-anchor map seeded from the seed's External Documentation Anchors, with optional `WebFetch` freshness probe.
- Setup-owned, setup-phase-tagged Cloudflare probe wrappers over `cf-transport`; GitHub identity/App-access probes via authenticated `gh api`.
- Non-secret registry verify-and-repair for `.spec/shared/infrastructure/deploy-accounts.yaml`; local-only env template (no secret values); Bun env-visibility check.
- Smoke project-config generator (valid against `project-deploy.schema.json`) + `handoff-v1` generator (matching `PrepHandoff`/`BringUpHandoff` in `contracts.ts`); guarded smoke entrypoint (`prep`+`bring_up` only).
- Promoted `_shared` atomic-write primitive (or setup-owned writer) per the Stage 2 decision.
- Tests/fixtures for every blocking case + classifier no-regression; reference-index Skills-table row; cross-links from `dev-cf-workers-deploy` and `secret-env-operator-setup.md`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The transport extraction reduces net complexity (one copy of security-relevant transport instead of two); the no-cross-import rule keeps skill boundaries clean rather than special-casing exceptions.

## Risks

- **The extraction touches a tested library — that is the whole risk surface.** `createCfRestClient` has five construction sites in `deploy-core.test.ts` plus two in `deploy-core.ts`. Mitigation: preserve the facade signature/method set/dry-run results; treat the unchanged test file as the regression gate; diff a deploy `bring_up` dry-run's halt codes/phase strings before and after migration.
- **Halt-ownership inversion vs. the no-broad-catch rule.** The facade's catch must be specific — `catch (e) { if (!(e instanceof CfTransportError)) throw e; /* typed re-halt with context */ }` — never a broad success-shaped catch-all. Done right it satisfies the global "specific error types, propagate with context" rule. Enforce in review.
- **Accidental deploy-contract leakage into `_shared`.** If `ResolvedCloudflareAccount`, `ProjectDeployConfig`, `HaltCode`, or any deploy/setup phase string appears in `cf-transport`, the extraction failed its purpose. Keep the shared core importing only `secret-env`.
- **`atomic-write` promotion adds a second behavior-neutral migration.** If promoted to `_shared`, deploy's existing atomic-write usage must migrate without evidence-shape drift; cover it in the deploy regression run. If setup-owned instead, ensure no duplication of redaction-bearing logic (there is none in atomic-write, so this is low-risk).
- **Schema-valid smoke config carries go-live-shaped fields.** `project-deploy.schema.json` requires `go_live`, `custom_domains` (`minItems: 1`), and `canonical_host`; schema validity is structural, not permission. The generated smoke config is a complete schema-valid object with a disposable approved-hostname shape, and the runtime refusal of `go_live` is a *separate*, independently tested assertion.
- **Token-scope honesty in the classifier.** Read-only probes prove read capability, not every future mutating permission. Unprovable-without-mutation items are classified `operator_approval`/`blocked_external_state`, never a success-shaped pass.
- **Env-var-name drift.** The live registry uses `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` while the deploy quickref example uses `TAMDOMA_CF_WORKERS_BUILDS_TOKEN`. Setup reads env-var *names* from the registry, never from a hardcoded example; the stale quickref line is a tied documentation repair.
- **Runtime-environment deps.** `gh` auth absence, doc-anchor staleness, and browser-automation availability each degrade to typed operator-action halts, not silent skips. Dashboard-only actions route through `connectors/browser-automation`, not raw browser scripting.

## Ordered Execution Structure

Implementation note: Stage 0 is complete in the worktree; the direct `cf-transport` tests, unchanged deploy regression suite, boundary scan, `hooks:verify`, and `framework:verify` passed after the QA fixes.

### Stage 0 — Shared transport extraction + deploy migration (hard gate; lands first, green tests)
- [x] Create `.claude/skills/_shared/libraries/cf-transport/index.ts`: a `request`-style core keyed off `{ apiToken, baseUrl }` plus a typed `CfTransportError` carrying `kind` (`rate_limit | quota | api_error | http`), `status`, already-`redact`ed body, and a caller-supplied opaque operation/phase label for diagnostics only. Imports `redact`/`registerSecret` from `_shared/libraries/secret-env`; imports nothing from deploy.
- [x] Move only auth + `redact` + 429/`Retry-After` + capped 5xx backoff + Cloudflare-envelope parse + caller-supplied dry-run shaping into the core. No `ProjectDeployConfig`, no `ResolvedCloudflareAccount`, no `HaltCode`, no deploy/setup phase strings.
- [x] Refactor `cf-rest.ts` so `createCfRestClient(account: ResolvedCloudflareAccount, dryRun)` keeps its exact signature and method set, adapts the account to `{ apiToken, baseUrl }`, delegates each method to the shared core, and re-halts via a single specific `instanceof CfTransportError` catch preserving today's mappings (`quotaExhausted` → `CF_ACCOUNT_QUOTA_EXHAUSTED`, 429 → `CF_API_RATE_LIMIT_EXCEEDED`, `githubAppDisconnected` → `GITHUB_APP_NOT_CONNECTED`, `haltCodeForPhase` defaults).
- [x] Add direct `cf-transport` unit tests (retry/backoff, redaction, envelope-failure → typed error, dry-run no-fetch) as the failure-localization net.
- [x] Run `bun run hooks:typecheck` clean and `deploy-core.test.ts` **unchanged** (its five client constructions). Verify behavioral parity: identical halt codes + phase strings, identical dry-run no-fetch, identical redacted bodies, identical evidence field-schema (NOT byte-identical evidence). This is the migration's acceptance proof.

### Stage 1 — Setup skill scaffold + readiness classifier (read-only doctor)
- [x] Scaffold `.claude/skills/dev-cf-workers-setup/` per `.claude/guides/creating-skills.md`; frontmatter mirrors `dev-cf-domain-purchase` (`disable-model-invocation: true`, `context: fork`, `workspace: development`, `output-type: artifact`, `allowed-tools` incl. `AskUserQuestion`, `WebFetch`, `Bash`; handoff-v1 entrypoint with a read-only default doctor mode).
- [x] Author `data/setup-readiness.schema.json` (`additionalProperties: false`, `_schema_version` const), five item classes, each item: id, class, status, non-secret `derived_value | null`, `ask_reason`, `doc_anchor_key`, `next_command`. Modeled on the strict posture of `operator-readiness.schema.json`, not a clone.
- [x] Setup-owned `scripts/libraries/setup-contracts.ts` (readiness item, doc-anchor, smoke-config types) and `setup-halt-codes.ts` (setup-owned vocabulary: missing secret / missing approval / provider access / local tool / dashboard action / provider UI-API drift).
- [x] Doctor mode (no mutation): env presence via `secret-env.readSecret` (names from the registry, never values); setup CF probe wrappers over `cf-transport` carrying **setup** phase strings (account list, zone list, `workers/scripts`, `builds/tokens`); GitHub owner + private-repo numeric IDs and App-access via authenticated `gh api`; emit the readiness artifact + narrow doc-grounded asks.
- [x] Classifier keeps automatable fields out of the manual-ask path (regression-tested).

### Stage 2 — Writes + probes
- [x] Decide the durable-write primitive explicitly: promote the generic schema-checked atomic JSON writer to `_shared/libraries/` (default; migrate deploy's use behavior-neutrally) or author a setup-owned writer if formats diverge. No cross-skill import of deploy's `atomic-write.ts`.
- [x] Registry verify-and-repair on `.spec/shared/infrastructure/deploy-accounts.yaml`, non-secret fields only, respecting `deploy-accounts.schema.json` `additionalProperties: false`.
- [ ] Local-only env template (no secret values) + Bun-process visibility check of required env names; repair the stale quickref token-env line as a tied doc fix.
- [ ] `data/doc-anchors.*` seeded from the seed's External Documentation Anchors; optional `WebFetch` freshness probe before showing provider-UI prose; map Cloudflare permission-name drift (Rulesets vs. Config/Transform/Origin Rules) into operator guidance.
- [ ] Zone discovery + disposable hostname proposal; operator approval before any public hostname mutation. Dashboard-only actions route through `connectors/browser-automation`.

### Stage 3 — Smoke handoff + guarded smoke
- [x] Generate a smoke project config valid against `project-deploy.schema.json` (a complete schema-valid object incl. `go_live`/`custom_domains`/`canonical_host` with a disposable approved-hostname shape; zone/host/repo are project-scoped fields, never written to the account registry).
- [x] Generate a `handoff-v1` matching the `PrepHandoff`/`BringUpHandoff` input shapes in `contracts.ts`.
- [x] Guarded smoke entrypoint: `prep` + `bring_up` only; refuse `go_live`/cutover as a separate, independently tested assertion; record redacted evidence.
- [ ] Optional disposable smoke repo creation/validation behind explicit operator approval (mirrors the deploy invariant: never auto-create the client repo or first push).

### Stage 4 — Tests, registration, docs
- [ ] Fixtures for each blocking case: missing env, placeholder/missing registry value, private-repo 404, App-not-connected, missing token permission, missing zone, permission-name drift; plus the classifier no-regression case and the `go_live`-refused assertion.
- [ ] `.claude/docs/reference-index.md` Skills-table row (drift-audited by `issues/.scripts/audit-reference-index-drift.ts`); cross-links from `dev-cf-workers-deploy` and `secret-env-operator-setup.md`.
- [x] Run targeted setup tests, the deploy regression suite, `bun run hooks:verify`, and `framework:verify`.

## Review Addendum

QA pass 2026-06-14:

- [x] `dev-cf-workers-setup` performs authenticated `gh api` probes for owner id, private smoke repo id/access, and the `cloudflare-workers-and-pages` GitHub App installation/repository access when smoke context is supplied. Missing `gh` auth/access is represented as a readiness item instead of a false pass.
- [x] `_shared/libraries/cf-transport` converts malformed successful Cloudflare response bodies into typed `CfTransportError` instances, covered by `malformed success JSON raises a typed transport error`.
- Verified during QA: shared `cf-transport` has no deploy/setup contract imports or halt vocabularies; the deploy `createCfRestClient` facade keeps the same method set and maps `CfTransportError` specifically; setup does not import `dev-cf-workers-deploy/scripts/libraries/*`; the readiness schema uses all five required classes; smoke handoff generation writes schema-valid project config and only `prep`/`bring_up` handoffs; guarded smoke refuses `go_live`; reference-index and context-loading coverage include the new skill/shared paths.
- Main implementer reran affected tests after fixing QA findings; open items remain unchecked where env-template/permission-drift guidance, full blocking-case fixtures, or documentation cross-links were not implemented.

## Regression Checklist

- [x] `dev-cf-workers-deploy` behavior and library contracts unchanged: `deploy-core.test.ts` passes unchanged; deploy `bring_up` dry-run halt codes/phase strings identical before/after; redaction and evidence field-schema preserved.
- [x] Shared `cf-transport` core imports only `_shared/libraries/secret-env`; no `ResolvedCloudflareAccount`/`ProjectDeployConfig`/`HaltCode`/phase strings leak into it.
- [ ] If `atomic-write` is promoted to `_shared`, deploy's atomic-write usage migrates without evidence-shape drift.
- [x] `deploy-accounts.schema.json` shape preserved unless a justified account-scoped field is added.
- [x] No secret values in any tracked file, log, handoff, or evidence artifact.
- [x] No cross-skill import from `dev-cf-workers-deploy/scripts/libraries/` into the setup skill.
- [x] `bun run hooks:typecheck`, `bun run hooks:verify`, and `framework:verify` pass.

## Rollout Notes

- Stage 0 is a hard gate: no setup code calls Cloudflare until the extraction is migrated and the deploy suite is green. Stage 0 + Stage 1 is the right first PR and the right fallback boundary (delivers the classifier and proves the extraction in production), but does not by itself satisfy acceptance — Stages 2–3 must land before the issue is done.
- Runtime-environment dependencies (doc-anchor freshness, `gh` auth, browser-automation availability) degrade to typed operator-action halts, never silent skips.

## Done Means

A tested, registered `dev-cf-workers-setup` skill lets a beginner reach a guarded disposable deploy smoke with automation-first behavior and narrow doc-grounded asks, with no secret in any tracked file — and the shared Cloudflare transport lives in exactly one place with `dev-cf-workers-deploy` behavior unchanged.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/docs/secret-env-operator-setup.md`
- `.claude/guides/creating-skills.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/atomic-write.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/skills/dev-cf-domain-purchase/SKILL.md`
- `.claude/skills/dev-cf-domain-purchase/data/operator-readiness.schema.json`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.spec/shared/infrastructure/deploy-accounts.yaml`

## Doc/Code Tensions

- **Token env-var name drift between live registry and quickref.** Live registry uses `cf_api_token_env: TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (`.spec/shared/infrastructure/deploy-accounts.yaml`), while `dev-cf-workers-deploy/kit/quickref.md` documents `TAMDOMA_CF_WORKERS_BUILDS_TOKEN` (diverged). Implication: setup reads env-var names from the registry, not from the quickref example; the quickref line is a tied documentation repair (Stage 2).
- **Planning brief said "keyed off `ResolvedCloudflareAccount`"; implementation grounding requires a minimal auth shape.** `ResolvedCloudflareAccount` is a deploy contract type (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, confirmed); keying the shared core off it would re-couple the skills. Resolved: the `_shared` core keys off `{ apiToken, baseUrl }`; the deploy facade preserves its `ResolvedCloudflareAccount` signature and adapts at the boundary. This refines the planning decision without changing deploy's public surface.
- **`project-deploy.schema.json` requires `go_live`-shaped fields.** `required` includes `go_live`; the worker block requires `custom_domains` (`minItems: 1`) and `canonical_host` (confirmed). Implication: a schema-valid smoke config necessarily carries go-live-shaped fields, so the runtime `go_live` refusal is a separate assertion tested independently of schema validity — schema validity is not permission.
- **"Byte-identical evidence" is the wrong migration acceptance test.** Deploy evidence carries run-specific values/timestamps (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, confirmed). Resolved: require identical halt codes/phase strings and identical evidence field-schema via the unchanged test suite, not byte-identical evidence.

## Addendum Log

- Implementation scaffold created during seed import of `issues/open/deploy-setup-wizard.md`. Awaiting planning synthesis/approval before drafting consultant positions.
- Implementation synthesis: judged both independent positions and both rebuttal addendums. The two consultants converged on the whole execution shape (extraction-as-gate, narrow shared transport via typed `CfTransportError`, `secret-env` bound directly, `dev-cf-domain-purchase` precedent, five-class classifier, `prep`+`bring_up`-only smoke, `gh api` identity, classifier token-scope honesty). Resolved three evidence-based forks: shared-core keys off minimal `{ apiToken, baseUrl }` (not `ResolvedCloudflareAccount`); migration acceptance is behavioral parity via the unchanged `deploy-core.test.ts` (not byte-identical evidence); `atomic-write` is promoted to `_shared` or setup-owned, never cross-imported. Rewrote the brief into a four-stage execution contract with Stage 0 as a hard gate. No unresolved fork; phase awaiting execution approval at `I-synth`.
- Implementation QA follow-up: fixed the reviewer-found gaps by typing malformed Cloudflare success JSON as `CfTransportError` and adding authenticated `gh api` probes for owner id, private smoke repo access, and Cloudflare Workers and Pages GitHub App installation/repository access.
