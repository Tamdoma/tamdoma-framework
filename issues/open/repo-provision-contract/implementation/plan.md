# Implementation Brief

Issue root: `issues/open/repo-provision-contract/`
Imported seed: `issues/repo-provision-contract.md`
Inherited decision: `planning/plan.md` (A1 + B1, approved)

## Inherited Intent Snapshot

- **Requested change:** Make the Cloudflare Workers deploy lane provision the GitHub repository itself — resolve an existing repo's REST numeric id, create the repo only when it is genuinely absent, then push the production branch — using a GitHub API credential resolved by env-var **name** from `.env`, exactly as the lane already resolves Cloudflare credentials. Keep the manual path working when no GitHub credential is configured.
- **Execution outcome sought:** A credentialed deploy run flows from "I have a built site" to "Worker + Workers Builds wired" with no manual operator round-trip to create a repo or copy a numeric `repo_id` out of GitHub by hand.
- **Why this implementation matters now:** The lane automates the whole Cloudflare side from `.env`-named credentials but stops at the GitHub boundary: an invariant forbids repo creation/push, and `prep` requires an operator-resolved numeric `repo_id` that, for private repos, cannot even be *read* without an authenticated GitHub credential the registry has no field for. Landing-pages Phase 21 hit this gate.
- **Constraints and exclusions:** GitHub token is opt-in automation, never a new hard requirement. The token is resolved only by env-var name and must be redacted everywhere (registry, artifacts, deploy logs, error bodies, git remote URLs). Secret transport stays operator-owned (`.env`, CI secrets, keychains). The Cloudflare GitHub App install/authorization stays a one-time operator dashboard consent, explicitly out of automation scope. Satellite/pitch direct-upload lanes excluded. One-off remediation of the workspace that exposed this excluded.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation execution begins only after this synthesized implementation plan is approved (`I-synth` → `I-ready`).

## Implementation Scope

Execute the approved A1 + B1 decision as a **deploy-owned provisioning primitive with setup-owned orchestration**, in two internally coherent slices that share one final module shape and one set of API names.

In scope:

- Registry schema + types: optional `github_token_env` (env-var name only).
- A deploy-owned GitHub REST client (`scripts/libraries/github-rest.ts`) and a deploy-owned provisioning orchestrator (`scripts/libraries/repo-provision.ts`, exporting `provisionRepository`).
- Token resolution through the existing `readSecret`/`registerSecret`/`redact` path; present-but-unset reuses the existing `MISSING_ENV` halt.
- GitHub repo-operation halt codes (resolve/create/push), kept distinct from the Cloudflare GitHub App halt set.
- A new **production (non-smoke) setup action** that calls `provisionRepository` in-process and writes the resolved numeric `repo_id` into a real (`dry_run: false`) prep handoff before `prep` runs.
- The three-state readiness ladder in setup, the gh-api-vs-REST authority seam, the discriminated create policy, and the conditional deploy invariant rewrite.
- `secret-env-operator-setup.md` + quickref docs.
- Tests extended in the two existing test files.

## Non-Goals

- Do not make the GitHub credential mandatory; the token-absent manual create-and-push path must keep working end to end.
- Do not automate the Cloudflare GitHub App grant.
- Do not put a GitHub token *value* anywhere — only an env-var name in the registry.
- Do not relax `project-deploy.schema.json` `repo.required`/`repo.id` (B1: registry-only schema add).
- Do not add network or env resolution into `prep`; `runPrep` stays network-free.
- Do not broaden the connector into general GitHub repo management (settings, collaborators, branch protection). It resolves id, optionally creates, and pushes the production branch — nothing more.
- Do not create a `subroutines/connectors/repo-provision/` dispatch leaf (see Decision: Module Placement).

## Deliverables

