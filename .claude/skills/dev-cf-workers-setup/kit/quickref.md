# dev-cf-workers-setup Quick Reference

## Actions

- `doctor`: read-only readiness report for Cloudflare, GitHub, env visibility, doc anchors, zone discovery, and smoke prerequisites.
- `repair_registry`: write non-secret account identity fields to `.spec/shared/infrastructure/deploy-accounts.yaml`, bootstrapping the registry when it does not exist yet.
- `smoke_handoff`: generate schema-valid deploy `prep` and `bring_up` handoffs; deploy prep owns project-config emission.
- `provision_handoff`: resolve the GitHub repo, or explicitly create/push it through the deploy-owned provisioning primitive, and generate a production `prep` handoff with the numeric `repo_id`.
- `guarded_smoke`: dispatch only deploy `prep` or `bring_up`; refuse `go_live`.

## Readiness Classes

- `automated`: the wizard can derive, verify, or write the item safely.
- `operator_secret`: the operator must expose a secret through the named env var.
- `operator_approval`: the operator must approve a mutation or durable choice.
- `operator_dashboard_action`: the provider requires dashboard/UI action.
- `blocked_external_state`: safe automation cannot prove the state without a future mutation or provider-side change.

## Secret Rule

Registry files store env var names only. Never write Cloudflare API tokens, build token values, GitHub tokens, or copied secrets into framework files, logs, handoffs, or evidence.

`doctor` and `repair_registry` write a local-only env template with blank values and log which required names are visible to the Bun process.

`github_token_env` is optional: its readiness item is always `operator_dashboard_action`, passing once the operation input carries `repo_id` or the token is visible, and otherwise asking for a manual repo or the exposed variable. If present and resolved, `provision_handoff` uses resolve-only by default; it may create an absent repo only when `repo_create_policy: create-then-read-id` is explicit. All outputs are redacted.

## Smoke Rule

Setup can generate and run `prep` plus `bring_up` smoke handoffs. `smoke_handoff` requires `inputs.approved_public_hostname` to be the only `inputs.smoke.custom_domains` entry and match `inputs.smoke.canonical_host`. It must not run `go_live`.

Setup reserves the project-config path but never writes it. Deploy `prep` writes the config only after proving the consumer-local sitemap finalizer pair and the configured Astro build script.
