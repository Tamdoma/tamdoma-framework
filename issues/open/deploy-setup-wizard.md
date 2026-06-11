# Seeded Issue

## User Intent Snapshot

Operators need the Cloudflare Workers deploy blueprint to include an automation-first first-time setup path, not only the per-project deploy actions. A beginner should be able to follow the framework from "I have a GitHub repo and a Cloudflare account" to "the framework can run a disposable deploy smoke" with the agent doing every API/CLI/file-system/browser step it can do safely, and asking the operator only for non-automatable secrets, approvals, account choices, or dashboard actions.

Every operator ask must be immediately followed by a short explainer that says why the agent cannot automate that step, exactly where to get the requested value or approval, and which current official documentation backs the instruction.

## Observed Symptom

During the Workers deploy follow-up work, the implementation could prepare project-level deploy automation, but credentialed smoke validation stalled on prerequisite setup that was manual, scattered, or not represented as a first-class framework workflow. The problem was not merely missing instructions; the missing contract was automation-first setup with human prompts only at unavoidable boundaries.

The operator needed live help for all of these items:

- Creating a Cloudflare API token from the dashboard, including which token template to start from, because token secret generation is a human/secret boundary.
- Mapping documented Cloudflare permissions to the current UI, where `Zone -> Rulesets` was not visible and the operator only saw entries such as `Config Rules`, `Page Rules`, `Transform Rules`, `Origin Rules`, `DNS Settings`, and `Zone Settings`.
- Finding the Cloudflare account ID.
- Understanding what a disposable Cloudflare hostname means, why it must live on a Cloudflare-managed zone, and where to find the zone ID.
- Granting the Cloudflare GitHub App access to a private GitHub repository, and preferably to all current and future repositories in the GitHub account or organization.
- Creating and pushing a minimal smoke website into `https://github.com/Tamdoma/tamdoma-workers-smoke.git` because the repository existed but was empty.
- Discovering the GitHub repository numeric ID for a private repository, where unauthenticated public API lookup returned `404` and an authenticated `gh api repos/Tamdoma/tamdoma-workers-smoke --jq ...` path was needed.
- Understanding which values belonged in local environment variables and which values belonged in shared non-secret registry files.

The attempted smoke path was also blocked by missing or placeholder framework state:

- Bun-visible environment variables were absent for `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID`, `GITHUB_TOKEN`, and `GH_TOKEN`.
- `.spec/shared/infrastructure/deploy-accounts.yaml` still contained `github_provider_account_id: "REPLACE_WITH_GITHUB_OWNER_ID"`.
- There was no ready disposable smoke handoff or deploy project config for validating the new deploy automation against a real Cloudflare account.
- There was no dedicated real-Cloudflare smoke entrypoint that could validate account setup before production deploy work.

## Expected Behavior

The framework should provide an operator-invoked setup wizard or doctor for Cloudflare Workers deploy accounts. The wizard should automate every safe step first: inspect local env visibility, call GitHub APIs through authenticated tooling, call Cloudflare APIs once a token exists, update non-secret registry files, generate local-only env templates, create or verify disposable smoke project files, prepare handoffs, and run read-only/non-mutating probes before asking the operator for anything.

When the wizard must ask the operator for something, the ask should be narrow and immediately include an explainer with:

- Why this cannot be safely automated.
- The exact value, approval, or action needed.
- The exact Cloudflare, GitHub, or local-machine location where the operator can get it.
- A link or named anchor to the current official documentation used for that instruction.
- The command or UI step the agent will run next after the operator provides the value or completes the action.

The operator experience should be explicit enough for someone with no Cloudflare or GitHub App background. It should answer "what do I do here, exactly?" at each blocking screen and convert external account prerequisites into framework-owned state, validation probes, and typed halts.

## Violated Intent

The Tamdoma framework uses blueprints, skills, issue contracts, and lifecycle states to guide operators through ordered work. The Workers deploy automation advanced the runtime deployment path, but first-time account setup remained a loose prerequisite bundle of docs, secret names, manual dashboard steps, and halt messages instead of an automation-first setup flow.

That violates the operator intent that deploy blueprints should be executable workflows. The agent should not send a beginner scavenging across Cloudflare, GitHub, local env files, and framework registry YAML when it can inspect, derive, write, validate, or test those pieces itself.

## Why This Is Systemic

This is not specific to one smoke repository or one missing token. Every new operator, Cloudflare account, GitHub owner, private repository, disposable domain, or machine will encounter the same setup gap before real deploy automation can be trusted.

The affected state is shared and cross-project:

- Cloudflare account ID and zone ID.
- Cloudflare Workers Builds API token and optional build token UUID.
- GitHub token visibility to local tooling.
- Cloudflare GitHub App installation and repository access.
- GitHub owner/account numeric ID and repository numeric ID.
- `.spec/shared/infrastructure/deploy-accounts.yaml`.
- Disposable smoke project handoff/configuration.
- Secret-env loading conventions for Bun-based checks.

Because these prerequisites sit below project-specific deploy work, a failure here blocks every future Cloudflare Workers deploy blueprint that depends on the same account registry.

## Broken Systemic Contract

