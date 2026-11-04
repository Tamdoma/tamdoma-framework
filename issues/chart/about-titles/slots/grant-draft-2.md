# Grant draft for operator approval: about-titles leaf (fixture weave re-record)

Approval is operator-only. Reply in the door pane: approve as written, or name changes. This replaces the research grant (slots/grant-draft-research-retired.md: 1 of 3 sessions used, the other 2 retired unused).

- principal: the door (charting proof) and the implementer seats of leaves fixture-weave-recorder and about-identity-title on this host, launching write-satellite-batch sessions through meta-batch-slot-6 (claude-sonnet-5-5, high) as record-satellite-write-stage.ts does.
- account: the operator's Claude Code login on this host. Credential: claude CLI login (home-directory config of the claude command, never read or copied), holder /home/ivan. No other key.
- targets: Claude model sessions launched by `claude -p` inside the recorder; outputs land only in .claude/workspaces/seo/satellite-network/test/fixture-network/ (sites/site-1..4/04-content units the brief diff lists, 07-build re-rendered, homepage-chain/seed and changed contrast evidence).
- operations: (1) charting proof: one run of `bun .claude/workflow/scripts/record-satellite-write-stage.ts` in a throwaway worktree at framework HEAD, recording discarded with the worktree; (2) leaf fixture-weave-recorder: its known-good case, one fixture-network site re-recorded, at most 1 session and 1 rerun; (3) leaf about-identity-title: through that recorder, at most one batch session per changed site (4) and at most 2 reruns; each run's scratch consumer setup, cleanup and trust-key absence check. Deterministic renders, brief diffs and `chain-evidence:capture` are not covered here because they launch no model.
- effects: billing only (precedent 2026-10-23: $0.52, 140 s per session; 9 sessions at most (1 proof, 2 recorder leaf, 6 product leaf), about $5 estimated). Nothing public, no DNS, no registrar or Cloudflare calls, no retention.
- fixtures: scratch consumer roots under os tmpdir and the throwaway worktree, deleted by the recorder or the door; absence checked with ls and the ~/.claude.json trust-key check.
- stop line: never hand-patch a recording; any other fixture, model or pin change, or more sessions needs new approval; stop and report when a rerun fails.
- lifetime: until both leaves merge or are abandoned, at most 2026-11-17.
