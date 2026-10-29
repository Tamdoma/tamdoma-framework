# Design: forms-empty-map

## Binding decisions, verbatim

### plumbing-rules (issues/chart/pipeline-plumbing/forks/plumbing-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28 (not operator words):

- Q2 (#454): what does forms-provision write on a site with no forms?
- Q2 2a: forms-provision always writes form-keys.yaml, an empty form-keys-v1 map (`forms: []`) on the no-forms branch, zero network; a no-forms rerun replaces a stale map; all no-forms statements in the subroutine agree. Reason: removes the conditional case; same-skill precedent. Rejected: dropping the declaration (loses form-bearing check), conditional outputs_written schema (new surface for one file).

- Q7: six parallel leaves, no blocked-by: draft-handoff-identity (#450 #451), forms-empty-map (#454), context-page-cut (#457), blueprint-identity-progression (#459), ended-child-terminal (#466), slot-claim-liveness (#467). B agreed to combining #450/#451.

Ownership here: Q2. Excluded: every other Taken item, owned by its own leaf in issue pipeline-plumbing.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- The product is the subroutine contract text; criterion 1 pins the checker half through `deliverable-verification`'s existing tests with a real route handoff (inputs workspace and project_name supplied in the fixture, independent of draft-handoff-identity).
- Writer and checker share one rule: the declaration and the body state the same output set.
- No model or outside call; the Formspark provision integration is not invoked on the no-forms branch and is not exercised by this leaf.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`; `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (no-form cases expect the empty map instead of absence: `expect_forms: 'absent'`, the `no-form-keys` assertion and the `form-keys-unexpected` verdict, and the real-site no-form leg asserts the empty map) and its check test, run offline with no provider call (A,C); the form-keys reader in `compute-batch-assignments` only if it rejects an empty map; tests in the deliverable-verification suite.

State relied on: `collectRouteObligations` in `deliverable-verification.ts` treats the declared path as a required obligation (unchanged). Open for the plan: the form-keys-v1 shape fields required for an empty map (`$schema`, `forms: []`, any generated stamp), read from the subroutine's own Output section; whether any reader infers "no forms" from file absence (C found one reader, reading content).

Exclusions: no conditional `outputs_written` field; no change to deliverable-verification logic; no change to forms-declaration.
