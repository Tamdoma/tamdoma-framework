---
name: admin-satellite-approve
aliases:
  - satellite-approve
  - admin-pbn-approve
  - pbn-approve
description: |
  Approves a satellite network at the network-human-gate checkpoint after deploy-readiness passes. Runs scripts/resolve-gate.ts, which requires overall_status pass, enforces the strategy.audit_evidence_ttl_days freshness window so stale audit evidence is never approved, writes gate_opened_at when absent, resolves the checkpoint gate with the approve action, and records current_state approved for the network.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
argument-kind: positional
user-invocable: true
intent_id: approve
---

# admin-satellite-approve

Approves the existing framework checkpoint for the satellite-network human gate.

## Input

- `network_id`
- `--max-network-spend <usd>` and `--max-account-spend <usd>`, required together only under the renderer ledger contract when an affected `new` site has no ready domain yet; approving them is approving the purchase caps.
- `--from-recorded-intent <network_id>`: approve against the gate intent a 0.4.0 reject recorded on the last update cycle instead of operator re-review. Takes no caps flags.

The command receives `network_id` as `$ARGUMENTS`, or `--from-recorded-intent` plus the network id.

## Intent Approval

`--from-recorded-intent` runs two independent steps; each is skipped when already done, so crash reruns are safe.

1. While a checkpoint gate is pending: the script requires `gate_intent` on the last update cycle (`GATE_INTENT_MISSING` when absent), refuses `GATE_INTENT_MISMATCH` on the first difference between the cycle's open sites and the recorded site set or between current and recorded build-record/dist hashes, then delegates to the same approval as the normal path — readiness, TTL, review checks, purchase rules, gate resolve, state write. It never takes caps, so a cycle whose pending sites include a `new` site is approved through the normal run — the script halts `PURCHASE_CAPS_MISSING` naming it before any quote read or write; passing caps flags halts `FROM_RECORDED_INTENT_TAKES_NO_CAPS` before any write.
2. While the intent is still set: it clears `gate_intent` only when the gate file is gone and state.md shows satellite-network-v2 bound to this network past `network-human-gate` with `phase_entered_at` after `recorded_at`. A remaining stopped gate refuses `INTENT_GATE_STOPPED`; any other leftover gate or a state.md that never advanced refuses `INTENT_CONSUME_BLOCKED`. Once the intent is consumed the invocation is a no-op success.

## Process

1. Run
   `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/admin-satellite-approve/scripts/resolve-gate.ts <network_id> [--max-network-spend <usd> --max-account-spend <usd>]`
   ; the gate must carry the operator prompt's stamp (the UserPromptSubmit hook writes it while the gate awaits), an unstamped gate refuses `SATELLITE_APPROVAL_UNSTAMPED`. When a pending site is `new`, run without caps first: the script prints each domain's registration and yearly renewal quote, the prior spend and the per-account totals, then halts `PURCHASE_CAPS_MISSING`; show the printed figures to the operator, ask for caps, run again with them.
2. The script requires `overall_status: pass`.
3. The script enforces `strategy.audit_evidence_ttl_days`.
4. The script writes `gate_opened_at` if absent.
5. The script calls `resolveCheckpointGate({ action: "approve", phase: "network-human-gate", owner: "admin-satellite-approve", proof })` carrying the gate's prompt stamp as proof (`--from-recorded-intent` carries the recorded intent's `recorded_at` instead). This gate declares `approval_skill`; the generic `approve-checkpoint.ts` script refuses it naming this skill, so this is the only approval path.
6. The script records `current_state: approved`.

Under the renderer ledger contract, approval is review-bound: the script also verifies audited, recorded and current dist tree hashes are equal for every site, each site has a fresh passing `review_results` entry, `repairs` is empty, and `p2_coverage` covers every pair sharing a sitemap page kind per region. A body edited after its review binding refuses `SATELLITE_BODY_BINDING_STALE`; re-enter `content-review` to rebind.

The renderer branch also owns the purchase approval (single producer). When any affected site carrying a planned non-deferred domain lacks a ready domain — a `new` site that will POST or an `existing` site that will adopt — the script records `purchase_approval` (gate handoff id, planned names, assigned accounts, and caps when given) on the ledger through `updateNetworkLedger`. The caps flags are required only when a pending site is `new`-mode and must be given together as finite positive numbers; missing or malformed caps halt `PURCHASE_CAPS_MISSING` before the gate resolves. On approval the script prints each site's planned name, assigned account and the caps before recording. When a pending site is `new`-mode the script reads today's registry quotes through the Registrar tokens before caps are typed — an unreadable or rejected quote halts `EARLY_CHECK_FAILED` — and supplied caps must cover both the registration total including prior spend and the yearly renewal total; a breach halts `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` naming the failed total. When every affected domain is already ready, caps are not needed, no `purchase_approval` is written, and purchase completes with no POST.

## Must Not

- Call `setCheckpointGate`
- Import `hook-state.ts` helpers other than `getCheckpointGate` and `resolveCheckpointGate`
- Approve stale audit evidence
- Approve a frozen 0.3.0 ledger; the script refuses it (SATELLITE_APPROVAL_REFUSED) and only shutdown acts on frozen networks
