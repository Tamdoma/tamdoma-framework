# Issue: opus-effort-tiers

- [opus-effort-pins](opus-effort-pins/brief.md): Pin every skill, slot and template to `claude-opus-5-5` with its approved effort, and make contracts-verify enforce the assignment through an expected-assignment oracle.
- [effort-dispatch-guard](effort-dispatch-guard/brief.md): Block dispatches that cannot run at their pin (env override, lower cap, old host, unavailable model, slot/worker mismatch) and record per-dispatch evidence of effective model, effort and host version before completion is accepted.
- [satellite-generator-opus](satellite-generator-opus/brief.md): Move the write-satellite-content API generator to Opus 5.5 at low effort with no sampling fields, text-only block handling, deterministic fixture re-keying and recorded request/response model evidence.
