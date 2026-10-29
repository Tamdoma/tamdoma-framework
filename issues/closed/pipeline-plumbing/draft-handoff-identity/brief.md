# Brief: draft-handoff-identity

## What

`handoff-resolver.ts draft` fills `[project]` only from a real project source (explicit `--project`, the blueprint's project binding, or the existing handoff's `inputs.project_name`) and leaves it unresolved otherwise, so the handoff is refused instead of carrying a path built from the phase scope or blueprint name. A draft given `--workspace` writes that workspace into the handoff's `inputs`, so dispatch validation and completion resolve `[workspace]` in `outputs_written` paths from the handoff itself.

## Why

Tamdoma/tamdoma-framework#450: a page-assembly-prep draft came back RESOLVED with `analytics-config/page-assembly-prep/analytics-config.yaml`, a folder that does not exist, so page assembly could run without the analytics plan. Tamdoma/tamdoma-framework#451: a RESOLVED dev-build-astro draft was blocked at dispatch with `subroutine-output-placeholder-unresolved ... [workspace]` until `inputs.workspace` was added by hand. One producer did not carry its true identity values to its readers.

## Done-criteria

1. A national-brand-website development-page-assembly-prep draft with no `--project` and an existing handoff whose `inputs.project_name` is `klobuk` resolves `analytics_config_path` to `.../analytics-config/klobuk/analytics-config.yaml`. Shown red on the base.
2. With no project source, `[project]` remains in the dependent path and the resolver reports that input unresolved, naming the input and the missing project placeholder; the draft is not reported RESOLVED and contains no scope- or blueprint-derived project segment. (A,B,C)
3. An explicit `--project` and a blueprint project binding still fill `[project]` as on the base, and a bound project still refuses any conflicting `project_name`/`project_slug` in existing inputs, overlay, phase inputs or blueprint bindings, plus a conflicting explicit `--project`. (A,C)
4. A dev-build-astro page-assembly-prep draft made with `--workspace website` carries `inputs.workspace: website` and passes the dispatch handoff validator with no hand edit; the completion obligation for forms-provision resolves to `/.spec/workspaces/website/...`. Shown red on the base.
5. A draft whose existing handoff carries a different `inputs.workspace` than `--workspace` is refused with both values named. Without `--workspace`, the resolver does not synthesize `inputs.workspace` and preserves an existing supplied value. (A,B)
