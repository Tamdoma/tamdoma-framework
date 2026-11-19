# Brief: attested-dilutor-sources

## What

The operator can keep a cited dilutor URL that a script probe sees only as a Cloudflare challenge or a bare 401/403/429. One operator-run script writes a `dilutor_attestations` row `{url, attested_at, note}` to the network ledger. The liveness check (`checkDilutorLiveness`, run by the audit and the render pre-pass) counts an attested challenge or unverified row as covered for `strategy.audit_evidence_ttl_days`, never covers a dead URL, and keeps the observed outcome on the row. The dilutor swap removes the URL's attestation in the same ledger write. Halt text and the runbook send `UNVERIFIED` to attestation and `FAILED` to the swap.

## Why

A live source behind a Cloudflare challenge halts the audit and render with `DILUTOR_LIVENESS_UNVERIFIED`, and the only remedy is a permanent network-wide swap of a page that is live (Tamdoma/tamdoma-framework#706).

## Done-criteria

1. On a loopback `Bun.serve` network fixture: an attested challenge URL passes in the audit and in the render pre-pass; an unattested one halts `DILUTOR_LIVENESS_UNVERIFIED`; an attested URL that now answers 404 halts `DILUTOR_LIVENESS_FAILED`; a site with one attested challenge URL and one 404 URL halts `DILUTOR_LIVENESS_FAILED` naming only the 404 URL, in both callers; a row past `audit_evidence_ttl_days` (against `frozen_time_iso ?? now`) no longer covers. Proof: the leaf's own cases in `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` (audit) and `bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` (render pre-pass), red first (leaf review 2026-11-19) (A,C,D).
2. The attest script refuses a URL not cited in the network and a withdrawn URL, replaces an earlier row for the same URL, and requires a non-blank note; a ledger with a malformed attestation row (shape, unparseable `attested_at`, blank note) fails loud on read; the ledger schema accepts the list. Same proof form.
3. A dilutor swap of an attested URL leaves no attestation row for it. Proof: the leaf's own case in `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` (leaf review 2026-11-19) (A).
4. The halt messages, `check-dilutor-liveness.md` and the runbook name attestation for `UNVERIFIED` and the swap for `FAILED`, and state that a row records the operator's claim. Read by the reviewing seat.
