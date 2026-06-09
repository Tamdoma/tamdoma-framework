# Planning Brief — env-secret-resolution

Seed: `issues/open/env-secret-resolution.md`

## User Intent Snapshot

- Requested change: Make external-API secrets (starting with `AHREFS_API_KEY`) resolvable by dropping the key into a project `.env` file, with no shell ceremony (`setx`, `$env:`, profile exports, or session restarts).
- Outcome sought: A credential-bearing skill leaf authenticates successfully when the key is present in `.env`, because the leaf reads `process.env` inside a bun execution context that auto-loads `.env`.
- Why this matters now: A backlink-audit credential leaf halted as "missing key" even though the operator had set the key, because the Claude Code Bash tool runs a non-interactive non-login shell that inherits only the agent process environment — operator-side shell exports never reached the subshell.
- Constraints and exclusions: Reuse the framework's existing `process.env`-based resolution and redaction pattern; do not weaken redaction; do not add an ambient-environment silent fallback; exclude one-off local remediation and the specific run that surfaced the bug.
- Decision trigger: The credential-resolution contract for external-API leaves is approved and the implementation scope (which leaves, which resolver placement, which verification mode) is settled.

## Scope

In scope (systemic):

- The credential-resolution contract for skill leaves that call external authenticated APIs.
- Extracting a **framework-shared** secret resolver + redaction + structured missing-key halt to `.claude/skills/_shared/libraries/secret-env/` (the indexed shared skill-library lane), and refactoring `dev-cf-pages-deploy` to consume it so there is one executable resolver, not two.
- Converting **all six** `test-audit-backlink-portfolio` external-API leaves (`prep/ahrefs-credentials-doctor`, `data/ahrefs-anchors-pull`, `data/ahrefs-backlinks-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-competitor-pull`, `analysis/competitor-discovery`) from inline non-interactive-shell `curl` prose into a bun execution path so `.env` loading and the shared resolver apply uniformly.
- Aligning the documented "read the key from the environment" instruction with the `.env`/`process.env` path, including the gitignore and `.env.example` convention, and cross-referencing the canonical secret-transport doc so it does not contradict the new contract.

Out of scope:

- Editing or re-running the one backlink-audit run that exposed this.
- Any one-off operator workaround for a single machine (manual exports, per-session sets, restarts).
- The hook-layer declarative `{ secret_env: "<NAME>" }` browser-pack/manifest convention. It is a third secret surface but a **boundary, not a merge target** — see Decision §3.

## Non-Goals

- No bespoke secret loader. No new secret mechanism that competes with the established `process.env` pattern.
- No weakening of secret redaction.
- No silent ambient-environment fallback that re-hides the brittle path.
- No folding of the hook-layer `{ secret_env }` manifest-redaction convention into this resolver. Unifying every framework secret surface is a different planning problem.

## Deliverables

