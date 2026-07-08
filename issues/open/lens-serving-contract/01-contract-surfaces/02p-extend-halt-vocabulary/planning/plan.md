# Planning Brief

Parent seed: `issues/open/lens-serving-contract.md`
Series: `issues/open/lens-serving-contract/`
Phase: `01-contract-surfaces`
Issue root: `issues/open/lens-serving-contract/01-contract-surfaces/02p-extend-halt-vocabulary/`

## User Intent Snapshot

Extend the dev-lens-connector halt vocabulary with a distinct identity-tier failure for a reachable Worker whose content lookup misses, instead of overloading `MOCKUP_HOST_UNREACHABLE`.

- Requested change: give "reachable Worker, content not served" its own halt name across the inventory, the SKILL.md halt table, and the publish Step 5 mapping, with fixture coverage.
- Outcome sought: the typed halt a publish-lane failure raises has a documented meaning that matches what happened; `MOCKUP_HOST_UNREACHABLE` stays reserved for the reachability tier (DNS/TLS/HTTP probe failures).
- Why this matters now: in the production incident the connector halted correctly but named the failure "unreachable" on a reachable, TLS-healthy host with cause `other` — the operator lost diagnosis time to a mislabel the vocabulary forced.
- Constraints and exclusions: no integration-guide changes (leaf 01); `doctor.md` reachability semantics unchanged; the prose/code non-divergence rule for halt codes must hold.
- Decision trigger: operator approval of the synthesized planning brief advances this leaf to implementation planning.

## Observed Symptom

