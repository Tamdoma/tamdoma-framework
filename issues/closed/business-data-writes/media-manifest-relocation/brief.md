# Brief: media-manifest-relocation

## What
The media manifest moves from `/.spec/shared/business/media/media-manifest.json` to `/.spec/workspaces/<ws>/deliverables/development/media/media-manifest.json`, along with its schema canonical path, the resolver, dev-build-astro and orchestrator verification. Its producer writes there as a declared artifact-writing subagent registered in the existing output-window mechanism, with no main-session deliverable bypass. (A,B) Operator photos stay under `.spec/shared/business/media/photos/`.

After this leaf, the media manifest producer does not write into the business root.

## Why
Report #109 needs agents denied business writes outside info-gathering. That rule is owned by the dependent leaf `info-gathering-business-writes`. The media resolver writes the manifest into the business root during development, so that denial would break it. Moving to a deliverable path changes writer authorization as well as the path: deliverable writes need a subagent identity and a declared output window (`validate-orchestrator-work.ts:315-324`). (A,B)

## Done-criteria
1. Hook tests under `.claude/hooks/tests/` prove three things. The manifest producer's declared subagent write succeeds at the new path. An undeclared or main-session write there is denied. A write to the old business path is not produced by any declared window. Run through `bun run hooks:selftest`. (A,B)
2. `.claude/workflow/skill-dependencies.yaml` declares the media entry's `output_path_pattern` and `canonical_paths` with the `[workspace]` placeholder at the new path, and a handoff-resolver test resolves it for a named workspace. Run through `bun run hooks:selftest` and `bun run contracts:verify`.
3. A test this leaf adds scans `.claude/` outside test fixtures and fails on any reference to `business/media/media-manifest.json`.
