# Intake: local-capture-inputs

## Scope

One leaf under issue area-facts-rerecord: the local case's prep inputs meet write-content prep's stamped-page-plan contract. Plus two steps on main: local-recording-tie-rerecord's blocked-by and its renewal grant.

## Provenance

- Operator: decision relayed by watch t1xw into door t1xr, 2026-11-20 (pasted into this session)
- Leaf blocker: issues/open/area-facts-rerecord/local-recording-tie-rerecord/implementation/report.md `## Operator blocker`

## Source: operator relay t1xw 2026-11-20

Relayed by the watcher, not typed in this door:

```text
Watch: thanks, #768 confirmed; domain-ready-command and capture-inputs-stamped are back at merge. New operator decision (operator delegated these to the watch today: fix without asking): local-recording-tie-rerecord failed blocked@implement. Its N1 capture (1 capture-local.ts --case local, max 7 sessions) is used up: S4 write-content prep halted because the local case's capture inputs have no ia.md Page Hierarchy tree and page-plan routes don't match the stamped page-plan contract (same drift as #761; capture-inputs-stamped covers only capture-website.ts --case rewrite). Decisions: (1) chart a new inputs leaf that brings the local case's prep inputs to write-content prep's stamped-page-plan contract (capture-inputs-stamped is already at merge, so do not reopen it), and add it to local-recording-tie-rerecord's blocked-by; (2) record a renewal grant with the same bound as N1: one more capture-local.ts --case local invocation from S1, at most 7 sessions, evidence root outside the run-check TMPDIR (Tamdoma/akrogon#145), effective once the inputs leaf merges, other stop_line terms unchanged. Hand the inputs leaf to me; I resume local-recording-tie-rerecord after it merges. Leaf blocker: issues/open/area-facts-rerecord/local-recording-tie-rerecord/implementation/report.md Operator blocker.
```

## Agent findings

- capture-local.ts `localPrepHandoff` is `prepHandoff('rewrite')` with only `wireframes_path` swapped to `local/inputs/wireframes`; `localRewritePrepHandoff` builds on it. So after capture-inputs-stamped the local case reads the rewrite case's stamped page plan, IA tree and meta mapping.
- P1 (forks/charting-proofs.md): on capture-inputs-stamped head f729db0d8a, Step 4 exits 0 with six pages, Step 5c exits 1 in `readWireframes` over `local/inputs/wireframes`, and exits 0 over the rewrite case's set. The remaining drift is the local wireframe set, still the old per-type shape.
- The only TypeScript under `.claude/` naming `local/inputs` is capture-local.ts, so no replay reads the set.
- The SAB case has the same old-shape wireframes; no grant covers it (local grant stop_line: never run --case sab).
