# Fixture Extension Proof

This extension exists only to prove the extension mechanism end to end. It is
the integration fixture every prior leaf of the `extension-system` series points
at: a real registry-resident definition that inserts an ordered phase boundary
and contributes to a downstream blueprint phase, verified green by
`framework:verify` against the live production-clean assertion in
`.claude/hooks/tests/extension-verify-gates.test.ts`. It ships no production
content; the effective sequence is derived when needed and never persisted
(`.claude/workflow/orchestrator/extension-composition.md`).

It attaches to `global/fixture-extension-proof` after the `fixture-setup`
baseline phase and contributes to that blueprint's `fixture-final-check` phase.

## Skill Choice

Both inserted phases and the contribution target use `test-verify`. The skill is
neutral framework infrastructure with on-disk routes and subroutines, so the
fixture proves composition without dragging in a production specialist skill. The
capture phase names `route: fixture-final`, which resolves to
`verify/render-coverage`, and the review phase names `route: invariant-adherence`,
which resolves to `verify/invariant-adherence`; both subroutine files exist on
disk under `.claude/skills/test-verify/subroutines/verify/`.

## Phase Contracts

### Coverage

| produced_by | consumed_by |
|---|---|
| fixture-evidence-capture | fixture-evidence-review |

## Worked Derivation

The effective sequence is a pure function of blueprint + registry + selected
state. This section records the derivation by hand; nothing here is executed or
persisted.

**Baseline blueprint phases (the "no selection" result):**

```
fixture-setup -> fixture-final-check
```

With no extension selected, the sequence is the baseline unchanged.

**Selected state:**

```
selected_extension_ids: [fixture-extension-proof]
```

**Derived sequence (the "yes" result):**

The attach point is `after_phase: fixture-setup`, so the extension's two phases
insert immediately after `fixture-setup`, in manifest order:

```
fixture-setup
  -> fixture-evidence-capture   (inserted; scoped test-verify phase with fixture_source_path input)
  -> fixture-evidence-review    (inserted; checkpointed test-verify phase)
  -> fixture-final-check
```

**Target handoff after contribution merge:**

`fixture-final-check` runs `route: fixture-final`, which resolves to
`verify/render-coverage`. The contribution merges one handoff input key,
`fixture_evidence_path`, into `fixture-final-check` `inputs` with no
input-key collision; it contributes no subroutines. The review phase runs
`route: invariant-adherence` independent of the contribution.

**Resume re-derivation:**

Across a session boundary the orchestrator re-reads only the blueprint and the
freshly-read workspace `selected_extension_ids: [fixture-extension-proof]`, then
re-runs the same derivation above. Because nothing is persisted, the resumed
sequence is identical to the "yes" sequence — same inserted phases in the same
order, same merged target handoff.