1. Optional `github_token_env` in `deploy-accounts.schema.json` (+ sample registry) and the matching optional field on `contracts.ts:DeployAccount`, `setup-contracts.ts:DeployAccountInput`/`DeployAccount`.
2. `scripts/libraries/github-rest.ts` — GitHub REST client (numeric-id resolve, create, redaction, dry-run, retry-with-context), mirroring the *discipline* of `cf-rest.ts` but **not** reusing `requestCf`.
3. `scripts/libraries/repo-provision.ts` — `provisionRepository(input) -> { repo_id, created, pushed }`, owning the discriminated absence policy and the GitHub-token failure boundary.
4. GitHub repo-operation halt codes (`GITHUB_REPO_RESOLVE_FAILED`, `GITHUB_REPO_CREATE_FAILED`, `GITHUB_PUSH_FAILED`) in **both** `halt-codes.ts` and the `deploy-error.schema.json` enum. **No `GITHUB_TOKEN_MISSING`** — present-but-unset reuses `MISSING_ENV`.
5. A new production setup action (recommended name `provision_handoff`) that calls `provisionRepository` and emits a real (`dry_run: false`) prep handoff carrying the resolved `repo_id`.
6. Three-state readiness ladder in setup readiness output; conditional deploy invariant rewrite; `SKILL.md` inputs/table updates.
7. Updated `secret-env-operator-setup.md` + quickref (env-var name, token scopes per branch, redaction guarantee, Cloudflare App grant recorded as the remaining manual boundary).
8. Tests extended in `dev-cf-workers-deploy/test/deploy-core.test.ts` and `dev-cf-workers-setup/test/setup-core.test.ts`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. One deploy-owned GitHub client + one orchestrator; one new setup action; one discrimination home for the absence policy; reuse `MISSING_ENV` and `readSecret`/`redact` rather than parallel primitives.

## Judge Synthesis (implementation)

Both consultants wrote independent positions and one rebuttal each, grounded in the live lane. They converged on every load-bearing axis. One residual fork existed and is resolved here on host-codebase evidence; no user decision remains.

### Convergence (no fork)

A1 + B1; a new `github-rest.ts` for GitHub REST only (not `requestCf`); REST numeric `.id`, never the GraphQL node id; `readSecret`/`registerSecret`/`redact` reuse; optional `github_token_env` with `repo.id` kept required (registry-only schema change); the three-state readiness ladder; the gh-api-vs-REST authority seam; the discriminated `resolve-only`/`create-then-read-id` policy; GitHub-token halts kept separate from the Cloudflare-App `BUILDS_CONNECTION_FAILED` set; an in-process deploy-owned library imported by the setup producer (not a spawned entrypoint); the resolve-only first slice using the final module shape; and the named test seams. Both positions independently reached the **`MISSING_ENV` reuse** and independently dropped the planning checklist's example `GITHUB_TOKEN_MISSING` — two files written without reading each other agreeing on that DRY refinement, so synthesis drops `GITHUB_TOKEN_MISSING`.

Both also converged on the **production prep-handoff producer**: Claude's independent grounding pressed that the only existing producer (`runSmokeHandoff`, `setup-core.ts:541`) writes `dry_run: true` handoffs gated to a single approved smoke hostname, so it cannot be the live-provisioning path; Codex's rebuttal accepted this and agreed the plan must name a non-smoke production action (the current setup action union is only `doctor | repair_registry | smoke_handoff | guarded_smoke`). This is now a settled deliverable, not an open fork.

### Resolved fork — Module placement of the provisioning "connector" → **scripts/-resident, no dispatch leaf**

The planning brief named `connectors/repo-provision` ("or equivalent"). The implementation consult resolves the concrete placement against the live convention:

- `subroutines/connectors/<name>/` **is** a real directory (Claude conceded its earlier "no connectors dir" claim was wrong). But each connector `index.ts` is a **thin phase alias** — `builds-wiring/index.ts` and `worker-establish/index.ts` are `export { runBringUp as run }`, `zone-resolve/index.ts` is `export { runGoLive as run }` — and SKILL.md:178 states the leaves "are phase aliases by design" while "production deployment stays owned by `scripts/deploy-core.ts`." The `connectors/<name>` strings in `cf-rest.ts`/`deploy-core.ts` are **halt phase-label** strings matched to those dispatch leaves; connectors are dispatched as `handoff.subroutines` targets (SKILL.md:131-147).
- `repo-provision` is **not** a deploy phase and is **not** dispatched through the deploy `handoff.subroutines` mechanism — under A1 it runs in-process inside the setup handoff producer, upstream of `prep`. Creating a `subroutines/connectors/repo-provision/index.ts` leaf would falsely register it as a deploy-dispatchable phase alias, diverging from every sibling leaf's contract.
- **Decision:** the executable logic lives in `scripts/libraries/github-rest.ts` + `scripts/libraries/repo-provision.ts` (both consultants agree the logic belongs in `scripts/`). The provisioning step is referenced as a halt/evidence **phase-label string** `provision/repo-provision` — `provision/...` rather than `connectors/...` to signal it is not a member of the bring-up/go-live connector dispatch family. No new `subroutines/connectors/` directory or `.md` dispatch sidecar is created. This is Codex's rebuttal placement, with Claude's directory-existence correction folded in: the directory is real, but its leaves are phase-alias dispatch targets, which repo-provision is not.

### Resolved seam — One discrimination home

Token resolution distinguishes only **field absent** (manual path: no resolution, no halt) vs **field present** (resolve the token; present-but-unset → `MISSING_ENV`, matching the Cloudflare env fields). The `resolve-only`/`create-then-read-id` create-policy discrimination lives **only** at the `provisionRepository` input — not duplicated into the token resolver. This keeps one discrimination home and avoids a second parallel policy point.

## Risks

- **No production prep-handoff producer exists today (highest risk).** `runSmokeHandoff` (`setup-core.ts:541`) writes `dry_run: true` (`:576`, `:588`) and is gated to a single approved smoke hostname (`:546`). Wiring `provisionRepository` into that path would fire live repo creation/push during disposable dry-run smokes. Mitigation: add a distinct non-smoke setup action (`provision_handoff`) that emits a real handoff; do not mutate the smoke path. The deploy invariant must be worded to authorize *any* deploy-owned-connector caller so this producer is covered without a second invariant rewrite.
- **Token leakage.** The push path embeds the token in `https://x-access-token:<token>@github.com/...`. Register the token via `readSecret` (which calls `registerSecret`), and pass every spawned stdout/stderr and every REST error body through `redact` before it reaches a log, evidence file, or halt body — as `cf-rest.ts:202-203` already does for Cloudflare error bodies.
- **No git primitive in the lane.** Push needs `Bun.spawn(["git", ...])` using the existing spawn discipline (`setup-core.ts:110-120`, `:604-610`). `--force` must never appear; a diverged remote is `GITHUB_PUSH_FAILED`, not a force-push.
- **Two-place halt-code sync.** Omitting the `deploy-error.schema.json` enum entry makes `writeFailure` throw a schema-validation error *while writing the error file* (`deploy-core.ts:70-81`). Add codes to both files in the same edit; a regression test asserts the enum equals `HALT_CODES`.
- **Misclassifying a Cloudflare-App gap as "repo absent."** A selected-repositories App gap surfaces as setup's `github_app_installation` `operator_dashboard_action` (`setup-core.ts:338-346`) and at deploy as `BUILDS_CONNECTION_FAILED`/`GITHUB_APP_NOT_CONNECTED` in `bring_up` (`cf-rest.ts:55,58`). The new resolve-404 must be scoped strictly to `GET /repos` returning 404 and must not interpret any Cloudflare-side signal.
- **Org-vs-user create endpoint.** `createRepo` differs for an org owner (`/orgs/{org}/repos`) vs a user (`/user/repos`), with different required scopes. Keep create behind the explicit greenfield policy so this only matters on the rare branch.
- **Numeric vs GraphQL id.** `gh repo view --json id` returns the GraphQL node id (`R_kgDO...`); `repo.id` needs the REST numeric `.id` from `GET /repos/{owner}/{repo}`. A regression test must assert `repo.id` is never an `R_kgDO...` value.

