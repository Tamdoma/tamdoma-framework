# Position

This is Claude's initial independent implementation position for the approved planning decision (A1 + B1). It does not read Codex's position; the rebuttal round follows.

The approved planning brief settles *what* and *where* at the contract level: optional `github_token_env`, one deploy-owned `github-rest.ts` + provisioning connector, resolve-first/create-on-absence/push, setup as first caller, `repo.id` stays required, three-state readiness ladder, gh-api-vs-REST seam, discriminated create policy, GitHub-token-vs-Cloudflare-App failure separation. My job here is the *how*: the exact module placement, the call seam, the transport shape, and the sequencing — grounded in the live lane.

Reading the live lane sharpens four execution-grade facts the planning brief left at "or equivalent":

1. **There is no `connectors/` directory.** "connectors/builds-wiring", "connectors/worker-establish" are *phase-string labels* passed to `halt(...)`, not files (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:45-50`, `deploy-core.ts:268`). The lane's real shape is `scripts/libraries/*.ts` for clients/helpers and `scripts/run-*.ts` for entrypoints (`run-prep.ts`, `run-bring-up.ts`, `run-go-live.ts`). So the planning brief's `connectors/repo-provision` must materialize as a **library module + an orchestrator function**, with `provision/...` used only as halt *phase* strings — not as a new directory.

2. **The repo id is needed at handoff-*generation* time, not at deploy time.** Setup's `runSmokeHandoff` writes `repo_id` *into* the prep handoff and the project config before any deploy script runs (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:554-579`); prep merely copies it forward (`deploy-core.ts:94-101`). So the connector must run **in-process inside the handoff producer**, returning the numeric id so it can be written into the handoff — not as a separate spawned deploy step whose evidence is read back.

3. **`requestCf` cannot be the GitHub transport.** It is hardwired to the Cloudflare envelope (`success`/`result`/`errors`), `Authorization: Bearer`, and Cloudflare quota strings (`.claude/skills/_shared/libraries/cf-transport/index.ts:64-111`). GitHub REST returns the bare resource, uses `404` for genuine absence and `401/403` for auth, and needs `X-GitHub-Api-Version`. The GitHub REST client is therefore a **genuinely absent primitive** — it must reuse the *discipline* (`registerSecret`/`redact`, retry-with-context, dry-run short-circuit) but not the `requestCf` body.

4. **Setup already reads the numeric `.id` read-only via `gh api`.** `githubRepoItems` does `gh api repos/{owner}/{repo}` → `String(repo.value.id)` under ambient `gh` auth (`setup-core.ts:280-291`). That is exactly the gh-api-vs-REST seam from planning, already live: ambient `gh` for *readiness probing*, and the new token-backed `github-rest.ts` for *deploy-contract outputs*. It also confirms the field is the REST numeric `.id` (a `number`, string-cast), never the GraphQL node id.

# Recommended Direction

**Deploy-owned library, imported in-process by setup — not a spawned entrypoint.**

### Module placement

- New `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` — the GitHub REST client, mirroring the *shape* of `cf-rest.ts` (a `createGithubRestClient(token, dryRun)` factory returning typed methods, each with a `dryRunResult`, each routing failures through `halt(...)` with a `provision/...` phase label). Methods: `resolveRepoId(owner, name): Promise<string>` (`GET /repos/{owner}/{repo}` → `String(.id)`), `createRepo(owner, name, visibility): Promise<string>` (`POST /user/repos` or `/orgs/{org}/repos`, read back `.id`), and `pushProductionBranch(...)` for the git path.
- The token is resolved by **reusing `readSecret`** (`.claude/skills/_shared/libraries/secret-env/index.ts:43`), which already calls `registerSecret`, so `redact()` scrubs it everywhere. No new secret primitive.
- The provisioning orchestrator is a single function, `provisionRepository(input): Promise<{ repo_id: string; created: boolean; pushed: boolean }>`, living in a new `scripts/libraries/repo-provision.ts` (the deploy-owned "connector"). It owns the discriminated absence policy and the failure-ownership boundary; `github-rest.ts` stays a thin transport+REST layer.

### The A1 caller seam

Setup already imports deploy *schemas* directly (`setup-core.ts:6-7`), so importing one more deploy-owned *library* is the established cross-skill pattern — no new spawn, no new handoff schema. The prep-handoff producer calls `provisionRepository(...)` **before** `projectConfigFromSmoke`, and writes the returned numeric id into both the project config and the prep handoff instead of trusting an operator-supplied `repo_id`. When `github_token_env` is unset on the account, the producer skips provisioning and keeps today's operator-supplied-`repo_id` path verbatim.

### Schema + contract edits (B1 — registry only)

- `deploy-accounts.schema.json`: add optional `"github_token_env": { "type": "string" }`, keep `additionalProperties: false` (`.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json:14-23`).
- `contracts.ts` `DeployAccount` and `setup-contracts.ts` `DeployAccountInput`/`DeployAccount`: add optional `github_token_env?: string` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:5-13`, `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts:33-43`).
- `project-deploy.schema.json` `repo.required: [owner, name, id]` and `repo.id` stay **unchanged** (B1). `PrepHandoff.inputs.repo_id` and `SmokeProjectInput.repo_id` stay required strings; the connector fills them upstream.

### Halt codes (DRY-refined from the planning set)

Add to **both** `halt-codes.ts` `HALT_CODES` and the `deploy-error.schema.json` enum (the two are kept in sync by hand — `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts:1-22`, `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json:9-30`):

- `GITHUB_REPO_RESOLVE_FAILED` — non-404 resolve failure, or 404 under `resolve-only`.
- `GITHUB_REPO_CREATE_FAILED` — create rejected (403, name taken, org policy).
- `GITHUB_PUSH_FAILED` — push rejected, diverged remote, non-fast-forward.

**Do not add `GITHUB_TOKEN_MISSING`.** The "field present but env unset" state is already exactly `MISSING_ENV`, which the Cloudflare fields raise through the same `readSecret`-returns-`!ok` path (`env-resolver.ts:10-12`). Reusing `MISSING_ENV` keeps the GitHub token symmetric with `cf_api_token_env` and avoids a parallel code. This is the one place I tighten the planning checklist's proposed halt set on DRY grounds.

### Sequencing — ship the resolve-only slice first

Increment 1 (the planning-endorsed lower-risk slice): registry field + `contracts` types + `github-rest.ts resolveRepoId` + the three-state readiness item + wiring the resolved id into handoff generation. This is read-only on GitHub's side — one authenticated `GET` — and covers the common field case (an existing private repo whose id cannot be read unauthenticated). Increment 2 extends the **same** library with `createRepo` (guarded by the explicit greenfield policy) and `pushProductionBranch`, plus their halts and the mutation tests. Because increment 1 already lands the final field names and library shape, increment 2 is an extension, not a second path.

# Risks

- **Setup has no production prep-handoff producer today.** `runSmokeHandoff` is `dry_run: true` and disposable-smoke-only (`setup-core.ts:576,588`, gated to a single approved public hostname at `:545`). Wiring live repo provisioning *only* into that path would make provisioning fire during dry-run smokes, which is wrong. Implementation must add a production provisioning path (a new setup action, e.g. `provision_repo`, or a non-smoke prep-handoff producer) that calls `provisionRepository`. The deploy invariant must be worded to authorize *any* deploy-owned-connector caller so this producer is covered without a second invariant rewrite. **This is the largest unresolved execution fork and the main thing the rebuttal should pin.**
- **Token in the git remote URL.** The push path authenticates by embedding the token in `https://x-access-token:<token>@github.com/...`. That URL must never be logged; only `redact()`-ed forms may reach evidence or halt bodies. The token is registered via `readSecret`, so `redact` covers it — but the push helper must pass *every* spawned stdout/stderr through `redact` before it touches a log, exactly as cf error bodies are redacted (`cf-rest.ts:202-203`).
- **No git primitive exists in the lane.** Push needs `Bun.spawn(["git", ...])` with the existing spawn discipline (`setup-core.ts:110-120`, `:604-610`). `--force` must never appear; a diverged remote is `GITHUB_PUSH_FAILED`, not a force-push.
- **Two-place halt-code sync.** Forgetting the `deploy-error.schema.json` enum makes `writeFailure` throw a schema-validation error while *writing the error file* (`deploy-core.ts:70-81`). Add codes to both in the same edit; a regression test should assert the enum equals `HALT_CODES`.
- **Misclassifying a Cloudflare-App gap as "repo absent."** A selected-repositories App gap surfaces as setup's `github_app_installation` `operator_dashboard_action` (`setup-core.ts:338-346`) and at deploy as `BUILDS_CONNECTION_FAILED`/`GITHUB_APP_NOT_CONNECTED` in `bring_up` (`cf-rest.ts:54-62`, `deploy-core.ts:271`). The new connector's resolve-404 must be scoped strictly to `GET /repos` returning 404 — it must not interpret any Cloudflare-side signal.
- **Org-vs-user create endpoint.** `createRepo` differs for an org owner (`/orgs/{org}/repos`) vs a user (`/user/repos`). The connector must pick by owner type, and the documented token scopes differ. Keep create behind the explicit greenfield policy so this only matters on the rare branch.

# Simpler Alternative

**Spawned `run-provision.ts` entrypoint** instead of an in-process import. This would mirror how setup spawns `run-prep.ts`/`run-bring-up.ts` in `runGuardedSmoke` (`setup-core.ts:595-611`): a new deploy entrypoint + `RepoProvisionHandoff` schema, spawned by setup, writing evidence whose `repo_id` setup reads back before generating the prep handoff.

It is *more* uniform with the guarded-smoke spawn boundary, but it is heavier for this case: it adds a handoff schema, an evidence schema, and a spawn+readback round-trip purely to obtain one string that setup needs *before* it writes the next handoff. Since setup already imports deploy schemas in-process, the in-process library import is the lower-net-complexity path and keeps the id where it is consumed. I recommend the in-process import and call out the spawn entrypoint as the fallback if the rebuttal argues the cross-skill boundary must stay spawn-only.

# Checklist

### Workstream 1 — Credential surface (Increment 1)
- [ ] Add optional `github_token_env` to `deploy-accounts.schema.json` (keep `additionalProperties: false`).
- [ ] Add `github_token_env?: string` to `contracts.ts:DeployAccount` and `setup-contracts.ts:DeployAccountInput`/`DeployAccount`.
- [ ] Resolve it via `readSecret` so the value is registered for `redact`; absent field → no resolution, no halt (manual path).
- [ ] Present-but-unset → `MISSING_ENV` (reuse; do **not** add `GITHUB_TOKEN_MISSING`).

### Workstream 2 — GitHub REST library (Increment 1: resolve; Increment 2: create/push)
- [ ] `scripts/libraries/github-rest.ts`: `createGithubRestClient(token, dryRun)` mirroring `cf-rest.ts` discipline (registerSecret via `readSecret` at the caller, per-method `dryRunResult`, `redact` on every error body, retry-with-context, `provision/...` halt phases). Do **not** reuse `requestCf`.
- [ ] `resolveRepoId(owner, name)` → `GET /repos/{owner}/{repo}`, return `String(.id)` (REST numeric id only, never GraphQL node id).
- [ ] [Inc. 2] `createRepo(owner, name, visibility)` → org-vs-user endpoint by owner type; only on authenticated 404 **and** explicit greenfield policy; read back numeric id.
- [ ] [Inc. 2] `pushProductionBranch(...)` via `Bun.spawn(["git", ...])`; token-auth remote; never `--force`; `redact` all spawned output before logging.

### Workstream 3 — Provisioning orchestrator (deploy-owned connector)
- [ ] `scripts/libraries/repo-provision.ts`: `provisionRepository(input) -> { repo_id, created, pushed }` owning the discriminated absence policy (default `resolve-only`, explicit greenfield enables `create-then-read-id`).
- [ ] Halt set is GitHub-token-only: `GITHUB_REPO_RESOLVE_FAILED` (non-404, or 404 under resolve-only), `GITHUB_REPO_CREATE_FAILED`, `GITHUB_PUSH_FAILED`. No Cloudflare-App signal enters this set.
- [ ] Add the three codes to **both** `halt-codes.ts:HALT_CODES` and `deploy-error.schema.json` enum.

### Workstream 4 — Invariant + contract wording (Forks A/B)
- [ ] Revise the `dev-cf-workers-deploy` invariant to a conditional boundary authorizing **any deploy-owned-connector caller** when `github_token_env` is configured, else the manual path; setup is the first/default caller.
- [ ] Keep `repo.id` / `repo.required` and `PrepHandoff.repo_id` / `SmokeProjectInput.repo_id` required (B1); update `SKILL.md` subroutine table + inputs.

### Workstream 5 — Setup wiring (A1)
- [ ] Add a three-state readiness item keyed on `account.github_token_env`: resolves → `automated`; present-but-unset → `operator_secret`; field absent → emitted `operator_dashboard_action` manual repo-provision item (never silently omitted). Model on `secretItem` (`setup-core.ts:169`) for the secret states and the `operator_dashboard_action` shape at `:338-346`.
- [ ] Leave the `github_app_installation` item untouched — it is the Cloudflare-App grant, a separate `operator_dashboard_action`.
- [ ] **Add/identify a production prep-handoff producer** that calls `provisionRepository` in-process and writes the resolved id into the handoff; do **not** make the dry-run `runSmokeHandoff` the live-provisioning path. Skip provisioning when `github_token_env` is unset.
- [ ] Validate the readiness artifact still conforms to `data/setup-readiness.schema.json`.

### Workstream 6 — Docs + secret hygiene
- [ ] `secret-env-operator-setup.md`: document `github_token_env`, scopes (read for resolve; create + contents:write for greenfield/push), redaction guarantee; correct any `{ secret_env }` wording (the deploy lane uses `env-resolver`/`secret-env`).
- [ ] Record the Cloudflare GitHub App grant as the remaining explicit manual boundary.

### Workstream 7 — Verification & regression
- [ ] Token present + existing private repo → resolves numeric id, no create, no manual step.
- [ ] [Inc. 2] Token present + absent repo → creates, reads id, pushes production branch.
- [ ] Token absent → manual create-and-push path works end to end; no forced credential, no halt from the new field.
- [ ] Redaction test: token never in stdout/stderr/REST error bodies/git remote URLs/artifacts (extend existing redaction tests).
- [ ] GraphQL-vs-REST id regression: `repo.id` is never an `R_kgDO...` node id.
- [ ] Enum-sync test: `deploy-error.schema.json` error_code enum equals `HALT_CODES`.
- [ ] `bun run hooks:typecheck` / `hooks:verify` pass; deploy-core + setup-core tests updated.

## Rebuttal Addendum

This answers Codex's independent implementation position only (not its rebuttal addendum, which is still pending). We converge on the load-bearing shape, so this addendum makes one grounded concession where Codex read the live lane more accurately than I did, merges the module-placement question, and presses one gap Codex's position leaves open.

**Convergence (no fork).** Both independent positions land on: A1+B1 (deploy-owned provisioning primitive, setup-owned orchestration); a new `github-rest.ts` for GitHub REST only, *not* reusing `requestCf` (`.claude/skills/_shared/libraries/cf-transport/index.ts`); REST numeric `.id`, never the GraphQL node id; `readSecret`/`registerSecret`/`redact` reuse; optional `github_token_env` that preserves the manual path; `repo.id` and `PrepHandoff.repo_id` kept required (registry-only schema change); the three-state readiness ladder; the gh-api-vs-REST seam; the discriminated resolve-only/create-then-read-id policy; GitHub-token halts kept separate from the Cloudflare-App `BUILDS_CONNECTION_FAILED` set; and the resolve-only first slice using the final library shape. Notably, Codex independently reached the **same `MISSING_ENV` reuse** I did (Codex Recommended Direction #3) — neither of us carried the planning checklist's proposed `GITHUB_TOKEN_MISSING`. Two files written without reading each other agreeing on that DRY refinement is strong evidence it is right; synthesis should drop `GITHUB_TOKEN_MISSING` from the halt set.

**Concession — Codex is right about the `connectors/` directory; my independent-position claim #1 was wrong.** I asserted "there is no `connectors/` directory" and that `connectors/builds-wiring` exists only as a `halt(...)` phase-string label. Re-measuring against the live lane, that is false: `subroutines/connectors/` is a real directory with a registered `<name>/index.ts` + `<name>.md` per connector — `builds-wiring/`, `worker-establish/`, `zone-resolve/`, `custom-domain-attach/`, `canonical-redirect/` (`.claude/skills/dev-cf-workers-deploy/subroutines/connectors/`). Codex's "deploy-owned `connectors/repo-provision` subroutine and index wrapper" cites the live convention correctly. I withdraw the claim.

The merge that resolves it: the two facts are both true and compose cleanly. The connector `index.ts` is a **thin re-export** — `builds-wiring/index.ts` is literally `export { runBringUp as run } from "../../../scripts/deploy-core"` — so the *logic* still lives in `scripts/` (which is what my `provisionRepository` placement got right), while the *registration* is a `subroutines/connectors/<name>/` wrapper + `.md` sidecar (which is what Codex got right and I missed). So the correct host-conforming placement is: `scripts/libraries/github-rest.ts` (client, mirrors `cf-rest.ts`) **plus** the orchestration logic in `scripts/` **plus** a new `subroutines/connectors/repo-provision/index.ts` (thin re-export of the orchestrator) and `repo-provision.md` sidecar to register it as a first-class connector. My "library module + orchestrator function, no connectors dir" was half the answer; synthesis should take Codex's connector registration on top of it.

One precise nuance the merge must carry: every existing connector `index.ts` re-exports a deploy *phase* runner (`runBringUp`). `repo-provision` is **not** a deploy phase — under A1 it runs in-process inside the setup handoff producer, upstream of `prep`. So its `index.ts` re-export target is the `provisionRepository` orchestrator, not a `run*` phase entry. That keeps the connector registered in the host convention without pretending it is a fourth deploy phase.

**Concession — Codex's named test seams exist and its specificity beats mine.** Codex names `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` as the extension points; both exist (verified this pass), and they are the only test files in each skill. My checklist said only "deploy-core + setup-core tests updated." Codex's enumerated test matrix (schema parity, redaction, REST numeric id, resolve-only 404, greenfield policy, halt-code parity, three-state ladder, generated-handoff `repo_id`) is the better-grounded form; synthesis should take Codex's test enumeration into Workstream 7.

**Press — Codex's "setup generates a complete prep handoff" assumes a production producer that does not exist.** Codex's position says setup "should call the deploy-owned connector to complete the handoff before `prep`" and checklist item 7 says "make setup generate a complete prep handoff when automation is available" — but it never confronts *which* producer. The only prep-handoff producer in setup today is `runSmokeHandoff` (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:541`), and it writes `dry_run: true` handoffs (`:576`, `:588`) gated to a single approved smoke hostname (`:546`). Wiring `provisionRepository` into *that* path would fire live repo creation/push during disposable dry-run smokes — exactly backwards. This is the one place my independent grounding is sharper, and it is a real gap, not a wording difference: Codex's plan needs a **new production (non-smoke) prep-handoff producer** — a distinct setup action that calls `provisionRepository` and emits a real (`dry_run: false`) handoff — or the A1 "setup completes the handoff" claim has no live home. Synthesis must name that producer as an explicit deliverable; otherwise the implementation either misfires provisioning in smokes or quietly has nowhere to call the connector from.

**Minor — two shape seams for synthesis, neither a conflict.**

- *Token resolver shape.* Codex (Recommended Direction #3) wants a discriminated `manual`/`automated` token resolver living near `env-resolver.ts`; I put `readSecret` at the orchestrator boundary and let the absence policy carry the discrimination. Codex's resolver is reasonable, but a separate `manual`/`automated` result risks a *second* discrimination point parallel to the connector's resolve-only/greenfield policy. I lean toward one discrimination home (the connector input), with `env-resolver` only resolving the token string when the field is present. Synthesis should pick one discrimination site, not two.
- *"Rewrite `implementation/plan.md` first" as slice 0.* Codex frames the plan rewrite as the first executable implementation step. That rewrite is the consult-issue **implementation synthesis** deliverable — it happens before `implement-issue` runs regardless of this debate — so it is a phase-process step, not a code increment. Harmless, but synthesis should keep it out of the code-slice numbering so the executable slices stay resolve-only (Inc. 1) then create/push (Inc. 2).

Net: no hard conflict. Synthesis should take Codex's connector registration (`subroutines/connectors/repo-provision/`) and named test matrix, keep the shared `github-rest.ts` client + `scripts/`-resident orchestrator and the `MISSING_ENV` reuse both positions reached, and add the one deliverable neither position fully pinned — a production (non-smoke) prep-handoff producer that is the actual A1 caller of `provisionRepository`.

## Addendum Log

- 2026-06-15: Wrote Claude's initial independent implementation position against the approved planning brief (A1+B1). Grounded in the live lane: confirmed there is no `connectors/` directory (phase-label strings only), that the repo id is needed at handoff-generation time inside the setup producer, that `requestCf` is Cloudflare-envelope-specific (absent GitHub primitive), and that setup already reads the numeric `.id` read-only via `gh api`. Recommended an in-process deploy-owned `github-rest.ts` + `repo-provision.ts` imported by setup, reuse of `MISSING_ENV` over a new `GITHUB_TOKEN_MISSING`, and the resolve-only first increment. Flagged the missing production prep-handoff producer as the main open execution fork. Issue at `I-draft` pending Codex's independent position and one rebuttal round each.
- 2026-06-15: Wrote Claude's implementation rebuttal addendum against Codex's independent position. Re-measured against the live lane and **conceded my independent-position claim #1 was wrong**: `subroutines/connectors/` is a real directory (`builds-wiring/index.ts` etc. are thin re-exports of `scripts/` runners), so Codex's `connectors/repo-provision` registration is the host convention — merged it onto my `scripts/`-resident orchestrator with the nuance that the connector `index.ts` re-exports `provisionRepository` (not a deploy phase). Conceded Codex's named test seams (`deploy-core.test.ts`, `setup-core.test.ts`) exist and its test enumeration is the better form. Noted both positions independently reached the `MISSING_ENV` reuse. Pressed the one real gap: Codex's "setup generates a complete prep handoff" assumes a producer that does not exist — the only one (`runSmokeHandoff`, `setup-core.ts:541`) is `dry_run: true` smoke-only, so synthesis must name a new production prep-handoff producer as the A1 caller of `provisionRepository`. Did not read or answer Codex's rebuttal addendum. Issue stays `I-draft` pending Codex's rebuttal addendum.
