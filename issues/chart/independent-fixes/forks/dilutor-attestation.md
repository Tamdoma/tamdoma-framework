# Dilutor attestation (#706)

## Question

Q1. What record keeps a live but script-challenged dilutor URL, who writes it, and what proves a human saw it live?

Q2. When does that record stop counting?

Q3. How does the liveness check read it, and what does it record?

Q4. What changes on the swap remedy side?

### Carries

- Signposts: forks/signposts.md (hard limit: no Cloudflare challenge bypass; 3a no new gate; 2a one record per fact).
- .claude/workflow/orchestrator.md Tier 4: no personal-browser tools for agent work.

## Findings

Merged blind notes: slots/dilutor-attestation-merged.md. Probe by A 2026-11-19T03:49Z, curl, no UA: both report URLs and a made-up path on jcadonline.com answer HTTP/2 403 cf-mitigated: challenge (server cloudflare). Cleanup: none (read-only GET). Limits: proves the challenge hides page existence; says nothing about the origin.

Rebuttals: slots/dilutor-attestation-rebuttal-B.md, -C.md, -D.md. A 2026-11-19: `checkDilutorLiveness(siteRoot, config: AuditConfig)` reads neither ledger nor network config today (`audit-core.ts`); `audit_evidence_ttl_days` is read only by `admin-satellite-approve/scripts/resolve-gate.ts`. Proposed final shape: slots/dilutor-attestation-final-shape.md.

## Taken

2026-11-19, A's pick under full autopilot (round 1: 1a 2a 3a; operator words never supplied it). Decided by: signpost 3a (no new script gate; the human's observation is recorded, never judged by a script), the hard limit "no Cloudflare challenge bypass", and orchestrator.md Tier 4; where they are silent, removing over adding.

A live dilutor URL that a script probe sees only as a Cloudflare challenge or a bare 401/403/429 can be kept when the operator attests it, for one configured evidence window; a dead URL is never kept.

Binding decisions:
1. Record: `dilutor_attestations` in the network ledger beside `withdrawn_dilutors`, added to `ledger.schema.json` (closed root), keyed by the cited `url`; row `{url, attested_at, note}`, `note` the operator's own words, non-blank. One operator-run script writes it under the ledger lock; a second attestation for the same URL replaces the row. The script does not probe; it refuses a URL not cited in the network and a withdrawn URL. The leaf states that the row records the operator's claim and nothing proves a person rather than an agent ran the script.
2. Read side: the ledger parser validates every row (shape, parseable `attested_at`, non-blank `note`) and fails loud on a malformed row.
3. Expiry: a row counts for `config.strategy.audit_evidence_ttl_days` from `attested_at`, against `frozen_time_iso ?? now`. Cost stated in the leaf: a deployed network asks the operator again after that window.
4. Check: `checkDilutorLiveness` receives the ledger path and network config from both callers (audit, render pre-pass). Rows keep the observed outcome and gain an attested marker; an attested `challenge`/`unverified` row counts as covered; `dead` is never covered; no new outcome value. Every halt classification reads "not covered", not the raw outcome: the audit's UNVERIFIED-before-FAILED test (`audit-core.ts`), and the pre-pass halt code and failing-URL list (`render-sites.ts`), so a site with one attested challenge row and one dead row halts `DILUTOR_LIVENESS_FAILED` naming only the dead URL. `check-dilutor-liveness.md` inputs gain `ledger_path`.
5. Withdrawn wins: the swap removes any attestation for the URL in the same ledger write.
6. Halt text, `check-dilutor-liveness.md` and the runbook route `UNVERIFIED` to attestation and `FAILED` to the swap.
7. Proof, script only, loopback `Bun.serve`, no live call: attested challenge passes in audit and pre-pass; unattested halts UNVERIFIED; attested URL now 404 halts FAILED; mixed attested-challenge plus 404 halts FAILED naming only the 404 in both callers; expired row halts; re-attestation replaces; malformed row fails loud; attest refuses uncited and withdrawn; swap removes the row.

Pitfalls avoided: treating a challenge as live (dead never covered, mixed-case proof); a forever-kept dead page (configured window); a stale attestation on a withdrawn URL (swap removes it); a hand-edited row passing (read-side parse).

Rejected: auto-accepting challenge (a made-up path on the host answers the same challenge, probe 2026-11-19); an agent browser check (bypass limit, Tier 4); per-site field; separate network file; probe-bound expiry (never voids, B, C); fixed 30 days (no named source); no expiry (D; dead page stays linked); swap refuses attested URLs (C; extra operator step); attest-time probe (B, C; script `dead` includes timeouts and a script cannot check a human's observation, D).

Standing dissent: D, expiry: `audit_evidence_ttl_days` was set for approval of audit evidence, not for a human's observation of an external page (slots/dilutor-attestation-rebuttal-D.md X3). B, C: attest should probe and refuse live/dead.

Final-shape check: slots/dilutor-attestation-final-check-B.md, -C.md, -D.md; corrections folded into items 1, 2, 4, 7 restate the contract and add no mechanism, so no second check.