## Ordered Execution Structure

### Increment 1 — Resolve-only (read-only on GitHub: one authenticated `GET`)

Covers the common field case: an existing (incl. private) repo whose REST numeric id cannot be read unauthenticated. Lands the final field names and module shape so Increment 2 is an extension, not a second path.

**Workstream 1 — Credential surface**
- [x] Add optional `github_token_env` (string, env-var name) to `deploy-accounts.schema.json`; keep `additionalProperties: false`.
- [x] Add `github_token_env?: string` to `contracts.ts:DeployAccount`, `setup-contracts.ts:DeployAccountInput`, and `setup-contracts.ts:DeployAccount`; update the sample/live `deploy-accounts.yaml`.
- [x] Resolve the token via `readSecret` (registers it for `redact`). Field absent → no resolution, no halt (manual path). Field present but env unset → `MISSING_ENV` (reuse; do **not** add `GITHUB_TOKEN_MISSING`). One discrimination home: the token resolver carries only present/absent + resolved value.

**Workstream 2 — GitHub REST client + orchestrator (resolve path)**
- [x] `scripts/libraries/github-rest.ts`: `createGithubRestClient(token, dryRun)` mirroring `cf-rest.ts` discipline (per-method `dryRunResult`, `redact` on every error body, retry-with-context, `provision/repo-provision` halt phase). Do **not** reuse `requestCf` (it is hardwired to the Cloudflare envelope, Bearer auth, and quota strings — `cf-transport/index.ts:64-111`).
- [x] `resolveRepoId(owner, name)` → `GET /repos/{owner}/{repo}`, return `String(.id)` (REST numeric id only, never the GraphQL node id). Use `X-GitHub-Api-Version`.
- [x] `scripts/libraries/repo-provision.ts`: `provisionRepository(input) -> { repo_id, created, pushed }`, owning the discriminated absence policy (default `resolve-only`: halt on 404). Increment 1 returns `created: false, pushed: false`.
- [x] Add `GITHUB_REPO_RESOLVE_FAILED` (non-404 resolve failure, or 404 under `resolve-only`) to **both** `halt-codes.ts:HALT_CODES` and `deploy-error.schema.json` enum.

**Workstream 3 — Invariant + contract wording (Forks A/B)**
- [x] Revise the `dev-cf-workers-deploy` invariant to a conditional boundary: "resolves/creates/pushes the repository only through the deploy-owned connector when `github_token_env` is configured; otherwise never," worded to authorize **any** deploy-owned-connector caller (setup is the first/default caller).
- [x] Keep `repo.id`/`repo.required` and `PrepHandoff.repo_id`/`SmokeProjectInput.repo_id` required (B1). Update `SKILL.md` inputs/table to match.

**Workstream 4 — Setup wiring (A1, resolve)**
- [x] Add the production setup action (recommended `provision_handoff`) to the setup action union (currently `doctor | repair_registry | smoke_handoff | guarded_smoke`). It calls `provisionRepository` in-process and writes the resolved `repo_id` into a real (`dry_run: false`) prep handoff before `prep`. When `github_token_env` is unset, it skips provisioning and preserves today's operator-supplied-`repo_id` path verbatim.
- [x] Add the three-state readiness item keyed on `account.github_token_env`: resolves → `automated`; present-but-unset → `operator_secret`; field absent → an emitted `operator_dashboard_action` manual repo-provision item (never silently omitted). Model the secret states on `secretItem` (`setup-core.ts:169`) and the dashboard shape on `:338-346`.
- [x] Leave the `github_app_installation` item untouched (Cloudflare-App grant, separate `operator_dashboard_action`).
- [x] Validate the readiness artifact still conforms to `data/setup-readiness.schema.json`.

