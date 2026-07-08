# Seeded Framework Issue

## User Intent Snapshot

Split off from the Lens-service seed `mockup-serving-contract` (worked in the `tamdoma-lens` repo as the series `issues/open/mockup-serving-contract/`): the framework-repo half of the mockup serving-contract incident. The Lens series fixes the Mockups Worker lookup, differentiates its 404 classes, adds a round-trip check, and settles the serving preconditions. This seed carries the two surfaces the framework repo owns: the published serving contract in the Lens integration guide, and the connector halt vocabulary that currently mislabels a content-lookup failure as an unreachable host.

## Observed Symptom

During the first production publish-lane run (partner `mdc`, project "Calysta EMR"), a fully verified upload served nothing — the Mockups Worker answered a uniform plain-text 404 for every path. Two framework-owned gaps made the failure worse than it had to be:

1. `integrations/lens/README.md` (Publishing Mockups) states only "Files are served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`" — no serving preconditions, no propagation bound, no 404 semantics. The operator had no published contract to check the failure against and burned 45+ minutes probing alternative key shapes.
2. `connectors/publish` Step 5 (Identity Round-Trip, BLOCKING) maps a round-trip mismatch to `HALT: MOCKUP_HOST_UNREACHABLE` with cause `other` (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:70`), while the halt inventory defines `MOCKUP_HOST_UNREACHABLE` as "HTTPS probe of the active partner `mockup_host` failed at the DNS/TLS/HTTP layer" (`.claude/skills/dev-lens-connector/SKILL.md:113`). The host was reachable and TLS-healthy; the halt vocabulary had no name for "reachable Worker, content lookup miss," so the typed halt mislabeled the real failure.

## Expected Behavior

1. The integration guide publishes the serving contract: preconditions (which of active mockup host / registered domain / review link actually gate serving), the propagation bound, and the meaning of Mockups Worker 404s — discoverable before a client deadline, not reverse-engineered during one.
2. The connector's identity-tier failure carries a distinct, correctly-defined halt (or cause) whose documented meaning matches what happened, so the typed halt inventory and a human operator can name the broken precondition immediately.

## Violated Framework Intent

The two-tier liveness contract (reachability probe + identity round-trip) exists precisely to make publish failures nameable. In the incident it *detected* the failure exactly as designed but *named* it wrongly (`MOCKUP_HOST_UNREACHABLE (cause: other)` on a reachable host), and the guide offered no contract to diagnose against. Detection without correct naming leaves the operator in the same blind spot the halt inventory was built to eliminate.

## Recommended Direction

Two independent, parallelizable leaves: (1) publish the serving contract in `integrations/lens/README.md`, sourcing preconditions/propagation/404 semantics from the Lens series' settled outcomes; (2) extend the connector halt vocabulary with a distinct identity-tier failure name — inventory entry in `connector-halt-codes.ts`, SKILL.md halt-table row, publish.md Step 5 mapping, and fixture coverage — so `MOCKUP_HOST_UNREACHABLE` stops being overloaded.

### Issue Series Breakdown

```yaml
series_slug: lens-serving-contract
phases:
  - phase_folder: 01-contract-surfaces
    parallelization_claim:
      files_disjoint: leaf 01 owns integrations/lens/README.md; leaf 02 owns .claude/skills/dev-lens-connector/** — no shared files
      runtime_independent: the guide text and the connector halt vocabulary function independently; neither leaf's change requires the other's to operate
      acceptance_independent: leaf 01 is accepted by the published contract text alone; leaf 02 by halt inventory/prose/fixture agreement alone
    dependency_barrier: 'Cross-repo input, not an intra-series barrier: both leaves consume the serving preconditions and 404-class strings settled by the tamdoma-lens series mockup-serving-contract (leaves 01s and 02p); final wording lands after those settle.'
    is_integration_phase: false
    leaves:
      - leaf_slug: document-serving-contract
        leaf_file: 01p-document-serving-contract.md
        execution_mode: parallel
        summary: Publish the Lens mockup serving contract (preconditions, propagation bound, 404 semantics) in integrations/lens/README.md.
        scope: integrations/lens/README.md Publishing Mockups section (and only cross-links elsewhere in the guide).
        observed_symptom: The guide promises serving at mockup_host/<client_slug>/ with no preconditions, propagation bound, or 404 semantics; the incident had no contract to diagnose against.
        expected_behavior: A publish-lane operator can read preconditions, the propagation bound, and what each Worker 404 class means before or during a failure.
        recommended_direction: Extend the Publishing Mockups section with a serving-contract subsection sourced from the Lens series' settled preconditions and 404 classes; state that domain registration gates review-link/widget origins, not static serving.
        acceptance_criteria: The integration guide documents the serving preconditions and propagation bound, and a serving failure on a reachable host is diagnosable from the guide's 404-class table (seed acceptance line 4, guide half).
        constraints_and_exclusions: No connector prose/code changes (leaf 02); wording of preconditions and 404 classes must match the lens-repo settled contract, named as an open dependency until it lands.
      - leaf_slug: extend-halt-vocabulary
        leaf_file: 02p-extend-halt-vocabulary.md
        execution_mode: parallel
        summary: Give the identity-tier failure (reachable Worker, content lookup miss) its own halt name instead of overloading MOCKUP_HOST_UNREACHABLE.
        scope: .claude/skills/dev-lens-connector — scripts/libraries/connector-halt-codes.ts, SKILL.md halt table, subroutines/connectors/publish.md Step 5, scripts/verify-connector-fixtures.ts.
        observed_symptom: publish.md Step 5 maps a round-trip mismatch to MOCKUP_HOST_UNREACHABLE (cause other) whose documented meaning is an HTTPS-layer probe failure; the incident's reachable-host content miss was mislabeled.
        expected_behavior: An identity round-trip failure halts with a name whose documented meaning matches the failure; MOCKUP_HOST_UNREACHABLE stays reserved for the reachability tier.
        recommended_direction: Add a distinct halt code (e.g. MOCKUP_CONTENT_NOT_SERVED) to the inventory, SKILL.md table, and publish.md Step 5 mapping, with fixture coverage; optionally carry the Worker miss-class header value as halt context.
        acceptance_criteria: Inventory, SKILL.md prose, publish.md mapping, and fixtures agree on the new code; the halt-code-inventory fixture check passes; a reachable-host content miss no longer reports MOCKUP_HOST_UNREACHABLE.
        constraints_and_exclusions: No guide changes (leaf 01); doctor.md reachability semantics unchanged; halt-code prose/code non-divergence rule (SKILL.md:105) must hold.
```

## Acceptance Criteria

- The integration guide documents the serving preconditions and propagation bound, and differentiates the meaning of Mockups Worker 404s (from the parent incident's acceptance).
- A serving failure on a reachable host is distinguishable in the halt detail from an unreachable host.
- Halt-code prose and code do not diverge (existing fixture check green).

## Constraints And Exclusions

- The Lens-service fixes themselves (Worker lookup, 404 differentiation, round-trip check, API serving-state semantics) are the `tamdoma-lens` series `mockup-serving-contract` — out of scope here.
- Final contract wording depends on the lens-repo series settling preconditions and 404-class strings; until then, both leaves plan against the grounded expectation (promoted `partners.mockup_host` + uploaded object; domain registration not a serving precondition; 30s host-cache bound) and mark wording as pending-confirmation.
- CSP remediation stays separately tracked (`integrations/lens/CSP-REMEDIATION.md`).

## Framework Context Anchors

### Skills

- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md`
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`
- `.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts`

### Documentation

- `.claude/docs/reference-index.md`

### Root Artifacts

- `integrations/lens/README.md`
- Parent incident seed (lens repo): `tamdoma-lens/issues/open/mockup-serving-contract.md`

## Doc/Code Tensions

- `publish.md:70` maps identity-tier failure to `MOCKUP_HOST_UNREACHABLE (cause: other)` while `SKILL.md:113` defines that code as HTTPS-layer probe failure — the conflation this seed exists to fix.
- `integrations/lens/README.md` "Files are served … under `/<client_slug>/`" states an unconditional contract the incident proved has unpublished preconditions.
