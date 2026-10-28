# Proposed final shape (A's autopilot picks, 2026-10-28)

New since the merged map, marked [new]:
- [new] Measurement: one chain build = 148.0 s, lighthouse 135.9 s (15 page audits), blepsis 11.0 s, renders and plumbing about 1.1 s. Logs: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-verify-time/slots/measure-chain-build-tooltimes.log, /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-verify-time/slots/measure-chain-build-test.log.
- [new] Recorded contrast evidence (contrast-core.ts TextStyleEvidence) has size/weight/colors, no font family.

Forks (full text in /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-verify-time/forks/):
1. chain-evidence: replay real recordings through the existing `audit_evidence_dir`; no live fallback, missing recording refuses naming the capture command; manifest per package state (site-1, site-2, site-2 repaired) with capture command, date, renderer, lighthouse and blepsis versions and `currentBuildInputHashes`; refuse on mismatch before the audited render; capture command is a package script outside every verify lane; `tool_checks` truthful; no extra browser/font check (font assets are bound inputs); exiftool unchanged.
2. build-count [new, A changed position]: no change to the 7 builds; with replay they cost about 8 s total. No run-2 skip, no shared build, no dev-pass removal.
3. lanes-and-loop: rebalance the four rest lists from the post-change log so the longest lane is below today's 255 s rest-b; no pool. Balancing loop = fail-closed replay + chain test timeouts cut from 900 s to about 3x measured + truthful summary; no separate grep guard; per-script duration history recorded for akrogon, off route. Targets: chain leaf proves no lighthouse/blepsis process during framework:verify; lane leaf proves framework:verify below the pre-cutover median 5.95 min on this host (41 green runs 10-24..26) and longest core lane below 255 s, before/after recorded.

Proposed leaves (framework, one issue `merge-verify-time`):
- L1 chain-recorded-audit (fork 1, fork 3 timeouts and summary).
- L2 verify-lane-balance (fork 3 lanes), blocked-by L1: its input is the post-L1 merge log.
