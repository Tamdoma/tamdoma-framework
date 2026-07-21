# Seeded Issue

## User Intent Snapshot

An operator ran a satellite-network (PBN) build to its single human checkpoint,
the `network-human-gate`, following the blueprint's declared on-disk layout for
where network state and artifacts live. They expected the framework's own
approval script to read the network it had just built. Instead the approval
path resolved the network root to a location that does not exist under the
declared layout, so the ledger, deploy-readiness, and config reads targeted
absent files, and the gate could not be resolved without editing framework
software. The operator wants network-root resolution to derive from the one
layout the blueprint declares, consumed identically by runtime code and tests.

## Observed Symptom

The satellite-network blueprint declares two canonical roots for a network:
control state (ledger, approvals, run metadata) under
`.spec/workspaces/seo/satellite-network/<network_id>/`, and hard project-root
artifacts (build output, per-site audits, network-level `09-network/`) under
`seo/satellite-network/<network_id>/`.

The runtime helper that the human-gate approval path calls to read the ledger,
the network deploy-readiness artifact, and the network config resolved every one
of those to a single root of the shape
`.spec/workspaces/seo/deliverables/seo/satellite-network/<network_id>/` — a third
path that matches **neither** declared root (it interposes a `deliverables/seo`
segment no canonical root contains). On a network built to the declared layout,
each read therefore targeted a nonexistent file: the deploy-readiness lookup, the
ledger lookup, and the config lookup all pointed outside the real network.

The failure surfaces only at the terminal checkpoint. The approval script cannot
see a correctly-built, passing network, so the blueprint's one gate cannot be
resolved without hand-editing the framework helper — and, observed alongside, the
checkpoint-gate hook state had to be reconstructed from the orchestrator state
snapshot because it had desynced across sessions.

## Expected Behavior

Network-root resolution used by any runtime consumer (ledger reader,
deploy-readiness reader, config reader, gate resolver) must resolve to the roots
the blueprint declares: control state under the workspace `.spec` runtime root
for that network, and hard artifacts under the project-root network directory. A
network built to the declared layout must be readable — and therefore
approvable at the human gate — by the framework's own scripts, with no artifact
relocation and no framework-code edit.

## Violated Intent

The blueprint documents a deliberate two-root split (control state vs
project-root artifacts) as the contract every consumer resolves against. The
approval helper instead carries its own hardcoded root string that honors
neither declared root, so the component responsible for reading the network at
its single gate is the one component that cannot locate it. The gate fails
closed on a structurally unreachable path rather than on any real readiness
signal, and the only escape is to edit framework code or move
correctly-placed artifacts to match the buggy path — inverting the declared
layout.

## Why This Is Systemic

This is not a mistuned value or a one-network placement error. The wrong root
string is hardcoded identically in the shared runtime helper **and** in the
framework's own blueprint-integration and resume/reset test fixtures, which
construct fixture networks at that same nonexistent-in-practice root and then
assert the helper reads them. Runtime and tests share the defect and mutually
validate it: the regression suite is structurally incapable of catching the
drift because its fixtures encode the same drift. Any network built to the
documented layout false-fails the approval read identically, and any local fix
to the helper alone either regresses those fixtures or is silently reverted when
the fixtures reassert the bad path.

It is the path-resolution analogue of a fixture-coupling defect class already
seeded: here the coupling is not to live runtime state but to a hardcoded layout
string that diverges from the blueprint's declared layout, with the tests
pinning the divergence in place.

## Broken Systemic Contract

Network-root resolution must have a single canonical source derived from the
blueprint's declared layout, and every consumer — runtime scripts and test
fixtures alike — must resolve through it. The framework breaks this by
duplicating the network root as independent hardcoded path strings, one of which
diverges from the declared layout, while the test fixtures pin the divergent
string as the asserted-correct shape. A layout the blueprint documents but no
resolver enforces is not a contract; it is a comment the code is free to ignore.

## Scope Of The Problem

- The runtime helper that resolves the network root for ledger, deploy-readiness,
  and config reads, and every consumer that inherits that resolution at the human
  gate.
- The framework test fixtures that construct networks at the divergent root and
  assert the helper reads them, making the regression suite blind to the drift.
