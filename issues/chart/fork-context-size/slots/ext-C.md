# Extension contributions: slot C

2026-10-04, HEAD 89714d0ae. Independent view. I did not read ext-A.md or the other peer's answer.

## Evidence

### Who uses the key

Scan: every `extension.yaml` under `~/Work`, worktrees excluded. Five extension ids exist, in the framework and as copies in 17 consumer repos. No consumer has an extension of its own.

| Extension | Contributions | `subroutines` in a contribution |
|---|---|---|
| emdash-cms | none (`contributions: []`) | no |
| emdash-add-offer | none | no |
| redirect-continuity | none | no |
| journey-strategy-buildout | 5, to information-architecture, wireframing, seo-planning, content-writing-prep, design-system | no. Each carries one input, `strategy_path` (`extension.yaml:18-33`) |
| fixture-extension-proof | 1, to `fixture-final-check` | yes: `verify/invariant-adherence` (`extension.yaml:19-24`) |

- F1 One manifest uses the key, and it is the test fixture. No real extension does.
- F2 The only real contributor changes a phase through an input. The route's own subroutines react to `strategy_path`. That is the conditional mechanism the operator said to keep.
- F3 Work lost if the key is removed: none that runs today. The fixture's `verify/invariant-adherence` is not delivered now (F5).
- F4 Test fixtures also use the key: five manifests under `hooks/tests/fixtures/extension-verify-gates/` (`pass`, `fail-subroutine`, `fail-merge-subroutine-phase`, `-ext`, `-self`).

### Claims against code

- F5 Code. `extension-registry.ts:307` parses `subroutines` into the contribution record. No other non-test file under `hooks/`, `workflow/scripts/` or `skills/_shared/scripts/` reads `contributions`. The injector resolves `fixture-final-check` to route `fixture-final`, which is `[verify/render-coverage]` (`test-verify/SKILL.md:70-71`). The contributed entry never reaches the fork.
- F6 Fixture doc claims the opposite. `fixture-extension-proof/extension.md:64-71`: "the contribution appends `verify/invariant-adherence` after the target phase's own subroutines ... The merged subroutine order is `[verify/render-coverage, verify/invariant-adherence]`". False against F5.
- F7 Runbook is correct but describes a key that does nothing. `extension-composition.md:58`: contributed entries "are validated statically ... but are not carried into the handoff". `:65`: unreachable entries "validate but do not execute". `docs/extensions.md:39-45` says the same and still shows the key in its example (`:105`).
- F8 The authoring skill still writes the key. `meta-create-extension/subroutines/finalize/write-definition.md:43`: "The contribution selected-target field is `subroutines`". `analysis/intent-normalization.md:20,58,60,92` and `validation/sufficiency-analysis.md:52-74` validate it as if it ran.
- F9 Tests assert validation only. `extension-verify-gates.test.ts:272-300` checks the file exists. `:334-361` flags a contributed entry that duplicates one in `phase.subroutines`. That compares against the phase-level `subroutines:` key, which 8a removes, and never against the route's entries. The checker itself lives inside the test file (`:311-405`), not in shipped code.
- F10 `inject-context.test.ts:146-158` and `:293-302` test the inserted phase `fixture-evidence-capture`. No test dispatches `fixture-final-check` and checks what it received.
- F11 Contributed `inputs` are merged by the orchestrator model following the runbook (`extension-composition.md:44-55`). No code merges them (F5).

## Options

- O1 Remove the key. A contribution carries `target_phase` and `inputs` only. An extension that needs extra work adds its own inserted phase with a `route:`, which already works (emdash-cms has nine, redirect-continuity six). An extension that needs an existing phase to behave differently contributes an input, and the route's subroutines branch on it (F2).
- O2 Replace the key with `route:`. A contribution names a route of the target skill, and it replaces the target phase's route when the extension is selected. The extra work lives in a named route in the skill.
- O3 Merge at dispatch. Append contributed entries to the resolved route when the handoff is built or injected.
- O4 Leave it. Validated, never run.

