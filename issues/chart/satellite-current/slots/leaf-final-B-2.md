F4 remains: the named snapshot is before network-plan, not after it.

Draft paths are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sc/`.

`cadence-inputs/cadence-inputs/design.md:25` says the committed snapshot is through network-plan and contains sitemaps. Its `manifest.json` contains the config, ledger and research outputs but no sitemaps or site artifacts. `.claude/workflow/scripts/run-satellite-live-replay.ts:1659` explicitly requires restored state to be at network-plan. The existing real network-plan invocation is at `:1195`.

Change wanted: describe the snapshot as the input to network-plan. Explicitly run the existing deterministic network-plan producer after restore in cadence-inputs, before adding labelled synthetic content/deployment artifacts. Add the same step to `cadence-capture/cadence-capture/brief.md:4` before its content stages. Align `cadence-inputs/cadence-inputs/brief.md:10` with that setup. The named source and ownership otherwise resolve F4, and this needs no new machinery.
