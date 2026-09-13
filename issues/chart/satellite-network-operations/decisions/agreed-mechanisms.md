# Accept the mechanism choices A and B agree on?

## Question
Eight items had more than one fix; both maps picked the same one.

### Carries
Leaves state-authority, consumer-path-and-docs, hash-and-baseline, liveness-settle, site-identity-input, satellite-audit-transport, workers-subfolder-deploy.

## Findings
(both)
- M1 One site-state transition table beside network-paths.ts, imported by ledger.ts, force-reset.ts and a new per-site state writer; the wrapper advances site state after each per-site phase; deploy preflight accepts the state domain-purchase leaves; the missing-build diagnostic becomes a state-contract code.
- M2 One shared treeHash (the anonymizer's), deploy's copy deleted, fail closed on a missing recorded hash, baseline recorded in the ledger phase_log, deploy fixtures built from a real anonymizer run.
- M3 The satellite `_headers` noindex gate is deleted; the pitch lane keeps its own check.
- M4 Liveness: a settle step waits for apex resolution before the first probe; attempts become a config key with a default window of at least 1800 seconds; one shared checkLiveness serves satellite and pitch.
- M5 Site identity: `site_url` is a required string input on the satellite build handoff; the template placeholder fallback becomes a halt. No new manifest input type.
- M6 The audit reads `07-build/dist`; its fixtures are rebuilt to match. The wrapper derives siteRoot from `siteArtifactRoot()` instead of a CLI argument; the two raw `artifact_root` joins go through it; the two doc lines are corrected.
- M7 Lighthouse: `--disable-crash-reporter` in the flags, a dedicated halt code, valid JSON stdout accepted on non-zero exit for that call only.
- M8 Workers deploy: `repo_subdirectory` input; local build root stays `project_root`; Cloudflare root-directory derived from the subdirectory; `deploy.yaml` carries it.

## Resolution
Operator 2026-09-13: "6a". All eight accepted as written. Foreclosed: the alternates per item.
