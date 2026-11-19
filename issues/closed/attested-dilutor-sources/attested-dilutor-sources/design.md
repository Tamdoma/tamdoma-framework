# Design: attested-dilutor-sources

## Binding decisions, verbatim

Copied from the chart `issues/chart/independent-fixes/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Dilutor attestation (#706) (issues/chart/independent-fixes/forks/dilutor-attestation.md, Taken)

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

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the operator's observation is recorded, never judged by a script; scripts check only what has one right answer (cited, withdrawn, row shape, window, outcome class). Proof is script-only on loopback `Bun.serve`; no live call and no challenge bypass.

## Held disagreements

- not a decision, the decision stands. Against forks/dilutor-attestation.md Taken 3 (expiry by `audit_evidence_ttl_days`). D: that bound was set for approval of audit evidence, not for a human's observation of an external page (slots/dilutor-attestation-rebuttal-D.md X3). State: settled by A's pick, dissent standing.
- not a decision, the decision stands. Against forks/dilutor-attestation.md Taken 1 (no probe at attest time). B, C: without a probe a dead or live URL can be attested (slots/dilutor-attestation-rebuttal-B.md D6, -C.md). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`AuditConfig` declares `strategy.audit_evidence_ttl_days`, with fixture configs that lack it updated (leaf review 2026-11-19) (A,C); `checkDilutorLiveness` inputs gain ledger path and network config; covered-row rule; halt classification on "not covered"), `.claude/skills/dev-render-satellite/scripts/render-sites.ts` dilutor pre-pass (passes ledger path and config; halt code and failing-URL list skip attested rows), the network ledger library and `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (`dilutor_attestations`, read-side row parse), one new operator-run attest script, `predeploy-dilutor-swap.ts` (removes the URL's row in the same ledger write), `check-dilutor-liveness.md`, the runbook, and the leaf's tests in `test-audit-satellite-network/test/dilutor-liveness.test.ts`, `dev-render-satellite/test/dilutor-liveness-prepass.test.ts` and `write-satellite-content/test/predeploy-dilutor-swap.test.ts`.

Interfaces: ledger `dilutor_attestations: [{url, attested_at, note}]`, keyed by the cited `url`. Evidence row keeps `outcome` (`live|challenge|unverified|dead`) and gains an attested marker.

Exclusions: no automated browser check, no challenge bypass, no new `DilutorOutcome` member, no swap-side probe.

State changes and consumers: every reader of `DilutorOutcome` rows (`render-sites.ts` pre-pass classification and message) changes only to skip attested rows. Open for the plan: the ledger library's write path under the ledger lock and where the swap's ledger write lives.
