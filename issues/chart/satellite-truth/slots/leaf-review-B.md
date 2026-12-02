# Slot B Leaf Review: satellite-truth

Date: 2026-12-02
Seat: B

Concrete problems found across the three drafted leaves:

---

## Leaf 1 · `provider-site-links` / `provider-site-citations`

1. **Done-criterion 4 Proof cannot prove the remedy text**
   - **Line**: `brief.md` `## Done-criteria`, criterion 4 ("...is refused at assembly with `OUTBOUND_LINK_UNPLANNED`, and its finding carries the remedy 'cite the provider's website host in plain text, no link'... Proof: own test in the content-weaver contract tests plus a repo grep in the implementation report.")
   - **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): `write-satellite-content/scripts/content-weaver-contract.ts` (`assertClaimBindings` / `assertPageLinks`) throws `Error("OUTBOUND_LINK_UNPLANNED: <url>")` and never reads `finding-records.ts` or attaches a `remedy`. Remedies live in `write-satellite-content/scripts/finding-records.ts` (`FINDING_RECORDS.outbound_link_unplanned.remedy`) and are only read by `assemble-page.ts`, `verify-network.ts`, and `finding-records.test.ts`.
   - **Smallest change**: Extend criterion 4's Proof to include asserting `FINDING_RECORDS.outbound_link_unplanned.remedy` (or checking it at assembly/in `finding-records.test.ts`) alongside the empty-geography subdomain test in `content-weaver-contract.test.ts`.

2. **Missing affected test consumer in `design.md` `Owned surfaces`**
   - **Line**: `design.md` `## Leaf architecture`, `Owned surfaces` ("tests and fixtures under `arch-discover-providers/test/` and `write-satellite-content/test/` that the change touches").
   - **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` invokes `buildPoolsMain` on fresh temp directories (`page-records-neg-*`) without staging `00-network/providers.json`. Once `build-pools.ts` halts on absent `providers.json`, that test file breaks outside the listed test directories.
   - **Smallest change**: Add `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` (and any other test invoking `build-pools.ts` without staging `providers.json`) to `Owned surfaces`.

---

## Leaf 2 · `audit-ttl-default` / `audit-ttl-reader`

1. **Done-criterion 2 cannot be proven at the gate as written**
   - **Line**: `brief.md` `## Done-criteria`, criterion 2 ("A configured TTL of 0, -1, 1.5 or a string is refused by the gate with a plain error naming `strategy.audit_evidence_ttl_days`, and by the audit with `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')` as today. Proof: own test per caller.")
   - **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): `admin-satellite-approve/scripts/resolve-gate.ts` (`approveSatelliteGate`) calls `await readSatelliteConfig(networkId)` before reading the TTL. `readSatelliteConfig` (`satellite-ledger.ts`) validates the file with Ajv against `satellite-network-config.schema.json` (`type: "integer", minimum: 1`), which rejects `0`, `-1`, `1.5`, and a string **before** the new TTL reader runs, throwing `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: ... first failing path /strategy/audit_evidence_ttl_days` (slash-delimited JSON Pointer, not `strategy.audit_evidence_ttl_days`, and never reaching the TTL reader). Only `audit-core.ts` (which reads raw JSON via `audit-io.ts:readConfig` without Ajv) reaches the reader with invalid values.
   - **Smallest change**: Change criterion 2 to test `0`, `-1`, `1.5`, and a string directly against the exported TTL reader in `satellite-ledger.ts` (expecting a plain error naming `strategy.audit_evidence_ttl_days`) and against `audit-core.ts` (expecting `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`).

---

## Leaf 3 · `armed-fetch-trap` / `trap-armed-evidence`

1. **Wrong file path named for the fetch-trap preload**
   - **Line**: `brief.md` `## What`, item 1 (`workflow/scripts/satellite-replay-fetch-trap.ts`) and `design.md` `## Leaf architecture`, `Owned surfaces` (`.claude/workflow/scripts/satellite-replay-fetch-trap.ts`).
   - **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): The file lives under `lib/` at `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts`; `.claude/workflow/scripts/satellite-replay-fetch-trap.ts` does not exist.
   - **Smallest change**: Update both paths to `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts`.

2. **Done-criterion 3 Proof ("own test per runner at its trap read") lacks a named export seam on all four runners**
   - **Line**: `brief.md` `## Done-criteria`, criterion 3 ("Proof: own test per runner at its trap read") and `design.md` `## Leaf architecture`, `Runners`.
   - **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): None of the four runners currently exports its trap-read function — `run-satellite-live-replay.ts` and `record-homepage-chain.ts` call `readTrapHits` inline inside `main()`, `run-satellite-update-replay.ts` inside unexported `stageFinalChecks`, and `run-satellite-cadence-capture.ts` inside unexported `stageFinal`.
   - **Smallest change**: State in `design.md` `Runners` that each runner extracts/exports its small trap-check function (including `run-satellite-cadence-capture.ts`'s `stage_error`-guarded check) so each runner's test calls its real trap check directly on a scratch log without running a full replay.

3. **Brittle line number in `design.md` `Owned surfaces`**
   - **Line**: `design.md` `## Leaf architecture`, `Owned surfaces` ("`learnings/LESSONS.md line 102`").
   - **Evidence**: *Better-than-training* (direct inspection, 2026-12-02): Parallel leaves editing `learnings/LESSONS.md` can shift line numbers before this leaf merges.
   - **Smallest change**: Name it as "the `2026-09-29` line naming `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` in `learnings/LESSONS.md`" (matching `brief.md` criterion 6).
