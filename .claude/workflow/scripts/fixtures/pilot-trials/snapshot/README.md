# pilot-trials snapshot

Restorable consumer state for the satellite pilot trials: network
`fixture-network-2026-q1` after `network-init`, with its frozen research,
pools, citations and facts. `restoreSnapshot` (`.claude/workflow/scripts/lib/satellite-trial.ts`)
checks every file under `files/` against its sha256 in `manifest.json`, then
copies the tree into a consumer root.

`00-network/pools/topic-ownership.json` is a hand-written ownership record in
which each site owns its whole kind (the rows `wholeKindRows` in
`.claude/skills/arch-discover-providers/test/ownership-helpers.ts` gives over
this stock). It was frozen by the real pool build over the snapshot's own
config and `pool-observations.json`, in a consumer restored from this snapshot:

```
bun .claude/skills/arch-discover-providers/scripts/build-pools.ts \
  --network-config .spec/workspaces/seo/satellite-network/fixture-network-2026-q1/satellite-network-config.json \
  --observations seo/satellite-network/fixture-network-2026-q1/00-network/pool-observations.json \
  --output-dir seo/satellite-network/fixture-network-2026-q1/00-network \
  --ownership <judgments.json>
```

The rebuild left every other snapshot file byte-identical. Only the frozen
record is listed in the manifest. The judgments input is not kept.
