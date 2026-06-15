# Position

The issue is valid and should be planned as a boundary move, not as a one-off deploy workaround. The current Workers deploy lane requires `repo_owner`, `repo_name`, and numeric `repo_id` before `prep`, but the framework has no GitHub token env-name field and no GitHub REST connector that can resolve the numeric repository id for a private repository. `prep` then writes that already-known identity into `deploy.yaml`, while `bring_up` only consumes the config and talks to Cloudflare's Builds API. `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

I recommend resolving the planning forks as A1 plus B1: keep `repo.id` required in the deploy project config, and add a credentialed GitHub provisioning step upstream of `prep`, with the setup wizard as the primary producer of the completed prep handoff. That preserves the strongest existing invariant: `prep` is a local config/evidence writer and does not resolve env vars, call external APIs, or mutate providers. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`

The connector implementation should still live in deploy-owned code, not inside the setup wizard as bespoke setup logic. The deploy skill owns the Workers deploy contract, schemas, halt codes, and Cloudflare Builds wiring; the setup wizard owns readiness classification and handoff generation. A deploy-owned `github-rest.ts` plus `connectors/repo-provision` keeps the GitHub provisioning primitive reusable, while setup calls it when it has enough credentialed context to emit a complete prep handoff. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`

The GitHub token should be an optional registry env-var name, not a new required secret transport. When `github_token_env` is absent, the manual create/push/id path remains the contract. When the field is present but the env var is missing, the behavior should match existing Cloudflare env fields and halt with `MISSING_ENV` plus the env var name. `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`; `.claude/skills/_shared/libraries/secret-env/index.ts`

The plan should correct the terminology divergence from the seed: this lane should reuse `readSecret`, `registerSecret`, and `redact`, not the browser-pack `{ secret_env }` binding. The operator doc can mention both surfaces, but implementation should not route deploy credentials through browser-pack binding validation. `.claude/docs/secret-env-operator-setup.md`; `.claude/skills/_shared/libraries/secret-env/index.ts`

# Recommended Direction

1. Add optional `github_token_env` to the deploy account registry schema and TypeScript account type. Keep `additionalProperties: false`, and include the new env var name in setup's local-only env template when present. `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`

2. Add a deploy-owned GitHub REST library and provisioning connector. The library should resolve the token through `readSecret`, register it for redaction, call `GET /repos/{owner}/{repo}` to obtain the REST numeric `.id`, create only on authenticated 404 when creation is explicitly in scope for the run, and return the numeric id as a string for Workers Builds. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`; `.claude/skills/_shared/libraries/secret-env/index.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

3. Keep `project-deploy.schema.json` `repo.id` required. The credentialed repo-provision step should run before `prep` writes `deploy.yaml`, so downstream deploy config remains complete and `bring_up` can continue to assume `config.repo.id` exists. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

4. Wire setup as the primary caller. `dev-cf-workers-setup` already reads registry env-var names, emits five-class readiness items, checks GitHub owner/repo/app prerequisites, and writes schema-valid smoke `prep` plus `bring_up` handoffs. It should reclassify repo provisioning as `automated` when `github_token_env` resolves, and as `operator_dashboard_action` or `operator_secret` when the credential or required operator consent is missing. `.claude/skills/dev-cf-workers-setup/SKILL.md`; `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/dev-cf-workers-setup/data/setup-readiness.schema.json`

5. Rewrite the deploy invariant from an unconditional prohibition to a conditional boundary: the deploy lane may resolve/create/push a GitHub repository only through the new connector when a GitHub token env name is configured; otherwise it must preserve the current manual path. `.claude/skills/dev-cf-workers-deploy/SKILL.md`

6. Treat push as narrower than repo management. The connector may push the configured production branch when the remote branch is absent or the local branch can fast-forward safely; it must halt on diverged remote state rather than force-push or modify repository settings. `.claude/skills/dev-cf-workers-deploy/SKILL.md`

7. Update docs and tests around the actual contract. `secret-env-operator-setup.md` should document `github_token_env`, minimum scopes for resolve/create/push, the Cloudflare GitHub App install as the remaining dashboard action, and the difference between deploy script env resolution and browser-pack `{ secret_env }`. `.claude/docs/secret-env-operator-setup.md`

# Risks

- The largest implementation risk is accidentally moving network mutation into `prep`. That would violate the current dry-run/local-config shape and make `prep` harder to reason about. Keep repo provisioning before handoff generation or in a named pre-prep connector step, then feed a completed handoff into `prep`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

- Setup-only wiring could leave production handoffs that bypass setup still manual. That is acceptable for the first contract because token-absent/manual remains supported, but the connector should be deploy-owned so a future orchestrator or production handoff generator can call the same code without duplicating GitHub behavior. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

- GitHub identity has two different ids in common tooling. The connector must read the REST numeric `.id`; using a GraphQL node id from `gh repo view --json id` would satisfy type `string` but fail the Workers Builds contract. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

