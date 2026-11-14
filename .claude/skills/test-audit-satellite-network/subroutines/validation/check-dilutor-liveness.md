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
  optional: []
  variants: []
---

# Subroutine: validation/check-dilutor-liveness

## Purpose

Confirm every authority dilutor URL answers over one direct HTTP GET, so a dead or challenged dilutor halts the audit before deploy.

## Inputs

- `04-content/dilutors.json` (`pages[].dilutors[].url`)
- `dilutor_liveness_concurrency` from `satellite-network-config.json`

## Steps

1. Run `scripts/check-dilutor-liveness.ts` with the handoff path.
2. Probe every distinct `pages[].dilutors[].url` with one direct HTTP GET: bounded redirect hops, a timeout per attempt, and one retry on timeout, connection failure, or final 5xx.
3. Classify each result:
   - `cf-mitigated: challenge` header on any status, or a final 401, 403, or 429: unverified.
   - Any other non-2xx status, timeout, connection failure, redirect loop, or hop limit: dead.
4. Halt naming every offending URL and the pages citing it.

## Outputs

- Per-URL evidence in the audit report: url, final url, status, attempts, and citing pages.
- Challenge detection is `cf-mitigated`-header only, so challenges served without that header are not detected.

## Halt Conditions

- `DILUTOR_LIVENESS_FAILED`
- `DILUTOR_LIVENESS_UNVERIFIED`
- A `DILUTOR_LIVENESS_FAILED`/`DILUTOR_LIVENESS_UNVERIFIED` URL is swapped via `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <failed_url>` then `--at content-review` re-entry; the command covers never-deployed and live networks alike (live citing sites get open entries carrying their deployed snapshot baseline), and a known dead URL on a network that predates withdrawals is recorded by rerunning the same command for it.
- `DILUTORS_MISSING` (names the missing file)
- `DILUTORS_UNREADABLE` (names the file)
- `DILUTORS_INVALID` (names the file and field)
