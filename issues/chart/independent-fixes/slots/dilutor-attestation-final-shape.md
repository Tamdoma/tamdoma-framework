# Proposed final shape: dilutor-attestation (#706), autopilot round 1, A's pick

Corrections from the merged notes are marked [changed] or [new].

1. Record: a `dilutor_attestations` list in the network ledger beside `withdrawn_dilutors`, keyed by the cited `url` (the key `citedDilutorUrls` probes), each row `{url, attested_at, note}` where `note` is the operator's own words on what they saw, non-blank. One operator-run script writes it under the ledger lock. [new] The leaf states the row records the operator's claim; nothing proves a human, not an agent, acted (B D8).
2. [changed] The attest script does not probe (D X2): a script probe cannot check a human observation and `dead` includes timeouts. It refuses a URL not cited in the network and a withdrawn URL.
3. [changed] Expiry: a row counts for `config.strategy.audit_evidence_ttl_days` from `attested_at`, against `frozen_time_iso ?? now` (C, B D3). The leaf names the cost: a deployed network asks the operator again after that window. D X3 dissent recorded: that bound was set for approval of audit evidence, not for a human observation.
4. [changed] The check keeps the observed outcome (`challenge` or `unverified`) on the row and adds an attested marker (D X1, B D5); `checkDilutorLiveness` passes an attested `challenge`/`unverified` row; `dead` is never covered; no new `DilutorOutcome` member, so the render pre-pass halt classification is unchanged. `check-dilutor-liveness.md` inputs gain `ledger_path`.
5. Withdrawn wins: the swap removes any attestation for the URL in the same ledger write (B, C, D X4). Attest refuses a withdrawn URL.
6. Halt text, `check-dilutor-liveness.md` and the runbook send `UNVERIFIED` to attestation and `FAILED` to the swap.
7. Rejected: auto-accept challenge; per-site field; separate network file; probe-bound expiry (a made-up path answers the same challenge, so it never voids, B D1, C); fixed 30 days (no source); swap refuses attested URLs (extra operator step, B D7, D X4); no expiry (dead page behind the challenge stays linked).
8. [new] `checkDilutorLiveness` receives the ledger path and the network config (TTL) from both callers, the audit and the render pre-pass, which today pass only the site root and audit config (`audit-core.ts` `checkDilutorLiveness`, read 2026-11-19).
9. Proof, script only on loopback `Bun.serve`: attested challenge passes in audit and pre-pass; unattested halts; attested URL now 404 halts `FAILED`; expired row halts; attest refuses uncited and withdrawn; swap removes the row. No live call.
