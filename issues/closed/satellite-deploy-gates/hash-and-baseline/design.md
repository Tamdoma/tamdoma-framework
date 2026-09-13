# Design: hash-and-baseline

## Binding decisions, verbatim

### mech
Operator 2026-09-13: "6a". M1 One site-state transition table beside network-paths.ts, imported by ledger.ts, force-reset.ts and a new per-site state writer; the wrapper advances site state after each per-site phase; deploy preflight accepts the state domain-purchase leaves; the missing-build diagnostic becomes a state-contract code. M2 One shared treeHash (the anonymizer's), deploy's copy deleted, fail closed on a missing recorded hash, baseline recorded in the ledger phase_log, deploy fixtures built from a real anonymizer run. M3 The satellite `_headers` noindex gate is deleted; the pitch lane keeps its own check. M4 Liveness: a settle step waits for apex resolution before the first probe; attempts become a config key with a default window of at least 1800 seconds; one shared checkLiveness serves satellite and pitch. M5 Site identity: `site_url` is a required string input on the satellite build handoff; the template placeholder fallback becomes a halt. No new manifest input type. M6 The audit reads `07-build/dist`; its fixtures are rebuilt to match. The wrapper derives siteRoot from `siteArtifactRoot()` instead of a CLI argument; the two raw `artifact_root` joins go through it; the two doc lines are corrected. M7 Lighthouse: `--disable-crash-reporter` in the flags, a dedicated halt code, valid JSON stdout accepted on non-zero exit for that call only. M8 Workers deploy: `repo_subdirectory` input; local build root stays `project_root`; Cloudflare root-directory derived from the subdirectory; `deploy.yaml` carries it. Foreclosed: the alternates per item.

### coverage
Operator 2026-09-13: "5a". Add the anonymize -> deploy row and a producer-side contract test. Foreclosed: a derived dependency-graph tool.

### provenance
Operator 2026-09-13: "2a". Dropped. Accepted risk: edits to the built folder after the build are not detected; the fail-closed hash and the required site_url input cover the observed deploy blockers. Foreclosed: a rebuild-and-compare gate and an enrichment record.

### group
Operator 2026-09-13: "7a". Six issues, nine leaves. Foreclosed: one issue per report.

### Standing creation-locked design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: the chunk terminology above refers to this leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned: preflight hash and headers checks, dist-tree-hash.ts deletion, ledger baseline read, the blueprint contract row, deploy fixtures and the contract test. Exclusions: rebuild-and-compare (dropped, accepted risk), state checks (satellite-ledger-contract).