**Workstream 5 — Docs + secret hygiene**
- [x] `secret-env-operator-setup.md`: document `github_token_env`, scopes (read for resolve), and the redaction guarantee; correct any `{ secret_env }` wording (the deploy lane uses `env-resolver`/`secret-env`). Update `dev-cf-workers-setup/kit/quickref.md`.
- [x] Record the Cloudflare GitHub App grant as the remaining explicit manual boundary.

**Workstream 6 — Verification (Increment 1)**
- [x] Token present + existing private repo → resolves numeric id, no create, no manual step.
- [x] Token absent → manual path works end to end; no forced credential, no halt from the new field.
- [x] Present-but-unset → `MISSING_ENV` in deploy resolution + `operator_secret` in setup readiness.
- [x] Redaction test: token never in stdout/stderr/REST error bodies/artifacts (extend existing redaction tests).
- [x] GraphQL-vs-REST id regression: `repo.id` is never an `R_kgDO...` node id.
- [x] Enum-sync test: `deploy-error.schema.json` error_code enum equals `HALT_CODES`.
- [x] Three-state readiness ladder asserted; generated handoff carries connector-produced `repo_id`.

### Increment 2 — Create + push (extends the same library)

**Workstream 7 — Create + push**
- [x] `github-rest.ts createRepo(owner, name, visibility)` → org-vs-user endpoint by owner type; only on authenticated 404 **and** explicit greenfield policy; read back numeric id.
- [x] `github-rest.ts pushProductionBranch(owner, name, branch, projectRoot)` via `Bun.spawn(["git", ...])`; token-auth remote; never `--force`/`--force-with-lease`; `redact` all spawned output before logging. `branch` is the configured production branch from the deploy config; the local tip is `projectRoot`'s current branch HEAD.
- [x] **Unpushed detection (existing-repo push state machine).** Before pushing, read the remote production-branch tip with `git ls-remote --heads <auth-remote> <branch>` and classify against local HEAD with `git merge-base --is-ancestor`:
  - Remote branch **absent** (empty `ls-remote`) → push (initial push); `pushed: true`.
  - Remote tip **equals** local HEAD → already current; **no push**; `pushed: false`.
  - Remote tip is a **strict ancestor** of local HEAD (`--is-ancestor <remote-tip> HEAD` succeeds, tips differ) → fast-forward push; `pushed: true`.
  - Remote tip is **not** an ancestor of local HEAD (diverged) → halt `GITHUB_PUSH_FAILED`; never force. Existing remote content is never overwritten.
  - This makes the push idempotent: a repo that already exists and is already current returns `{ created: false, pushed: false }` and re-running the producer is a safe no-op on the GitHub side.
