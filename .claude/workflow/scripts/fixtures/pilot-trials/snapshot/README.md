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

Re-recorded 2026-11-28 on the research-sourced-facts head through
`bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot`
under the 2026-11-23 standing answer 3b. The real network-research session
replayed the existing pool observations and judged fresh topic facts for the
comparison pages. All 219 citation publisher labels came from the seeded
observations. The replay skipped pool discovery, so this recording leaves the
new publisher-writing instruction untested.
The recorder rewrites the whole tree; this file is restored by hand because
it documents the snapshot, not the session.

Refreshed 2026-12-10 for client-link words (client-link-texts): the fit
record (`fit-input.json`, `fit-judgments.json`, `dilutor-eligibility.json`)
was re-frozen through the current plan-source workflow
(`dilutor-fit.ts --preview/--freeze/--check --pages plan`) over the
snapshot's own config, pools and citations, which bind byte-identically to
the recorded pages and citations. The recorded page judgments are kept
verbatim; the refresh adds the chosen `client_links` words and reasons for
the three listed sites (site-1 partial_match home, site-3 branded footer,
site-4 branded home) and the preview's `client_name`/`client_link_sites`.
Every other snapshot file is byte-identical; only the three refreshed
files carry new sha256 entries in the manifest.
