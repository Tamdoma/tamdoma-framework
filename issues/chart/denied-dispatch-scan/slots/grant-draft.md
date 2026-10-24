# Grant draft: fail-closed probe (operator approval needed)

Leaf: pretool-skill-fail-closed (issue denied-dispatch-scan). Covers only the door's charting proof below; the leaf itself makes no model call.

- approved: by operator in pane wA:pMT, 2026-10-21, answer "approve both grants, continue autopilot"
- principal: chart door A (Claude Code 2.1.306 on this machine, pane wA:pMT)
- account: the operator's own Claude Code login on this machine (the one every local claude session uses)
- credential: Claude Code login in ~/.claude (holder: machine user; value never read or printed)
- targets: Anthropic model claude-haiku-5-5 through `claude -p`; no repo, GitHub, Cloudflare or other system
- fixtures: one throwaway project folder `<scratchpad>/onfailure-probe/` (marker file `PROBE-denied-dispatch-scan`), holding `.claude/settings.json`, one skill `.claude/skills/probe/SKILL.md`, and the session transcripts Claude Code writes under `~/.claude/projects/<encoded probe path>/`; count 1
- operations: two `claude -p --model claude-haiku-5-5 --output-format stream-json --verbose --allowedTools Skill` runs in that folder, prompt "Run the probe skill with the Skill tool, then stop": (1) control, Skill hook `sleep 3` with `"timeout": 1` and no `onFailure`; (2) same entry plus `"onFailure": "block"`
- effects: about $0.01 of model usage on that login (recorded figure from a prior haiku probe: $0.0039 per call); no destructive, public, DNS or billing-plan change; transcripts deleted at cleanup
- bounds: at most 4 runs (one retry each); stop at the first unexpected error
- cleanup: `rm -rf` the probe folder and its `~/.claude/projects/` transcript folder as the same user; absence read-back `test ! -e` on both, run on success and on failure
- stop line: never edit the repo's own `.claude/settings.json` or any user-level settings during the probe; no other model or tool
- lifetime: until this chart's handoff

Approved by the operator 2026-10-21.
