---
name: validation/check-dilutor-liveness
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate dilutor URLs are live.
inputs:
  required:
  - key: site_root
    type: path
    description: Site artifact root.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  - key: ledger_path
    type: path
    description: Network ledger JSON path; its `dilutor_attestations` rows cover challenge and unverified URLs.
  optional: []
  variants: []
---

# Subroutine: validation/check-dilutor-liveness

## Purpose

Confirm every authority dilutor URL answers over one direct HTTP GET, so a dead or challenged dilutor halts the audit before deploy.

## Inputs

- `04-content/dilutors.json` (`pages[].dilutors[].url`)
- `dilutor_liveness_concurrency` from `satellite-network-config.json`
- `dilutor_attestations` from the network ledger
- `strategy.audit_evidence_ttl_days` from `satellite-network-config.json`, read only when a cited URL has an attestation row. An omitted value uses the config schema's default

## Steps

1. Run `scripts/check-dilutor-liveness.ts` with the handoff path.
2. Probe every distinct `pages[].dilutors[].url` with a direct HTTP GET: bounded redirect hops, a timeout per attempt, and up to two retries on timeout, connection failure, or final 5xx. Space retries by the wait list (default 1 s then 2 s). Do not retry other outcomes.
3. Classify each result:
   - `cf-mitigated: challenge` header on any status, or a final 401, 403, or 429: unverified.
   - Timeout or connection failure after the last attempt: unverified.
   - Any other non-2xx status (including persistent 5xx), redirect loop, hop limit, or invalid redirect Location: dead.
4. Mark coverage: a `live` URL is covered. A challenge or unverified URL with an attestation row whose `attested_at` is within `strategy.audit_evidence_ttl_days` of `frozen_time_iso` (or now) is covered, keeps its observed outcome and carries `attested_at`. A dead URL is never covered.
5. Halt naming every URL that is not covered and the pages citing it.

## Outputs

- Per-URL evidence in the audit report: url, final url, status, attempts, citing pages, `error_code` (socket error code on connection failure), and `attested_at` when covered by an attestation.
- `not_covered` (URLs not covered, in row order) and `remedy` (null on pass).
- Challenge detection is `cf-mitigated`-header only, so challenges served without that header are not detected.

## Halt Conditions

- `DILUTOR_LIVENESS_FAILED`
- `DILUTOR_LIVENESS_UNVERIFIED`
- A `DILUTOR_LIVENESS_UNVERIFIED` URL is attested after the operator opens the page themselves: `bun .claude/skills/write-satellite-content/scripts/attest-dilutor.ts <network_id> <url> "<what you saw>"`. The row records the operator's claim and covers the URL for `strategy.audit_evidence_ttl_days`. Nothing proves a person rather than an agent ran the script.
- A `DILUTOR_LIVENESS_FAILED` URL is swapped via `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <failed_url>` then `--at content-review` re-entry; the command covers never-deployed and live networks alike (live citing sites get open entries carrying their deployed snapshot baseline), and a known dead URL on a network that predates withdrawals is recorded by rerunning the same command for it.
- `DILUTORS_MISSING` (names the missing file)
- `DILUTORS_UNREADABLE` (names the file)
- `DILUTORS_INVALID` (names the file and field)