`connectors/publish` Step 5 (Identity Round-Trip, BLOCKING): "A round-trip mismatch is `HALT: MOCKUP_HOST_UNREACHABLE` with cause `other` and the mismatch detail" (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:70`). But the halt inventory defines that code as "HTTPS probe of the active partner `mockup_host` failed at the DNS/TLS/HTTP layer" (`.claude/skills/dev-lens-connector/SKILL.md:113`), and the probe's cause taxonomy is `dns | tls | timeout | other` — HTTPS-layer classifications (`.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts:8`). In the incident the host was reachable and TLS-healthy; the identity tier failed on content, and the halt vocabulary had no name for it.

## Expected Behavior

An identity round-trip failure on a reachable host halts with a distinct code (working name `MOCKUP_CONTENT_NOT_SERVED`) whose documented meaning is "the mockup host answered, but the served content did not match/contain the published upload — the Worker's content lookup or the serving preconditions are at fault," with operator guidance pointing at the serving contract (leaf 01's subsection) and the Worker's miss-class header when present. `MOCKUP_HOST_UNREACHABLE` remains exclusively the reachability tier.

## Scope Of The Leaf

- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` — add the code to `CONNECTOR_HALT_CODES`.
- `.claude/skills/dev-lens-connector/SKILL.md` — halt-table row (meaning + operator action); any two-tier liveness prose that enumerates halt outcomes.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Step 5 mapping rewritten to the new code; mismatch detail enriched with the Worker miss-class header value when the response carries one.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — the `halt-code-inventory` check covers SKILL.md automatically (`:372`); add fixture coverage for the new halt path if the runner models publish-tier gates.

## Non-Goals

- No change to `doctor.md` or the reachability probe (`probe-mockup-host.ts`) — the `dns | tls | timeout | other` taxonomy stays the reachability tier's own.
- No integration-guide text (leaf 01).
- No new runner commands or `integrations/lens/` code — the halt is raised by the skill's publish subroutine logic, not the upload runner.
- No renaming of existing halt codes (churn without diagnostic gain).

## Deliverables

- New halt code in the inventory with type-level inclusion (`ConnectorHaltCode` union updates automatically from the const array).
- SKILL.md halt-table row; publish.md Step 5 mapping; consistency across every prose surface that enumerates halt codes.
- Fixture/verification coverage: `verify-connector-fixtures.ts` passes, including its SKILL.md-mentions-every-code check.
- Halt context contract: the mismatch detail carries the fetched URL, expected content marker, and the Worker's miss-class header value when present.

## Inputs Reviewed

- Parent seed `issues/open/lens-serving-contract.md` and the lens-repo incident seed (tertiary scope item).
- `.claude/docs/reference-index.md` rows for `dev-lens-connector`.
- Live surfaces: `SKILL.md` (halt inventory table, `:105` non-divergence rule, `:113` row), `subroutines/connectors/publish.md` (Step 5), `subroutines/connectors/doctor.md` (probe semantics, `:68`), `subroutines/connectors/provision.md` (`:98` — precedent for *not* overloading `MOCKUP_HOST_UNREACHABLE`), `scripts/libraries/connector-halt-codes.ts`, `scripts/verify-connector-fixtures.ts` (`:372`), `scripts/probe-mockup-host.ts`.

## Findings

- The codebase already enforces exactly the discipline this leaf extends: `provision.md:98` explicitly forbids mapping refresh failures to `MOCKUP_HOST_UNREACHABLE` ("that code is reserved for the HTTPS probe") — Step 5's mapping is the one surviving violation of the reservation.
- The halt inventory is a typed const array with a fixture check that fails when SKILL.md omits any code (`verify-connector-fixtures.ts:372`) — adding a code without its SKILL.md row is mechanically caught; prose surfaces beyond SKILL.md are not, so publish.md consistency is a manual checklist item.
- Halt reports already carry structured context (`ConnectorHalt.context`, command/args/status per `SKILL.md:105`), so the miss-class header value slots into the existing context shape without new machinery.
- Cross-repo dependency: the miss-class header (`X-Lens-Mockups-Miss`) is the lens series leaf 02p's contract; the halt must treat it as optional context (present when the fixed Worker replies, absent against older deployments) — the halt itself must not *require* it.

## Recommended Direction

Add one top-level halt code (working name `MOCKUP_CONTENT_NOT_SERVED`) rather than a new `cause` under `MOCKUP_HOST_UNREACHABLE`: the two failures demand different operator actions (DNS/CNAME repair vs serving-contract diagnosis), the inventory's own precedent (`provision.md:98`) treats code identity as the reservation boundary, and a cause-level split would leave the misleading code name in every report. Map publish Step 5's mismatch to it; keep the probe taxonomy untouched; document the operator action as "consult the serving contract (integration guide) and the miss-class header carried in the halt context."

## Decision Framing

- New top-level code vs new cause under the existing code? Framed above; recommend top-level. Consultants should verify no consumer pattern-matches on the halt-code set in a way that makes additions breaking (grounded expectation: the const array is the single source and additions are non-breaking).
- Working name: `MOCKUP_CONTENT_NOT_SERVED` vs `MOCKUP_IDENTITY_MISMATCH`? The former names the observable; the latter names the contract tier. Small fork for synthesis; default to the observable.
- Does the round-trip *content mismatch* (served bytes ≠ expected) share the code with *404 on the fetched path*? Both are identity-tier failures on a reachable host; recommend one code with the distinction carried in context (`status` + miss-class), not two codes.

## Detailed Checklist

- [ ] `connector-halt-codes.ts`: add the code to `CONNECTOR_HALT_CODES` (position: with the mockup-host group).
- [ ] `SKILL.md`: halt-table row — meaning ("host reachable; served content missing or mismatched against the verified upload"), operator action (serving-contract diagnosis; include miss-class header value when present); update any prose enumerating publish-tier halts.
- [ ] `publish.md` Step 5: mismatch → new code; halt detail contract: fetched URL, expected marker, HTTP status, optional `X-Lens-Mockups-Miss` value; drop the `cause: other` language.
- [ ] Sweep for other `MOCKUP_HOST_UNREACHABLE` mentions that describe identity-tier failures (grounded so far: only publish.md Step 5; verify with a skill-wide grep).
- [ ] `verify-connector-fixtures.ts`: confirm the inventory check passes; add a fixture asserting the publish-tier halt shape if the fixture runner covers that gate (grounded: it covers halt-path contracts — extend in kind).
- [ ] Verification: run the fixture runner; grep-based prose/code consistency check across SKILL.md + subroutines.
- [ ] Preservation constraints: `doctor.md` probe flow and its exact operator prompt untouched; existing halt codes and their meanings untouched; `provision.md:98` reservation language remains true afterward.

## Acceptance Criteria

- Inventory, SKILL.md table, publish.md mapping, and fixtures agree on the new code; the halt-code-inventory check passes.
- A reachable-host content miss reports the new code with actionable context — never `MOCKUP_HOST_UNREACHABLE` — satisfying the parent acceptance line ("a serving failure on a reachable host is distinguishable in the halt detail from an unreachable host").
- `MOCKUP_HOST_UNREACHABLE`'s documented meaning is exclusively reachability-tier after the change.

## Constraints And Exclusions

- Halt-code prose and code must never diverge (`SKILL.md:105`) — every enumeration surface updates in the same change.
- The miss-class header is optional input (cross-repo, lens leaf 02p); the halt works without it.
- Files disjoint from leaf 01: nothing under `integrations/lens/`.

## Done Means

The next identity round-trip failure halts with a name whose documented meaning matches the failure, carrying enough context (URL, status, miss class when present) that the operator's first action is diagnosis, not vocabulary archaeology.

## Grounding Anchors

- `.claude/docs/reference-index.md` - grounding index; `dev-lens-connector` rows consulted (coverage: partial — unrelated skills/workspaces not consulted).
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` - the typed inventory this leaf extends.
- `.claude/skills/dev-lens-connector/SKILL.md` - halt table (`:113`), non-divergence rule (`:105`).
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - Step 5 mapping (`:70`), the violation being fixed.
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` - `:98`, the reservation precedent the fix completes.
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` - reachability-tier semantics preserved (`:68`).
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - halt-code-inventory check (`:372`) and fixture patterns to extend.
- `.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts` - the `dns | tls | timeout | other` taxonomy that stays reachability-only.

## Doc/Code Tensions

- `publish.md:70` maps an identity-tier failure to a code whose `SKILL.md:113` definition is HTTPS-layer probe failure — the conflation this leaf removes.
- `provision.md:98` asserts the code "is reserved for the HTTPS probe" while `publish.md:70` violates that reservation — after this leaf, the reservation statement becomes globally true.

## Addendum Log

- 2026-07-08: Leaf materialized from parent seed `issues/open/lens-serving-contract.md` (split from the lens-repo incident seed) during series import; no grill round ran.
