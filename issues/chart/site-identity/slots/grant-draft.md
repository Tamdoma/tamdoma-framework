# Grant: site-identity leaf (fixture content re-record)

Approval: operator, door pane t3k, 2026-11-05, "a4 01" (reply to the revised A4, O1 approve). Replaces the 2026-11-01 draft (15 batch sessions), which did not match the current recorder.

- principal: the leaf's implementer seat, Claude Code harness (seat a: claude), running `.claude/workflow/scripts/record-fixture-weave.ts`, which launches real `claude -p` sessions for write-satellite-batch and the content-verify copy judgment at the pinned tier (claude-sonnet-5-5, effort high).
- account: the operator's Claude Code login on this machine. Credential: the Claude Code login under ~/.claude (value never read or copied).
- targets: the satellite fixture network content (.claude/workspaces/seo/satellite-network/test/fixture-network, sites site-1..site-4, every page unit plus chrome), recorded inside the recorder's scratch consumer.
- operations: record-fixture-weave.ts runs (prep, batch sessions, finalize-network, content-verify copy cycle with judgment, repair and recheck sessions), the recorder's own trust-key add and removal in ~/.claude.json, then the deterministic render refresh (run-sites.ts --frozen-time, renderer expectations --record). The leaf may change the recorder's GRANT literal to name this grant and its handoff count to match `units_per_batch` (8), since 75 page units emit 11 handoffs, not one per site.
- charting proof: one recorder run on unit site-1/contact in a scratch worktree at 49c5e2f7c6, output discarded, at most 5 sessions (1 batch, 1 mechanical repair, 1 copy repair, 2 judgments).
- effects: model usage spend only. No outside service writes, nothing public, no DNS, no registrar or Cloudflare calls, no retention outside the repo commit.
- bounds: at most 18 sessions per recording run (16 batch-type: 11 create, 4 mechanical repair, 1 copy repair; 2 judgment) and at most 36 sessions in total for the leaf, reruns included. The 2026-11-04 measured case: 13 sessions, $3.99, about 10 minutes for 8 units.
- fixtures: the recorder's scratch consumer, removed by the recorder on success and failure; absence checked with ls.
- stop line: never edit the fixture control config, the homepage-chain seed or its G23 recordings, or the bookstore fixture; never hand-patch a recording; stop and report when verify does not accept or a bound would be passed.
- lifetime: until the leaf completes, at most 2026-11-15.
