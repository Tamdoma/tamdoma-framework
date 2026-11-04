# Grant draft for operator approval: site-identity leaf (fixture content re-record)

Approval is operator-only. Reply in the door pane: approve as written, or name changes.

- principal: the leaf's implementer seat, Claude Code harness (seat a: claude, model opus, effort high), running the skills write-satellite-content (prep, finalize, verify) and write-satellite-batch (forked sessions, model claude-sonnet-5-5, effort high).
- account: the operator's Claude Code login on this machine. Credential: the Claude Code login under ~/.claude (value never read or copied).
- targets: the satellite fixture network content lane (.claude/workspaces/seo/satellite-network/test/fixture-network, sites site-1..site-4), run in a scratch run root under /tmp.
- operations: one prepare-briefs run, one write-satellite-batch session per batch handoff the prep emits (the last real re-record, commit 2674f4dbe1, emitted 11), finalize-network, verify-network; then the deterministic render refresh (run-sites.ts --frozen-time, renderer expectations --record). Plus, before handoff, one proof launch: a single write-satellite-batch session on one prep handoff in a scratch root, output discarded.
- effects: model usage spend only. No outside service writes, nothing public, no DNS, no registrar or Cloudflare calls, no retention outside the repo commit.
- bounds: one full recording run plus at most one rerun of failed batches; at most 15 batch sessions in total. No dollar figure is recorded for this lane.
- fixtures: the scratch run root only, deleted after the recording is copied; absence checked with ls.
- stop line: never edit the fixture control config, the homepage-chain seed or its G23 recordings, or the bookstore fixture; never hand-patch a recording; stop and report when verify-network does not accept.
- lifetime: until the leaf completes, at most 2026-11-15.