- A `.env`-first, bun-resolved credential contract for external-API leaves of `test-audit-backlink-portfolio`.
- A framework-shared secret library at `.claude/skills/_shared/libraries/secret-env/` (extracted from the `dev-cf-pages-deploy` pattern): `resolveSecret`, the `registerSecret`/`redact` set, and a framework-neutral structured missing-key halt — with `dev-cf-pages-deploy` migrated to consume it.
- A bun Ahrefs HTTP client (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`) with injectable/offline transport, so each leaf resolves the secret via the shared resolver and authenticates from a `.env`-loaded bun context.
- A tracked `.env.example` documenting `AHREFS_API_KEY` (and confirmed `.env` gitignore coverage).
- Updated leaf documentation so the contract reads "resolved from `.env` via bun/`process.env`."
- A cross-reference/update to `.claude/docs/secret-env-operator-setup.md` so the canonical operator secret-transport doc reflects the bun-`.env`-auto-load path for agent-executed leaves.

## Inputs Reviewed

- Seed report: `issues/open/env-secret-resolution.md`.
- Established pattern: `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`, `redact.ts`, `halt-codes.ts`, `cf-rest.ts`.
- Deploy test net: `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, `test/smoke/real-cloudflare.test.ts`, `test/_helpers/cf-rest-mock.ts`.
- Shared-library home: `.claude/skills/_shared/libraries/` (peers: `humanizer-validator/`, `image-slot-coverage/`, `markdown-leak-walker/`, `meta-slice/`); contrasted with asset-only `.claude/shared/`.
- Affected leaves: `prep/ahrefs-credentials-doctor.md`, `data/ahrefs-anchors-pull.md`, `data/ahrefs-backlinks-pull.md`, `data/ahrefs-referring-domains-pull.md`, `data/ahrefs-competitor-pull.md`, `analysis/competitor-discovery.md`.
- Skill manifest: `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (tools: Read, Write, Glob, Grep, Bash, WebFetch). Only existing `.ts`: `scripts/smoke-promotion.ts`.
- Hook-layer secret boundary: `.claude/hooks/infrastructure/pack-manifest-shared.ts`, `secret-field-registry.ts`.
- Canonical secret-transport doc: `.claude/docs/secret-env-operator-setup.md`.
- Repo conventions: `.gitignore`, `package.json` (`type: commonjs`, ships `dotenv`), `issues/config.yaml`, `issues/.scripts/lifecycle.ts`, `.claude/hooks/pretool/pretool-read.ts`.

## Findings

1. The established secret pattern is real but **skill-local**, not framework-shared. `env-resolver.ts` lives under `dev-cf-pages-deploy/scripts/libraries/` and is coupled to `NetworkConfig`/`ResolvedCloudflareAccount`/Cloudflare halt strings. "Reuse the existing shared resolver" therefore means **extracting a genuinely shared primitive**, not a drop-in.
2. The affected backlink leaves are **markdown prose procedures**, not TypeScript scripts. They instruct the agent to read the key and call the endpoint, and the agent executes via its Bash/WebFetch tools. The only `.ts` in the skill is `scripts/smoke-promotion.ts`. So the fix is **net-new bun HTTP-client infrastructure**, not relocating an existing script.
3. `.env` is **already gitignored** (`.gitignore` lines 10-14). No `.env.example` exists anywhere — the tracked example is net-new.
4. The redaction (`registerSecret`/`redact`) and structured-halt primitives are private to `dev-cf-pages-deploy`. The backlink leaves use prose `MISSING_API_KEY` halts, a different taxonomy.
5. bun auto-loads `.env` from its working directory; `node` does not (the repo is `type: commonjs` and ships `dotenv` for the node-invoked verifiers). So the contract is **runner-conditional**: it holds only when each converted call runs through `bun <script>` from a `.env`-discoverable CWD, and never through `node`.
6. The shared-library home is `.claude/skills/_shared/libraries/` (multiple skills' reusable TS lives there, wired into `package.json` `validators:*`). `.claude/shared/` is asset-only (`background-patterns/`, `logo-templates/`, `section-catalogs/`, zero `.ts`). The brief's original "likely `.claude/shared/`" was wrong; both consultants independently corrected it.
7. There are **three** secret surfaces, not one: (a) the deploy resolver, (b) the new Ahrefs path, and (c) the hook-layer declarative `{ secret_env }` manifest convention (`pack-manifest-shared.ts`, empty live allowlist). Only the two **executable** resolvers (a + b) merge; (c) is a manifest-shape/log-redaction boundary with different semantics and stays out of scope.
8. No pretool hook constrains TypeScript import topology. `pretool-read.ts` gates only `.spec/.../deliverables/` reads by size. The first runtime `_shared` import edge is therefore **novel but unblocked** — smoke-check it against `framework:verify`, do not expect a hook to gate it.
9. `.claude/docs/secret-env-operator-setup.md` is the canonical operator secret-transport doc. It documents an operator-owned "render into env, then invoke" model (`op run --env-file=.env`, `direnv`, Windows `$env:` session vars) and lists committing real-valued `.env` as an anti-pattern. The gitignored-`.env` + tracked-`.env.example` shape is consistent with it. The narrow contradiction is transport: the doc's `$env:`/session-export guidance is exactly the shell ceremony that never reaches the non-interactive Bash subshell.

## Judge Synthesis

Both consultants ran independent grounding passes and converged on every load-bearing decision. The operator's planning grill had already resolved the three scope-shaping forks (all six leaves; extract shared + migrate deploy; live `.env` preflight). The rebuttal round and the operator-requested deeper round resolved the remaining implementation forks by mutual agreement. As judge, weighing both files as if neither were mine:

- **Placement is settled, not a fork.** Both consultants corrected the brief's "likely `.claude/shared/`" to `.claude/skills/_shared/libraries/` on the same evidence (asset-only vs shared-TS lane). Treated as decided.
- **Naming: `secret-env/`.** Claude proposed `secret-resolver/`; Codex preferred `secret-env/` on the `secret_env` vocabulary in `.claude/docs/secret-env-operator-setup.md` and the hook convention. Claude conceded on verified evidence. The directory is `secret-env/`; the exported function stays `resolveSecret`. Cosmetic, resolved.
- **Deploy migration happens in this issue.** Claude's Simpler Alternative floated deferring the deploy migration to a follow-up; Claude then withdrew it once `deploy-core.test.ts` was confirmed to exist as a real regression net, and Codex independently rejected the deferral as reopening the operator-approved Fork B. Both now recommend an in-issue **thin-wrapper migration** (`resolveAccount` becomes a Cloudflare-specific wrapper over `resolveSecret`), gated by `deploy-core.test.ts` passing unchanged plus the `real-cloudflare.test.ts` smoke lane. No live fork remains.
- **Three secret surfaces — boundary, not scope.** Codex initially read Claude's third-surface note as a proposal to unify browser-pack bindings and pushed back; Claude clarified it was raised to **fence that surface out**. They agree: unify only the two executable resolvers; name the hook-layer `{ secret_env }` convention as explicit out-of-scope boundary language so implementation does not drift into hook-layer manifest semantics.
- **Runner conditionality is a distinct acceptance gate.** Both agree the contract needs two things, not one: each converted call is `bun`-invoked from a `.env`-discoverable CWD, **and** no converted Ahrefs path is ever `node`-invoked. The "no node-invoked Ahrefs path" assertion survives as its own acceptance line.
- **Injectable transport for tests.** The Ahrefs client follows the deploy skill's injectable-mock precedent (`test/_helpers/cf-rest-mock.ts`) so the offline lane (halt-on-missing, redaction, status/body error propagation, manifest mutation, quota-header handling) is testable without a live call.
- **Doc reconciliation (the deeper round's one new yield) — decided here, not escalated.** bun-`.env`-auto-load does **not** supersede the operator-owned model in `secret-env-operator-setup.md`; it **complements** it. The operator-owned transports (`op run`, `direnv`, CI/cloud secret managers) remain valid for operator-driven and CI invocation. For **agent-executed** authenticated leaves running under the non-interactive Bash subshell, bun-`.env`-auto-load is the canonical transport, because the doc's `$env:`/session-export ceremony is precisely what fails to reach that subshell. The deliverable is to update/cross-reference the doc to record this agent-execution transport path; it is not a behavioral fork needing the user's call.

No real decision fork remains. `## Decision` is finalized below; the phase awaits the operator's approval to advance to implementation planning.

## Decision

Adopt the resolved contract with these grounded shape decisions:

1. **Shared library** at `.claude/skills/_shared/libraries/secret-env/`, exporting framework-neutral primitives: `resolveSecret(envVar, remediationSurface)` (reads `process.env[envVar]`, registers it for redaction, throws a neutral structured halt naming `.env`/the var when absent); the `registerSecret`/`redact` set lifted verbatim from `redact.ts` (already Cloudflare-agnostic); and a neutral structured-halt type carrying a `MISSING_ENV`/`MISSING_SECRET` code plus a remediation field — not branded to any consumer. Cloudflare's `DeployHalt` phase codes unrelated to secret resolution stay in the deploy skill.
2. **Deploy migration in this issue:** re-point `resolveAccount` and all `redact` callers at `secret-env/`, keeping `resolveAccount` as a thin Cloudflare wrapper over `resolveSecret`; delete the duplicated skill-local `redact.ts`/resolver code so exactly one executable resolver exists. Regression gate: `deploy-core.test.ts` passes unchanged (token redaction + halt taxonomy) and the `real-cloudflare.test.ts` smoke lane still holds.
3. **Two executable resolvers merge; the hook-layer `{ secret_env }` convention does not.** It is named in the brief only as an out-of-scope boundary.
4. **Bun Ahrefs client** at `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`, modeled on `cf-rest.ts` (fetch + retry + `redact(body)` on every success and error body), Ahrefs-bearer-authenticated, injectable transport per the `cf-rest-mock.ts` precedent, one typed call per endpoint family (limits-and-usage, anchors, backlinks, referring-domains, competitor, keywords-explorer/serp-overview).
5. **Convert all six leaves** to the bun client, preserving every existing contract (canonical CSV headers, `x-api-units-cost-total-actual` cost capture, manifest temp-file + atomic rename, competitor-context branching, documented per-competitor failure accounting); rewrite "read from the environment" wording and re-point each `MISSING_API_KEY` halt at `.env`/`AHREFS_API_KEY`.
6. **Runtime contract:** each converted call is `bun`-invoked from a `.env`-discoverable CWD; assert no `node`-invoked Ahrefs path exists. Add tracked `.env.example` with `AHREFS_API_KEY=`; confirm `.env` gitignore.
7. **Doc reconciliation:** update/cross-reference `.claude/docs/secret-env-operator-setup.md` to record bun-`.env`-auto-load as the canonical transport for agent-executed authenticated leaves, complementing (not superseding) the operator-owned model.
8. **Verification:** offline unit lane (halt-on-missing, redaction masks the value in success/error bodies, request shape, status/body error propagation, manifest mutation, quota-header handling, Cloudflare regression) plus the operator's opt-in live `.env` preflight; secret never leaks even on the live run.

## Dependencies

- **`ahrefs-cost-contract` rebases onto this issue — do this one first.** That seeded issue rewrites the request shape (add `limit`/`order_by`/`aggregation=1_per_domain`, trim `select`, cap competitors) inside the **same six Ahrefs leaves**. This issue establishes the bun execution form those cost trims must land in. No semantic conflict — strictly a sequencing constraint.
- First runtime `_shared` import edge: smoke-check against `framework:verify` (no hook gates it).

## Detailed Checklist

Shared library extraction (`.claude/skills/_shared/libraries/secret-env/`):

- [ ] Create `secret-env/` with `resolveSecret(envVar, remediationSurface)`, the lifted `registerSecret`/`redact` set, and a framework-neutral structured halt carrying `MISSING_ENV`/`MISSING_SECRET` + a `.env`-naming remediation field.
- [ ] Confirm the redaction primitive moves verbatim from `dev-cf-pages-deploy/scripts/libraries/redact.ts` (already Cloudflare-agnostic).
- [ ] Decouple the halt type from `DeployHalt`'s name and Cloudflare phase strings (`halt-codes.ts`); keep Cloudflare halt codes in the deploy skill.
- [ ] Add a focused unit verifier (halt-on-missing + redaction masks the value) wired into the root verify graph alongside the existing `validators:*` scripts in `package.json`.

Deploy migration (`dev-cf-pages-deploy`):

- [ ] Re-point `resolveAccount` (`env-resolver.ts`) and all `redact` callers at `secret-env/`; keep `resolveAccount` a thin Cloudflare wrapper over `resolveSecret`.
- [ ] Delete the duplicated skill-local `redact.ts`/resolver code so exactly one executable resolver and one redaction set exist.
- [ ] Regression gate: `deploy-core.test.ts` passes unchanged; `test/smoke/real-cloudflare.test.ts` smoke lane still holds.

Bun Ahrefs HTTP client (net-new):

- [ ] Build `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` modeled on `cf-rest.ts` (fetch + retry + `redact(body)`), Ahrefs-bearer-authenticated, injectable transport per `test/_helpers/cf-rest-mock.ts`.
- [ ] Expose one typed call per endpoint family: limits-and-usage, site-explorer/anchors, backlinks, referring-domains, competitor, keywords-explorer/serp-overview.
- [ ] Resolve `AHREFS_API_KEY` once via the shared resolver; register it; route every response and error body through `redact` before it reaches logs or halt messages.

Six-leaf conversion (preserve existing contracts):

- [ ] `prep/ahrefs-credentials-doctor.md`: replace step 4 "Read `AHREFS_API_KEY` from the environment" + step 5 inline call with a bun-client limits-and-usage call; re-point `MISSING_API_KEY` HALT at `.env`/`AHREFS_API_KEY`.
- [ ] `data/ahrefs-anchors-pull.md`, `data/ahrefs-backlinks-pull.md`, `data/ahrefs-referring-domains-pull.md`, `data/ahrefs-competitor-pull.md`: route each authenticated call through the bun client; preserve canonical CSV headers, the `x-api-units-cost-total-actual` cost capture, manifest temp-file + atomic rename, competitor-context branching, and documented per-competitor failure accounting.
- [ ] `analysis/competitor-discovery.md`: route the keywords-explorer/serp-overview call through the bun client; preserve discovery cap, filters, exclusions, dedupe, and manifest writes.
- [ ] Rewrite every "read from the environment" line to "resolved from `.env` via bun/`process.env`"; confirm no authenticated `curl` prose remains in any of the six leaves.

Convention + runtime:

- [ ] Add a tracked `.env.example` documenting `AHREFS_API_KEY=`; confirm `.env` gitignore coverage (already present, `.gitignore` lines 10-14).
- [ ] Pin each converted leaf to a `bun`-invoked call from a `.env`-discoverable CWD; assert no `node`-invoked Ahrefs path exists.
- [ ] Update/cross-reference `.claude/docs/secret-env-operator-setup.md` so the canonical secret doc records the bun-`.env`-auto-load transport for agent-executed leaves and does not contradict the new contract.

Verification (live + unit):

- [ ] Offline unit lane: resolver halt-on-missing; `redact` masks the key in simulated success and error bodies; request shape; status/body error propagation; manifest mutation; quota-header handling; no default test performs a live Ahrefs call.
- [ ] Live acceptance: with a real `AHREFS_API_KEY` in `.env`, run the affected blueprint preflight in API mode and reach the credentials/quota check with no shell export, `setx`, or restart.
- [ ] Prove the missing-key halt fires (no key) and names `.env`/`AHREFS_API_KEY`; confirm the secret never echoes into logs, manifest writes, or worker output even on the live run.
- [ ] Regression: no sibling leaf still reads the ambient shell environment for the secret; `dev-cf-pages-deploy` still resolves Cloudflare secrets; `framework:verify` passes with the new `_shared` import edge.

## Acceptance Criteria

- A live `.env` preflight passes: with a real `AHREFS_API_KEY` in a gitignored project `.env`, the operator runs the affected blueprint preflight in API mode and reaches the credentials/quota check with no shell export, `setx`, or session restart.
- The authenticated external call resolves its secret through a bun/`process.env` path, not shell-inherited environment in a raw `curl`.
- A missing key produces a structured halt naming `.env`/`AHREFS_API_KEY`; the secret value never appears in logs or worker output, including on the live run.
- `.env.example` documents the key and `.env` is gitignored.
- The fix is contract-level: all six Ahrefs external-API leaves resolve the secret the same way through the shared `secret-env/` resolver.
- `dev-cf-pages-deploy` is migrated onto the shared resolver and `deploy-core.test.ts` passes unchanged (no regression).
- No converted Ahrefs path is `node`-invoked (auto-load fires only under bun).
- `.claude/docs/secret-env-operator-setup.md` no longer contradicts the new contract.

## Done Means

All six Ahrefs external-API leaves resolve `AHREFS_API_KEY` from `.env` via bun/`process.env` through the shared `.claude/skills/_shared/libraries/secret-env/` resolver + redaction + structured halt; `dev-cf-pages-deploy` consumes that same resolver with `deploy-core.test.ts` green; the `.env.example`/gitignore convention is in place; leaf docs and `secret-env-operator-setup.md` reflect the new contract; and the live `.env` preflight passes with the secret never leaked.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/redact.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts
- .claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts
- .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts
- .claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts
- .claude/skills/dev-cf-pages-deploy/test/_helpers/cf-rest-mock.ts
- .claude/skills/_shared/libraries/
- .claude/shared/
- .claude/skills/test-audit-backlink-portfolio/SKILL.md
- .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/hooks/infrastructure/pack-manifest-shared.ts
- .claude/hooks/infrastructure/secret-field-registry.ts
- .claude/hooks/pretool/pretool-read.ts
- .claude/docs/secret-env-operator-setup.md
- .gitignore
- package.json
- .claude/docs/reference-index.md
- issues/.scripts/lifecycle.ts

## Doc/Code Tensions

- Seed claims a reusable "framework's existing `process.env`-based resolution and redaction path." The pattern exists in `env-resolver.ts`/`redact.ts`/`halt-codes.ts` but is **private to `dev-cf-pages-deploy`** and Cloudflare-coupled — not a framework-shared primitive. **Resolved:** extract to `.claude/skills/_shared/libraries/secret-env/`. (diverged → resolved)
- Seed frames the fix as moving an authenticated call "from inline `curl` into a bun script," implying the script exists. The leaves are markdown prose; the only `.ts` is `scripts/smoke-promotion.ts`. **Resolved:** the change is net-new bun HTTP-client infrastructure (`ahrefs-rest.ts`). (diverged → resolved)
- Seed wants a tracked `.env.example` and `.env` gitignored. `.env` is already gitignored (`.gitignore` lines 10-14); no `.env.example` exists. **Resolved:** add net-new `.env.example`. (confirmed gitignore; diverged on example absence → resolved)
- Seed's `MISSING_ENV`-style halt is the deploy taxonomy; backlink leaves use prose `MISSING_API_KEY`. **Resolved:** the neutral shared halt carries `MISSING_ENV`/`MISSING_SECRET`; leaf halts re-point at `.env`/`AHREFS_API_KEY`. (diverged → resolved)
- Brief's original "likely `.claude/shared/`" is weaker than the live index vocabulary. `.claude/skills/_shared/libraries/` is the indexed shared skill-library lane; `.claude/shared/` is asset-only. **Resolved:** placement is `_shared/libraries/secret-env/`. (diverged → resolved)
- `.claude/docs/secret-env-operator-setup.md` documents an operator-owned, render-into-env-then-invoke model (`op run --env-file=.env`, `direnv`, Windows `$env:` session vars). Its `$env:`/session-export guidance is the same shell ceremony the root-cause analysis says never reaches the non-interactive Bash subshell; the gitignored-`.env` + tracked-`.env.example` shape is otherwise consistent. **Resolved (synthesis decision):** bun-`.env`-auto-load **complements, does not supersede** the operator-owned model — it is the canonical transport for **agent-executed** authenticated leaves under the non-interactive subshell, while operator-driven and CI transports stay valid. The doc must be updated/cross-referenced to record this path. (diverged → resolved)

## Addendum Log

- 2026-06-09: Planning synthesis. All forks resolved by mutual consultant agreement; no escalation. Decisions locked: placement `.claude/skills/_shared/libraries/secret-env/` (function `resolveSecret`); deploy migration in-issue as a thin Cloudflare wrapper gated by `deploy-core.test.ts`; two executable resolvers merge, hook-layer `{ secret_env }` is an out-of-scope boundary; runner-conditionality split into a distinct "no node-invoked Ahrefs path" acceptance line; injectable transport per `cf-rest-mock.ts`; `secret-env-operator-setup.md` reconciled — bun-`.env`-auto-load complements the operator-owned transport model for agent-executed leaves and the doc is updated to say so.
- 2026-06-09: Codex independent planning pass added a placement tension: use the indexed shared skill-library lane (`.claude/skills/_shared/libraries/`) rather than `.claude/shared/` for executable resolver code.
- 2026-06-08: Issue created from seed via portable seed import. Grounding re-resolved against live surfaces; doc/code tensions recorded. Planning grill invoked — three operator forks (scope size, resolver placement/blast radius, verification mode) raised in one batch before any independent consultant position.
- 2026-06-08: Planning grill resolved by operator — all six leaves convert now; extract a framework-shared resolver and migrate `dev-cf-pages-deploy` onto it; verify via a live `.env` preflight. Brief sharpened in place.
- 2026-06-09: Cross-issue dependency — `issues/open/ahrefs-cost-contract.md` rewrites the request shape inside the same six Ahrefs leaves. Do this issue first so the cost trims land on the bun form (shared files: all six `data/ahrefs-*-pull`, `prep/ahrefs-credentials-doctor`, `analysis/competitor-discovery`).