- [x] `provisionRepository` greenfield policy enables `create-then-read-id`; returns `created`/`pushed` accurately per the state machine above (a freshly created repo takes the remote-absent → initial-push branch).
- [x] Add `GITHUB_REPO_CREATE_FAILED` and `GITHUB_PUSH_FAILED` to **both** `halt-codes.ts` and `deploy-error.schema.json`.
- [x] Verification: token present + absent repo → creates, reads id, initial-pushes production branch (`created:true, pushed:true`); token present + existing repo, already current → resolves id, **no push** (`created:false, pushed:false`), re-run is a safe no-op; token present + existing repo, local strictly ahead → fast-forward push (`pushed:true`); create stays behind the greenfield policy (a typo'd `repo_name` cannot silently create); diverged remote → `GITHUB_PUSH_FAILED` (no force-push), remote content untouched.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-15
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: I-ready in control root; review outcome targets C-fix
- Merge readiness: not yet merge-ready
- Summary: Implementation covers the registry field, deploy-owned GitHub client/orchestrator, separate production handoff path, halt-code sync, docs, and targeted tests. One contract gap remains: setup always selects create-on-404 for token-backed provision handoffs instead of requiring an explicit greenfield policy, so typo protection is not met.

#### Fix Checklist
- [x] Restore the explicit greenfield-policy boundary for live creation.
  - [x] `provision_handoff` must not silently create an absent repo just because `github_token_env` is configured and `repo_visibility` exists.
  - [x] Add or route an explicit create policy/approval input, or default token-backed production provisioning to resolve-only until that policy is present.
  - [x] Add a regression proving a typo'd/absent repo name cannot create a repository without the explicit greenfield signal.
- [x] Close remaining verification gaps before merge.
  - [x] Add the missing local-strictly-ahead fast-forward push test (`pushed:true`).
  - [x] Add spawned git stdout/stderr redaction coverage for token-bearing output, not only REST error bodies/artifacts.
- [ ] Reconcile lifecycle bookkeeping after fixes: control-root state was still `I-ready` at review time, while the review result requires the normal checking state.

## Regression Checklist

- [x] Token-absent manual create-and-push path unchanged end to end (first-class regression).
- [x] `prep` remains network-free and env-free; no provisioning runs inside `runPrep` or the dry-run smoke path.
- [x] `project-deploy.schema.json` `repo.required`/`repo.id` unchanged; `PrepHandoff.repo_id`/`SmokeProjectInput.repo_id` still required strings.
- [x] Cloudflare credential surface, Workers Builds wiring, and go-live durability unchanged beyond what provisioning requires.
- [x] `github_app_installation` readiness item and `BUILDS_CONNECTION_FAILED`/`GITHUB_APP_NOT_CONNECTED` paths untouched and never conflated with GitHub-token halts.
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` pass; `bun run validators:verify-secret-env` passes; deploy-core and setup-core tests updated and green.

## Rollout Notes

- Ship Increment 1 first (registry field + resolve + readiness/handoff wiring + docs + tests). It fixes the common private-repo id-read gate while deferring create/push to Increment 2, which extends the same library and field names. Increment 2 adds only the mutation methods, their halts, and mutation tests.
- The simpler-still fallback (Increment 1 only) is a valid shippable state if create/push must be deferred; the connector API is preserved so Increment 2 is purely additive.

## Done Means

A credentialed deploy lane provisions its GitHub repository (resolve-first, create-when-absent, push production branch) from an `.env`-named, redacted token with no manual round-trip, while the token-absent manual path is untouched — and the registry schema, deploy invariant, setup readiness model (three-state ladder + new production `provision_handoff` action), and operator secret-env doc all describe the same moved automation boundary. The provisioning logic lives in `scripts/libraries/github-rest.ts` + `scripts/libraries/repo-provision.ts` with `provision/repo-provision` as its halt phase label; no `subroutines/connectors/repo-provision/` dispatch leaf is created.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/builds-wiring/index.ts`
- `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/worker-establish/index.ts`
- `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/zone-resolve/index.ts`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-workers-setup/SKILL.md`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts`
- `.claude/skills/dev-cf-workers-setup/data/setup-readiness.schema.json`
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`
- `.claude/skills/dev-cf-workers-setup/kit/quickref.md`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/skills/_shared/libraries/cf-transport/index.ts`
- `.claude/docs/secret-env-operator-setup.md`

## Doc/Code Tensions

- **`connectors/repo-provision` resolves to scripts/-resident, not a dispatch leaf.** The approved planning brief named `connectors/repo-provision` "or equivalent." The live convention (`subroutines/connectors/builds-wiring/index.ts` = `export { runBringUp as run }`; SKILL.md:178 "the `index.ts` leaves are phase aliases by design ... Production deployment stays owned by `scripts/deploy-core.ts`") shows connector leaves are `handoff.subroutines` dispatch targets aliasing deploy phases. `repo-provision` is a setup-time, in-process, non-phase step, so it materializes as `scripts/libraries/github-rest.ts` + `scripts/libraries/repo-provision.ts` with `provision/repo-provision` as the halt phase label, and no dispatch leaf. (diverged from the literal "connector subroutine" reading; matches the "or equivalent" allowance)
- **`MISSING_ENV` reuse over `GITHUB_TOKEN_MISSING`.** The planning checklist listed `GITHUB_TOKEN_MISSING` as an example halt. The live secret boundary already maps a present-but-unset env var to `MISSING_ENV` (`readSecret` → `!ok` → `MISSING_ENV`, as the Cloudflare fields do via `env-resolver.ts:10-12`). Both implementation consultants independently dropped `GITHUB_TOKEN_MISSING`; synthesis adds only GitHub repo-operation halts. (diverged from the planning example; DRY-corrected)
- **No production prep-handoff producer exists.** `runSmokeHandoff` (`setup-core.ts:541`) writes `dry_run: true` (`:576`, `:588`) gated to an approved smoke hostname (`:546`); the setup action union is `doctor | repair_registry | smoke_handoff | guarded_smoke`. A new non-smoke `provision_handoff` action is required as the A1 caller of `provisionRepository`. (confirmed gap; new deliverable)
- **`requestCf` is not reusable for GitHub.** `cf-transport/index.ts:64-111` is hardwired to the Cloudflare envelope (`success`/`result`/`errors`), `Authorization: Bearer`, and Cloudflare quota strings. The GitHub client reuses the discipline (token input, dry-run, retry-with-context, `redact`) but not the body. (confirmed)
- **`subroutines/connectors/` directory exists.** Confirmed: `builds-wiring/`, `worker-establish/`, `zone-resolve/`, `custom-domain-attach/`, `canonical-redirect/`, each `<name>/index.ts` (thin re-export) + `<name>.md`. (confirmed — corrects an earlier independent-position assertion that no such directory existed)

## Addendum Log

- 2026-06-15: Placeholder scaffold created during import. Implementation planning gated behind planning approval.
- 2026-06-15: Implementation synthesis. Both implementation consultants converged across independent positions and one rebuttal round each; the single residual fork (provisioning-connector module placement) resolved on live evidence (SKILL.md:178 — connector `index.ts` leaves are phase-alias dispatch targets; `repo-provision` is a non-phase setup-time step) to a scripts/-resident `github-rest.ts` + `repo-provision.ts` with `provision/repo-provision` as the halt phase label and no dispatch leaf. Dropped the planning example `GITHUB_TOKEN_MISSING` in favor of `MISSING_ENV` reuse (both consultants reached this independently). Added the new production `provision_handoff` setup action as the A1 caller (the only existing producer, `runSmokeHandoff`, is `dry_run: true` smoke-only). Rewrote `implementation/plan.md` into the two-increment execution contract. Decision finalized; `I-synth` retained pending operator approval to begin execution.
- 2026-06-15: Operator-requested tightening of the existing-repo push seam in Workstream 7 — spelled out the unpushed-detection state machine (remote-absent → initial push; equal → no-op `pushed:false`; strict-ancestor → fast-forward; diverged → `GITHUB_PUSH_FAILED`, never force) so an already-existing, already-current repo is an idempotent no-op and existing remote content is never overwritten. Operator approved the implementation plan; transitioned `I-synth` → `I-ready` for execution.
- 2026-06-15: Review - Codex / GPT-5 Codex. QA checked the implementation against the plan, inspected the provisioning and setup surfaces, and reran `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`, and `bun run hooks:typecheck`. Result: not merge-ready. Required repair is to restore the explicit greenfield-policy boundary for repo creation; setup currently passes `create-then-read-id` whenever `github_token_env` is configured, so a typo'd absent `repo_name` can create a repo instead of halting. Additional verification gaps remain for the fast-forward push branch and spawned git output redaction. Control-root lifecycle state was still `I-ready` during review.
- 2026-06-15: Repair pass after QA. Added explicit `repo_create_policy: create-then-read-id` gating for production repo creation, defaulted token-backed `provision_handoff` to resolve-only, added no-silent-create, fast-forward push, and spawned git redaction regressions, and reran focused suites.
