# Brief: resolver-declared-workspace

## What

`handoff-resolver.ts draft` writes `inputs.workspace` from `--workspace` only when the receiving skill declares a `workspace` input in the active variant of its SKILL.md receiving manifest or of any entry of the resolved route. (A,B) A receiver that declares none gets no `inputs.workspace`, so a blueprint-mode `deployment-go-live` draft for `dev-cf-workers-deploy` passes the deploy handoff schema with no hand edit. `--workspace` still interpolates `[workspace]` in phase inputs, a differing existing value still throws `WORKSPACE_BINDING_CONFLICT`, and the resolver's `cli_arg` provenance line is reported only when the key is written. The workspace sentence in `.claude/workflow/orchestrator/handoff-drafting.md` states the declared-input rule.

## Why

Tamdoma/tamdoma-framework#949: every blueprint go-live drafted with `--workspace` halts `INVALID_HANDOFF` at `validation/preflight` (`data/inputs must NOT have unevaluated properties`) because the resolver adds `inputs.workspace` to every skill (commit 1b14df98e0, #451) while the deploy schema's `review_deploy`, `bring_up` and `go_live` branches close `inputs` without it. dev-lens-connector and cast-draft-changelog close `inputs` the same way. The producer must add only what the receiver declares (signpost 5a).

## Done-criteria

1. A blueprint-mode draft of `dev-cf-workers-deploy` for `local-business-website` phase `deployment-go-live` with `--workspace website` and `deploy_action: go_live` carries no `inputs.workspace`, and its `inputs` pass `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` through `validateForHalt` with no hand edit (#949 expected behavior: "A resolver-drafted blueprint go-live handoff passes the deploy handoff schema without hand edits."). Shown red on the base.
2. A direct-mode draft with `--workspace website` for `dev-lens-connector`, whose manifest and route declare no `workspace` input, carries no `inputs.workspace`.
3. A `dev-build-astro` `page-assembly-prep` draft with `--workspace website` still carries `inputs.workspace: website` and resolves the forms-provision obligation to `/.spec/workspaces/website/...` (the #451 case, a route entry other than the first declares `workspace`), and a `dev-cf-workers-deploy` draft with `deploy_action: prep` and `--workspace website` carries `inputs.workspace: website`.
4. A draft whose existing handoff or overlay carries a different `inputs.workspace` than `--workspace` is still refused with both values named, for a declaring and for a non-declaring receiver, and a draft without `--workspace` writes no `inputs.workspace` and keeps an existing supplied value. (A,C)
