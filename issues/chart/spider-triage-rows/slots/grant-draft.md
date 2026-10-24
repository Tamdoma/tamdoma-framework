# Grant draft: leaf triage-rule-table (chart spider-triage-rows)

Status: approved by the operator 2026-10-21. Nothing below has run yet.

- approved: by operator in pane wA:pMT, 2026-10-21, answer "approve both grants, continue autopilot"
- principal: the leaf's implementing seat, and the chart door for the one charting proof, running `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` on this host
- account: the host's Claude Code login used by the `claude` CLI (2.1.306); the driver strips `ANTHROPIC_API_KEY`, so no API key is used
- credential: Claude Code OAuth login held by the `claude` CLI on this host (name only, no value)
- targets: Claude models `claude-sonnet-5-5` (parent, medium) and `claude-opus-5-5` (child pin, high) through `claude -p`
- fixtures: none outside this repo; the driver's replay consumer under `.temp/` is local scratch, removed after each run and checked absent with `ls`
- operations: `capture-page-inventory-ingest.ts --manifest <edge-case bundle or kit/fixtures/modernmedicalfl-g2b-full/manifest.json> --dest <recording case dir>`, which archives HEAD into the replay consumer, runs `bun install`, `validate-handoff.ts` and one `claude -p` session with the Skill tool only
- effects: paid model usage on the operator's Claude plan, about 6-8 minutes per run (recorded 336 s and 450 s); writes only the recording case dir and `.temp/`; no destructive, public, billing-account, DNS or retention effects
- bounds: charting proof 1 run (output to the chart scratchpad, not committed); leaf at most 3 runs (initial plus 2 re-records after repairs); one run at a time
- stop_line: no other model launches, no API key use, no change to the driver, no network target besides the Claude service
- lifetime: until the leaf is merged or closed