- Redaction needs special attention for git remotes and REST error bodies. `registerSecret` redacts exact string matches, so tests should include token-bearing REST bodies and token-bearing remote URLs before any command output is persisted. `.claude/skills/_shared/libraries/secret-env/index.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

- The setup wizard currently uses `gh api` for GitHub readiness probes, while the proposed provisioning connector should be an explicit token-backed REST library. Planning should avoid leaving two competing GitHub API paths for the same operation; setup can keep readiness probes, but provisioning should call the shared connector. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`

# Simpler Alternative

If implementation risk needs to be cut down, ship a first slice that only adds `github_token_env` plus authenticated resolve of an existing private repo id, then emits that id into the setup-generated `prep` handoff. That fixes the common failure mode described in the brief without creating repositories or pushing branches yet.

This simpler slice should still use the final library shape and schema field names so the later create/push branch extends the same connector instead of adding a second path. `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`; `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`

# Checklist

- [ ] Add optional `github_token_env` to `DeployAccount`, `DeployAccountsRegistry`, setup contract mirrors, and `deploy-accounts.schema.json`.
- [ ] Include `github_token_env` in setup env-template generation and Bun env visibility/readiness reporting without recording secret values.
- [ ] Add deploy-owned `github-rest.ts` with explicit token input, `readSecret`/redaction discipline, typed failures, dry-run shaping, REST numeric id parsing, and response-body redaction.
- [ ] Add `connectors/repo-provision` or equivalent deploy subroutine documentation for resolve-first, create-on-404, and safe production-branch push.
- [ ] Keep `project-deploy.schema.json` `repo.id` required and feed the resolved id into generated `prep` handoffs before `runPrep`.
- [ ] Update setup smoke handoff generation so credentialed runs can emit `repo_owner`, `repo_name`, and resolved numeric `repo_id`.
- [ ] Reclassify setup readiness: credential present and repo provisionable is `automated`; missing token env value is `operator_secret`; missing Cloudflare GitHub App grant remains `operator_dashboard_action`.
- [ ] Rewrite the deploy invariant to the conditional credentialed boundary while preserving token-absent manual behavior.
- [ ] Add GitHub provisioning halt codes to `halt-codes.ts` and `deploy-error.schema.json`.
- [ ] Update `secret-env-operator-setup.md` with GitHub token env-var name, minimum scopes, redaction expectations, and remaining dashboard consent.
- [ ] Add regressions for existing private repo id resolution, absent repo create, safe/no-force push behavior, token-absent manual path, numeric REST id, and redaction of token-bearing REST/git output.

## Rebuttal Addendum

Claude's independent position and Codex's position agree on the core resolution: A1 plus B1 is the right default. Keep `repo.id` required, keep `prep` as a local config/evidence writer, and put credentialed GitHub repo identity production upstream of `prep` with setup as the primary handoff producer. That matches the live flow where `projectConfigFromPrep` copies `handoff.inputs.repo_id` into `deploy.yaml`, while `runBringUp` consumes that complete config and calls Cloudflare's `connectRepository` rather than a GitHub provisioning API. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

The useful tightening is ownership language. I agree with Claude that the setup wizard should drive the primary `automated` path, because setup already owns readiness classes and smoke handoff generation. I would still phrase the implementation contract as "deploy-owned provisioning primitive, setup-owned orchestration" so production handoffs that are not generated by setup can eventually call the same connector without inventing a second GitHub path. The existing setup code already imports deploy schemas and writes deploy-shaped smoke artifacts, which makes it a caller of deploy contracts rather than the owner of deploy semantics. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

I would make one classification correction before synthesis: "otherwise" should not flatten all token-absent states into `operator_dashboard_action`. If `github_token_env` is absent from the registry, the system should preserve the manual repo path and classify the automated repo-provision branch as not configured / dashboard/manual work. If `github_token_env` is present but the env var is unset, it should be `operator_secret` in setup readiness and `MISSING_ENV` in deploy-owned resolution, matching the existing Cloudflare env-var contract. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`; `.claude/skills/_shared/libraries/secret-env/index.ts`; `.claude/skills/dev-cf-workers-setup/data/setup-readiness.schema.json`

I also agree with Claude's warning on push semantics, and would make it an explicit acceptance constraint rather than a soft risk. The connector may resolve an existing repository id, create only on an authenticated 404, and push only when it can do so without clobbering remote state. It should halt on 403, ambiguous auth, selected-repo app access gaps, or diverged branch state; none of those should be treated as "repo absent." This keeps the opt-in GitHub token from becoming broad repository management. `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`

So my rebuttal does not overturn Claude's recommendation. It narrows the synthesis target: adopt A1/B1, keep `project-deploy.schema.json` `repo.id` required, add optional `github_token_env`, implement one deploy-owned GitHub REST/provision connector, wire setup as the first caller, and record a smaller first slice if needed: authenticated REST numeric-id resolution for existing private repositories before create/push. `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-setup/SKILL.md`

## Addendum Log

- 2026-06-15: Wrote Codex's independent planning position from `planning/plan.md` and live grounding surfaces; did not consult the peer consultant file for this pass.
- 2026-06-15: Wrote Codex's planning rebuttal addendum against Claude's independent position only; did not read or answer Claude's rebuttal addendum.