Recommend O1.

- No work is lost (F1, F3).
- It removes the gap between what a manifest says and what runs. O4 keeps it. F6 and F8 show it already misleads the fixture doc and the authoring skill.
- Routes stay what the operator was told they are: a named ordered list in the skill, delivered and run exactly. Nothing outside the skill can change the list.
- If a real extension later needs to swap a route, O2 can be added then. It is compatible with O1.

How each option meets the taken decisions:

| | Collision of two extensions on one phase | Size check (12a) | 21a refusal list |
|---|---|---|---|
| O1 | Only inputs can collide. The existing rule covers it: identical values merge, different values halt. | Sees the phase's own route. Extension selection cannot change the size, except by the few characters of merged inputs in the handoff. | Unchanged. |
| O2 | Two extensions naming different routes for one phase must be refused. New rule. | Sees a normal named route. The commit test covers it because it is in `routes:`. | Unchanged. |
| O3 | Needs an order rule and a duplicate rule. | Size depends on which extensions are selected. The commit test cannot cover every combination, so a phase can pass at commit and be refused in one consumer. | The refusal lists routes that are not what runs. |
| O4 | None, nothing runs. | Unchanged. | Unchanged. |

Cost of O1:

- C1 Registry: drop `subroutines` from the contribution type (`extension-registry.ts:47,307`). The manifest validator rejects the key in a contribution, as 8a does for phases.
- C2 Fixture: remove the `subroutines` lines from `fixture-extension-proof/extension.yaml:21-22`. Keep the `inputs` contribution, which still proves a contribution merge. Rewrite `extension.md:64-71` to match.
- C3 Tests: delete the three `fail-merge-subroutine-*` fixtures and their tests (`extension-verify-gates.test.ts:515-538`), the contribution half of `fail-subroutine` (`:272-300`, `:484`), and the key from `pass` and `pass-input-dedupe`.
- C4 Docs: `extension-composition.md:58,61-66,165`, `docs/extensions.md:35,39-45,105`.
- C5 meta-create-extension: the lines in F8. If these stay, the skill authors manifests the validator rejects.

Cost of O2, for comparison: all of O1 except C3's deletions become rewrites, plus route override in effective-phase composition (`handoff-route.ts`), a new collision rule, a new test-verify route for the fixture, and new authoring rules. It builds a mechanism with no user.

## Pitfalls

- R1 Stale consumer copies. 17 consumer repos hold a copy of the fixture manifest with the key, in three versions. If the validator rejects the key before the updater replaces those copies, consumer verification fails. Ship both in one release.
- R2 Routeless-merged Y5 said not to delete contributions "until a route carries that work". For the one case that exists, the work never ran. If the operator wants the fixture to keep running `verify/invariant-adherence`, add it to the `fixture-final` route. That is a fixture choice, not a reason to keep the key.
- R3 After O1, the fixture proves less than its description says ("contributes to a target phase"). It proves an input merge. No test checks what `fixture-final-check` receives (F10). One test that dispatches that phase and asserts the merged input would make the proof real.
- R4 The duplicate check in F9 compares against `phase.subroutines`. 8a removes that key from phases, so this code is dead under 8a whichever option is taken here. Delete it with C3, do not port it.
- R5 `redirect-continuity/extension.yaml` still has phase-level `subroutines:` on six phases. That is 8a work. It is not a contribution and is out of this fork.

## Missing forks

- M1 Input merge has no code (F11). The orchestrator model merges contributed inputs and applies the collision rule by reading the runbook. The collision checker exists only inside a test file (F9). Should merge and collision move into shipped code at handoff validation? Outside this chart's size problem, but it is the same class as the silent fallback: a rule that only a doc enforces.
- M2 If O2 is ever wanted, it needs its own decision on collisions. Not needed now.

## Locks

None new.