External deploy integrations with required account setup need the same lifecycle shape as implementation work: typed inputs, durable non-secret state, secret transport rules, validation probes, exact halt messages, evidence that the account is usable, and a strict automation boundary that distinguishes machine-doable setup from human-only setup.

The current contract has a project deploy phase, but no setup phase. It assumes the operator already knows how to translate dashboard UI, account IDs, GitHub App permissions, repository IDs, zone IDs, local `.env` visibility, and registry placeholders into valid framework state. It also asks for values that an agent can often derive through authenticated APIs once the correct secret boundary has been crossed.

## Scope Of The Problem

This issue covers the missing automation-first setup layer for Cloudflare Workers deploy accounts and disposable smoke validation.

It should handle at least these setup facets:

- Cloudflare API token creation guidance only after the wizard confirms it cannot mint the needed token itself; the prompt must include current official Cloudflare token docs and current permission-name guidance.
- Cloudflare account ID discovery through API or dashboard-derived automation where possible, with manual instructions only when the token/account context is not yet available.
- Cloudflare zone discovery through API once a token exists; manual zone selection only when multiple candidate zones exist or no token is available.
- Disposable hostname proposal and validation from discovered zones, with operator approval before any public hostname mutation.
- Cloudflare GitHub App installation verification for private repositories before Workers Builds setup.
- Operator guidance for granting the Cloudflare GitHub App access to all current and future repositories under the selected GitHub owner, only when the app access cannot be modified by API/tooling.
- GitHub owner numeric ID discovery through authenticated GitHub CLI/API calls.
- GitHub repository numeric ID discovery for private repositories through authenticated GitHub CLI/API calls.
- Local secret presence checks for the Cloudflare and GitHub tokens required by the deploy tooling.
- Local-only env template generation or update, without storing secrets in tracked files.
- Non-secret registry update or verification for `.spec/shared/infrastructure/deploy-accounts.yaml`.
- Disposable smoke repo/site creation or validation through GitHub/local git automation where credentials and operator approval allow it.
- Smoke deploy handoff/config generation.
- A real-account smoke command path that fails with exact next actions instead of broad prerequisite errors.
- Runtime retrieval or verification of current official documentation anchors before presenting operator-facing instructions for Cloudflare or GitHub dashboard steps.

## Recommended Direction

Add a first-class Cloudflare Workers setup workflow, likely as a new `admin-cf-workers-setup` skill or an explicit setup action that is separate from project deploy execution.

The setup workflow should:

- Start from an operator command and identify the GitHub owner, Cloudflare account, Cloudflare zone, disposable hostname, and smoke repository to use, deriving values through local config, `gh`, git remotes, and APIs before asking.
- Classify every setup item as `automated`, `operator_secret`, `operator_approval`, `operator_dashboard_action`, or `blocked_external_state`.
- Ask only for items in the operator classes, and make each ask one narrow request followed immediately by a current-doc-grounded explainer.
- Give screen-level instructions for unavoidable Cloudflare/GitHub dashboard actions.
- Never ask the operator to paste secrets into chat or write secrets into tracked files.
- Create or update local-only env scaffolding if appropriate, then verify that Bun-based tooling can actually see the required variables.
- Derive GitHub owner and repository numeric IDs through authenticated GitHub CLI/API calls.
- Verify Cloudflare token permissions through non-mutating API probes before attempting a deploy.
- Verify Cloudflare GitHub App access to the selected private smoke repository before Workers Builds setup.
- Write or verify non-secret shared registry values in `.spec/shared/infrastructure/deploy-accounts.yaml`.
- Generate the disposable smoke handoff/project config required by the deploy skill.
- Provide an explicit real-account smoke entrypoint that records evidence without exposing secrets.
- Emit typed halts with exact next actions when setup is incomplete.

The wizard should use current official documentation for instructions that depend on provider UI or API behavior. The implementation should avoid hardcoding stale dashboard prose when a doc lookup or maintained doc anchor can be used instead.

The wizard should be beginner-facing in its prompts and operator output, but strict in its persisted state: secrets stay local, identifiers go into the appropriate registry/config, and smoke evidence is explicit.

## Acceptance Criteria

