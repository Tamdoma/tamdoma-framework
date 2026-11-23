---
name: admin-satellite-reject
aliases:
  - satellite-reject
  - admin-pbn-reject
  - pbn-reject
description: |
  Rejects selected satellite-network sites with explicit halt reasons or freezes the whole network at the human gate. On a 0.3.0 ledger, or a 0.4.0 ledger with no update cycle, site-level rejection writes per-site halt_reason, marks each site halted, and resolves the checkpoint gate with approve so accepted sites continue; whole-network rejection resolves the gate with stop. On a 0.4.0 ledger with an update cycle, rejection records the gate intent first, discards still-open named sites through admin-satellite-discard, halts named sites outside the cycle, resolves the gate with stop only, and prints a one-line JSON receipt. Regenerates STATUS.html and never clears stopped checkpoint gates without the operator typing RESUME.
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
intent_id: reject_or_halt
---

# admin-satellite-reject

Rejects selected sites with explicit halt reasons or freezes the whole network.

## Input

- `network_id`
- `reason`
- Optional site ids

The command receives `network_id`, `reason`, and optional site ids as `$ARGUMENTS`.

## Process

1. Run `scripts/resolve-gate.ts <network_id> <reason> [site_ids...]`.
2. On a 0.3.0 ledger, or a 0.4.0 ledger with no update cycle, the script keeps 0.3.0 behavior: named sites get `halt_reason` and state halted, the gate resolves `approve` when sites were named else `stop`, and stdout is `DONE`. The partial approve needs the gate's operator prompt stamp like the approve skill does; an unstamped gate halts `SATELLITE_APPROVAL_UNSTAMPED`.
3. On a 0.4.0 ledger with an update cycle, the script first validates that every named site exists in the ledger (`SATELLITE_SITE_NOT_FOUND` writes nothing), then records the cycle's `gate_intent` before any site change: open named sites become `discard_sites`, other named sites become `halt_sites`, and each remaining open site is pinned with its build-record and dist hashes after passing the review-evidence check over those sites. A rerun with the same sites reuses the recorded intent; different sites refuse `GATE_INTENT_MISMATCH`. A kept site whose body no longer matches its review binding refuses `SATELLITE_BODY_BINDING_STALE` before the intent is recorded; re-enter `content-review` to rebind.
4. Still-open `discard_sites` run `admin-satellite-discard`; `halt_sites` get `halt_reason`. The gate resolves `stop` only while pending, never `approve`, because the discard deleted the review envelope.
5. The script prints `{"network_id","cycle_id","discarded","halted","reenter"}` as one JSON line. `reenter` is `review-prep` while open sites remain to re-review, `null` when every open site was named.
6. Regenerate STATUS.html through the satellite-network wrapper.

## Must Not

- Resolve the checkpoint gate with `approve` on the 0.4.0 update-cycle path
- Change site bytes before the gate intent is recorded
- Invent a satellite network-specific gate store
- Clear stopped checkpoint gates without the operator typing `RESUME`
