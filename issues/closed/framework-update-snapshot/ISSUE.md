# Issue: framework-update-snapshot

One command, `bun run framework:update`, makes every framework path in a consumer identical to the upstream release in one commit (zero when current), never edits the spec tree or workspace folders, never prompts, stops with a list before overwriting committed local framework edits, and finishes in seconds. Completion is proven by the replay harness run against a release built from main with both other leaves merged (B: HC5).

- [release-producer](release-producer/brief.md): retire muse-audit.md and prove producer blobs are LF-clean.
- [snapshot-updater](snapshot-updater/brief.md): the dependency-free snapshot updater, refusals, transition exception, superseded notices, deletion of merge machinery, fixtures for both legacy generations.
- [update-replay-harness](update-replay-harness/brief.md): local replay against All American Carpet Cleaning at 22c894bc9 with inventory, timings and targets.