- A documented operator command or skill exists for Cloudflare Workers deploy account setup.
- The setup path can be run before any project deploy handoff exists.
- The setup path attempts automation before every operator ask and records why any ask was necessary.
- Each operator ask is followed immediately by an explainer containing the reason automation cannot safely complete the step, exact retrieval/action steps, and the current official documentation source.
- The setup path checks all required local env vars without printing secret values.
- The setup path validates that the local shell/Bun process can see the same env vars the deploy tooling will use.
- The setup path discovers Cloudflare account ID automatically once token context allows it, and asks manually only before that boundary is available.
- The setup path discovers Cloudflare zone candidates automatically once token context allows it, and asks the operator to choose only when multiple candidates or missing access make that necessary.
- The setup path proposes and validates a disposable hostname for smoke deploys, then asks for operator approval before any public hostname mutation.
- The setup path explains the exact Cloudflare dashboard location for token creation and permission selection.
- The setup path accounts for Cloudflare UI naming drift where Rulesets-like permissions may appear under names such as Config Rules.
- The setup path verifies Cloudflare token permissions with read-only or non-mutating probes where possible.
- The setup path verifies the Cloudflare GitHub App is installed for the selected GitHub owner.
- The setup path verifies the Cloudflare GitHub App can access a private smoke repository.
- The setup path tells the operator how to grant Cloudflare GitHub App access to all current and future repositories when that is the chosen policy.
- The setup path derives GitHub owner numeric ID automatically through authenticated GitHub access.
- The setup path derives private GitHub repository numeric ID automatically through authenticated GitHub access.
- The setup path writes or verifies non-secret account registry fields in `.spec/shared/infrastructure/deploy-accounts.yaml`.
- The setup path does not store Cloudflare API tokens, GitHub tokens, or other secrets in tracked files.
- The setup path can create, verify, or consume a minimal disposable smoke website repository.
- The setup path generates the smoke deploy handoff/config needed by `dev-cf-workers-deploy`.
- A real-account smoke command exists and is clearly guarded from accidental production cutover.
- Blocking cases produce typed halts with exact missing value, affected command/API, and next operator action.
- Blocking cases distinguish between missing secret, missing operator approval, missing provider access, missing local tool, and provider-side UI/API drift.
- Automated tests or fixtures cover missing env vars, placeholder registry values, private GitHub repo lookup failure, GitHub App not connected, missing Cloudflare token permission, missing zone ID, and Cloudflare permission naming drift.
- Automated tests or fixtures cover the automation boundary classifier so automatable fields do not regress into manual prompts.
- Documentation cross-links the setup wizard from the Workers deploy skill and the secret-env operator setup guide.

## Constraints And Exclusions

- Do not store raw secrets in issue files, docs, registry YAML, generated handoffs, logs, or smoke evidence.
- Do not require users to paste secrets into chat.
- Do not ask the operator for values that authenticated GitHub, Cloudflare, git, local env, or repository inspection can derive.
- Do not automate production DNS cutover as part of setup.
- Do not mutate public DNS, custom domains, GitHub App access, or repository contents without an explicit operator approval step.
- Do not require ownership of a specific smoke repository name; `Tamdoma/tamdoma-workers-smoke` is evidence from this run, not a universal contract.
- Do not add broad fallback behavior that makes a failed setup look successful.
- Do not hide dashboard/API failures behind generic messages.
- Do not make project-specific deploy configuration responsible for one-time account setup.
- Do not assume a public GitHub repository; private repositories must be supported.
- Do not assume Cloudflare dashboard labels are stable; the setup flow must tell operators how to resolve naming drift.

## Sanitized Evidence Summary

The operator created `https://github.com/Tamdoma/tamdoma-workers-smoke.git`, but the repository initially had no site content, so a minimal website had to be created and pushed before any deploy smoke could be meaningful.

The smoke repository is private. A public unauthenticated GitHub API lookup returned `404`, while an authenticated GitHub CLI/API lookup succeeded and produced repository ID `1266529811`.

The local deploy smoke could not proceed because required env vars were not available to the Bun process and shared deploy registry state still contained a placeholder GitHub provider account ID.

The operator shared Cloudflare dashboard screenshots showing that the expected permission labels did not line up cleanly with the written instruction. They also asked where to find the Cloudflare account ID, what to do with a disposable Cloudflare domain/zone ID, and whether the eventual blueprint would automate or at least wizard these steps.

The follow-up clarification is that the issue should be about automating as much setup as possible. Manual asks should be rare, limited to non-automatable inputs such as secrets or approvals, and each ask should include immediate, current-doc-grounded instructions for obtaining the requested value or completing the required action.

No secret values were included in this seed.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/secret-env-operator-setup.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- Active conversation evidence from the Cloudflare/GitHub setup walkthrough.
- Official Cloudflare API token, account/zone, Workers GitHub integration, and Workers custom domain documentation checked during seed update.
- Official GitHub installed GitHub App repository-access documentation checked during seed update.

## External Documentation Anchors

- Cloudflare API token creation: `https://developers.cloudflare.com/fundamentals/api/get-started/create-token/`
- Cloudflare account and zone ID discovery: `https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/`
- Cloudflare account/zone concepts: `https://developers.cloudflare.com/fundamentals/concepts/accounts-and-zones/`
- Cloudflare Workers GitHub integration: `https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/`
- Cloudflare Workers custom domains: `https://developers.cloudflare.com/workers/configuration/routing/custom-domains/`
- GitHub installed App repository access: `https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps`

## Doc/Code Tensions

The secret-env operator setup guidance documents Cloudflare Workers setup as an operator-owned prerequisite, but the framework has no matching guided setup workflow that turns those prerequisites into validated local and shared state.

The Workers deploy skill defines project deploy actions such as preparation, bring-up, and go-live, but it assumes account registry, local secrets, Cloudflare GitHub App access, GitHub numeric IDs, zone selection, and smoke repository readiness already exist.

The framework overview emphasizes lifecycle-driven, durable workflows, while this integration currently relies on manual dashboard knowledge and ad hoc troubleshooting before the lifecycle can reach real smoke validation.
