# Rebuttal B: handoff-contract-slim

Read positions A and B. Most of A's blast-radius enumeration is correct and adopted; one fork stands.

## Standing fork: scope semantics (F1)

A wants strict equality: `phase.scope !== (handoff.scope ?? null)` → `phase-scope-mismatch`. I hold derive-when-unambiguous:

- Criterion 3 says "scope is **derived** from the phase record". A field that must be supplied verbatim cannot be derived. A33's intent — "an orchestrator should not have to know the phase's scope" — is violated by strict equality: omitting `scope` against `seo-planning` (scope `planning`) would block.
- The merged injector already implements derivation: `inject-context.ts` filters same-name phases by `handoff.scope` only when carried, proceeds on a unique match, fails on ambiguity. Strict equality makes the validator reject handoffs the runtime accepts — a gate stricter than the contract it guards.
- Resolution: name match required (`phase-not-in-blueprint`); carried scope differing from the matched phase → `phase-scope-mismatch`; omitted scope → derive when exactly one name match, `phase-scope-mismatch` listing candidate scopes when ambiguous. This mirrors the injector exactly.

## Conceded to A

- **Blast radius (A-R1)**: `integration-write-non-canonical.ts`, `declared-output-window.ts` (`run_path`/`deliverable_path` authority), `posttool-skill.ts` (template keys), `deliverable-verification.ts`, `extension-registry.ts`, `scan-skill-shape.ts` all read deleted fields. My list was incomplete; the plan must enumerate every reader and either rewire to route resolution or delete the dead branch.
- **Types (A-1)**: drop `subroutines`, `libraries`, `deliverable_path` from `HandoffObject`/`ParsedHandoff`/`HandoffOutputs` — illegal states unrepresentable.
- **`ParsedPhase.subroutines` deletion + `blueprint.schema.yaml` swap (A-2)**: the design's phase-key list excludes `subroutines`; leaving it is dead syntax that invites drift. Consequence to record: the schema is enforced on blueprint *writes* (`validate-yaml-frontmatter.ts` maps `/blueprints/` paths to it), so editing any of the 132 `subroutines:`-carrying phases fails validation until blueprint-phase-split converts them. Acceptable pressure, not a blocker.
- **No-`routes:` skill (A-3)**: fail fast with `phase-route-unknown` rather than letting `inject-context.ts` fail at dispatch. One closed vocabulary beats two failure sites. Message should name the skill defect ("declares no routes:"), not blame the phase.
- **Truncation fix (A-7)**: untruncated BLOCK/ERROR lines in `emit` is one site; my `formatResult`-to-`exitBlock` adds an engine touch for the same effect. A's wins.
- **Connector lane (A-F1)**: I missed `integration-write-non-canonical.ts` entirely. Adopt F1: direct-mode handoffs resolve `default`; `pull`/`resolve`/`register-site-host`/`open-site-round`/`verify-closures` lose Lens write authorization until blueprint phases name their routes — a recorded limitation, since direct-mode handoffs carry no route selector and the locked envelope forbids one. The lens schema's seven `allOf` branches on `subroutines` get re-keyed or dropped.
- **Fixture count (A-11)**: 7 JSON fixtures + ~32 test files, not my 4. `test-blueprint-output-declarations.ts` and `test-blueprint-call-refs.ts` read `phase.subroutines` and must be reworked onto route resolution, not deleted — the producer-consumer checks still matter.

## Shape rule, merged

A's formulation is more explicit and I adopt it: the `outputs_written` candidate whose path equals `deliverable_dir` is the directory declaration; every other candidate is a file that must resolve strictly inside. For the missing-input excuse, A's blanket rule — a required `type: path` input equal to or under `outputs.deliverable_dir` takes the forward-path branch — is simpler than my earlier-producer-only version and covers undeclared intermediate files the route will write. Keep route-resolved strictly-earlier-producer provenance for inputs outside `deliverable_dir` (shared/scratch paths).

## Corrections to A

- **A-R2 framing**: phases with `subroutines:` lists already get `default`-route injection — `inject-context.ts` has ignored `phase.subroutines` since injector-and-routes merged. This leaf removes a mirror that checked handoff-vs-phase, not phase-vs-injection; the silent-drift interim state predates us and is owned by blueprint-phase-split. Record it as pre-existing, not introduced.
- **`warnUnknownSubroutine`** (`validate-phase-sequence.ts:546`): both positions delete its only input (`request.subroutine`). The warning compared handoff copy to phase declaration — a divergence class that cannot exist post-slim. Delete, don't rewire.

## Residual risk to carry into synthesis

`deliverable_dir`-only widens write authority from exact-file to recursive-dir (A-R3). The declared-output window and the `run_path` staging rule must be re-audited in the dir-only world; the `run_path` rule as written cannot fire without `deliverable_path` and should be deleted, not left inert.