- The absence of a single canonical network-root resolver tied to the blueprint's
  declared two-root layout, which is what lets independent hardcoded strings drift
  in the first place.

Out of scope: the hook-state checkpoint-gate desync observed during the same
approval (a separate durability concern, noted but not folded in); and
remediation of any one consumer network's helper edit, which is local and tracked
separately.

## Recommended Direction

1. **Single canonical resolver.** Introduce one shared network-root resolver that
   derives both roots from the blueprint's declared layout — control state via the
   workspace `.spec` runtime path for the network, hard artifacts via the
   project-root network path — and route every runtime consumer (ledger,
   deploy-readiness, config, gate resolver) through it. Remove every hardcoded
   `deliverables/seo/satellite-network` root from runtime code.

2. **Bind the tests to the same resolver.** Re-point the framework's
   blueprint-integration and resume/reset fixtures to construct networks at the
   canonical roots via the shared resolver, so a runtime regression to a divergent
   path fails CI. Add a resolver-vs-layout assertion that fails if either resolved
   root stops matching the blueprint's declared layout, so future drift is caught
   at the source rather than discovered at a consumer's human gate.

The durable fix is a single resolver consumed by runtime and tests; a
runtime-only patch that leaves the fixtures encoding the divergent path is not
durable, because the fixtures will reassert it.

## Acceptance Criteria

- The ledger, deploy-readiness, and config reads used by the human-gate approval
  resolve to the blueprint's declared control and artifact roots for a real
  network, with no artifact relocation.
- No occurrence of a `deliverables/seo/satellite-network` network root remains in
  runtime code or in test fixtures.
- A network built to the declared layout is approvable at the human gate without
  editing framework code or moving its artifacts.
- The framework fixtures construct networks at the canonical roots through the
  shared resolver, so a runtime regression to a divergent root fails CI rather
  than passing.
- A regression assertion pins each resolved root to the blueprint's declared
  layout, failing if runtime resolution and declared layout diverge.

## Constraints And Exclusions

- Do not "fix" this by relocating a network's correctly-placed artifacts into a
  `deliverables/seo/...` path to match the divergent helper; that inverts the
  blueprint's declared layout and spreads the defect to consumer data.
- Do not resolve it by editing individual consumer scripts in isolation while
  leaving the fixtures encoding the divergent root; that leaves the regression
  suite blind and the fix non-durable.
- Framework-owned surface: the fix belongs upstream in the shared resolver and
  fixtures, or a local edit is overwritten on the next `admin-factory-update`.
- Any local unblock applied to a specific consumer network's helper is
  remediation, tracked separately, not part of this systemic fix.
- The concurrently-observed checkpoint-gate hook-state desync is a distinct
  concern and out of scope for this issue.

## Sanitized Evidence Summary

- On a satellite network built to the blueprint's declared layout, the
  human-gate approval helper resolved the network root to a
  `.spec/workspaces/seo/deliverables/seo/satellite-network/<id>` path present in
  neither declared root, so the ledger, deploy-readiness, and config reads all
  targeted nonexistent files at the gate.
- The identical divergent root string is hardcoded in the framework's
  blueprint-integration and resume/reset test fixtures, which create fixture
  networks there and assert the helper reads them; runtime and tests share the
  defect, so CI cannot catch it.
- The blueprint README declares the two canonical roots — control state under the
  workspace `.spec` runtime root and hard artifacts under the project-root network
  directory — that the runtime helper's root contradicts.

## Grounding Anchors

- `.claude/workspaces/seo/satellite-network/scripts/pbn-ledger.ts`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/hooks/tests/test-pbn-resume-force-reset.ts`

## Doc/Code Tensions

- The blueprint README declares a control root
  (`.spec/workspaces/seo/satellite-network/<id>/`) and an artifact root
  (`seo/satellite-network/<id>/`). The runtime network-root helper resolved a
  `.spec/workspaces/seo/deliverables/seo/satellite-network/<id>` root honoring
  neither. The framework test fixtures encode the helper's divergent root, not the
  README's declared roots, so the documented layout is asserted-against nowhere in
  CI and is free to drift from the code that claims to implement it.
