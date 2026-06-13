# Seeded Issue

## User Intent Snapshot

Requested change: Fix, once and globally, the series lifecycle state contract so a series is canonical by construction and a guarded transition never half-mutates durable state. Correct the shared `init-issues` lifecycle payload (both `.claude` and `.codex` mirrors) and the `consult-issue` materialization instructions, so every project and both agent runtimes inherit the fix.

Outcome sought: One canonical contract for how series lifecycle state is written and validated, with the write path raised to the validator's bar, so no future series is materialized into a permanently-inconsistent state and no failed guard can corrupt durable state.

Why this matters now: A live series (`extension-system`) could not advance any leaf through its guarded transition, and the live-series audit failed; the same defective script and instructions ship to every initialized project via `init-issues`, so the defect reproduces everywhere series are used.

## Observed Symptom

Series operations on a materialized series throw `Series materialized leaves mismatch` from `assertSeriesMatchesPhysical`. This is not limited to transitions: the same assertion gates phase discovery (`findSeriesLeavesByPhase`) and the live-series audit path, so status, scheduling, approval, and audit flows are all blocked for an affected series.

Separately, the series transition writes durable state **before** it validates, so each "failed" transition still mutates `state.yaml` (advancing a leaf's phase) and then throws — producing a state file that looks advanced while the command reported failure, with no checkpoint commit. Repeated failed commands silently walk leaves forward this way.

## Expected Behavior

- A series materialized by the issue workflow produces a `state.yaml` that **passes** `assertSeriesMatchesPhysical` immediately and on every subsequent operation — canonical by construction.
- A guarded state transition is **atomic with respect to validation**: if the consistency guard fails, durable `state.yaml` is left byte-unchanged and the command exits non-zero — never half-mutated, no phantom advance.
- The write path and the validate path share one source of truth for each field they both touch: leaf identity and per-leaf `created`.

## Violated Intent

The lifecycle script presents `transition` as a *guarded* write plus checkpoint commit — the operator's mental model is "validate, then commit, or fail without side effects." The actual ordering validates after the durable write, so a guard failure is not a no-op; it corrupts state. And materialization is meant to produce a ready-to-drive series, but it can produce one that is dead-on-arrival to its own validator.

## Why This Is Systemic

The defect is not in any one project's data. It lives in two shared surfaces that every project inherits:

1. The lifecycle script ships in the `init-issues` payload and is copied verbatim into each project's `issues/.scripts/`. The `.claude` payload, the `.codex` payload, and the project copy are byte-identical, so the same write/validate logic is everywhere series are used.
2. The `consult-issue` materialization instructions (the prompt-native caller of the write path) exist as mirrored `.claude` and `.codex` copies and are the only place that tells an agent what to pass when it writes series state.

Because both surfaces are global and mirrored, the fix is global: correct the script payload and the materialization instructions in both runtimes, and every future `init-issues` + `consult-issue` run is correct.

## Broken Systemic Contract

The series-state **write path** and **validate path** disagree on the canonical form, and the write path is not validated before it commits. Three concrete disagreements:

1. **Leaf identity.** The validator's canonical leaf key is the *bare* slug — it derives the key by stripping the `NNp-`/`NNs-` execution-marker prefix from the physical leaf folder (`markerSlugToLeaf`), and the stateless series index lists bare slugs. The write path (`createSeriesState`) persists whatever leaf keys the caller passes, and the materialization instructions never pin which form to pass, so marker-prefixed names can get stored as keys and can never equal the bare-slug keys the validator demands.

2. **Per-leaf `created`.** The validator requires each leaf's `created` to equal a git-derived add-timestamp computed per leaf (`createdFor`). The write path takes one caller-supplied `created` value and stamps it onto the series **and every leaf identically**. A uniform, caller-chosen value matches the validator only by accident (all leaves added in one commit, and the caller passing that exact timestamp); in the multi-commit case it structurally cannot.

3. **Write-before-validate.** `transitionSeriesLeaf` writes the new state to disk and *then* runs the physical-consistency assertion. A failing assertion leaves a mutated, uncommitted, inconsistent `state.yaml` instead of failing atomically. `createSeriesState` likewise self-asserts only that it round-trips the keys it was *given* — it never checks its own output against `assertSeriesMatchesPhysical`, the invariant the same script enforces on every later operation.

The unifying contract that must hold: **series lifecycle state must be canonical by construction and validated before commit, with one source of truth per field shared between the write and validate paths.**

## Scope Of The Problem

Systemic surfaces (global, mirrored):

- The lifecycle script payload shipped by `init-issues` (both `.claude` and `.codex` mirrors): the series-state write functions (`createSeriesState`, `transitionSeriesLeaf`) versus the validator (`assertSeriesMatchesPhysical`, `markerSlugToLeaf`, `createdFor`), and the write/validate ordering.
- The `consult-issue` materialization instructions (both mirrors): the step that calls the series-state write path without specifying the canonical leaf-key and `created` contract.

Adjacent skill texts that reference the breakdown/leaf vocabulary (`seed-issue`, and the series-index/marker conventions) are in the same lineage and must stay consistent with the canonical form, but they do not themselves write `state.yaml`.

## Recommended Direction

Make the state canonical by construction in the script, and validate before committing — then the prompt contract stops being load-bearing.

- **Single source of truth for leaf identity.** Have the write path derive each leaf key the same way the validator does (bare slug from the physical marker via `markerSlugToLeaf`), or validate caller-supplied keys against that derivation at write time and reject a mismatch. Either way, `createSeriesState` output must satisfy `assertSeriesMatchesPhysical` by construction.
- **Single source of truth for `created`.** Have the write path derive each leaf's `created` per leaf from the same git-add-timestamp helper the validator uses (`createdFor`), instead of stamping one uniform caller value across all leaves. This also fixes the multi-commit case the current design cannot represent.
- **Validate before commit.** Reorder the series transition (and any sibling write path with the same shape) so the consistency assertion runs against the prospective next state *before* the durable write; on failure, leave `state.yaml` untouched and exit non-zero.
- **Tighten the materialization instructions** in both `consult-issue` mirrors to state the canonical leaf-key and `created` contract explicitly, so the prompt-native caller and the script agree even where the script still trusts inputs. Keep the `.claude` and `.codex` copies in lockstep.
- **Add a self-test fixture** to the lifecycle payload that materializes a small series and asserts it transitions cleanly end-to-end, so the write/validate contract is regression-guarded at the script's own self-test lane.

## Acceptance Criteria

- A freshly materialized series passes `assertSeriesMatchesPhysical` with no manual reconciliation, including when leaves are added across more than one commit.
- A series-leaf transition whose consistency guard fails leaves `state.yaml` byte-unchanged and exits non-zero (no half-mutation, no phantom advance).
- The write path and validator share one derivation for leaf identity and one derivation for per-leaf `created`; neither field is set from a caller value that the validator then recomputes differently.
- The fix is applied to the `init-issues` lifecycle payload in both `.claude` and `.codex`, the two payloads remain byte-identical, and the `consult-issue` materialization instructions in both mirrors state the canonical contract.
- A lifecycle self-test materializes a series and drives at least one leaf transition end-to-end without error.

## Constraints And Exclusions

- Systemic only. Excluded local remediation: re-syncing an already-copied project `lifecycle.ts` to the corrected payload, and reconciling any already-materialized `state.yaml` whose leaf keys or `created` values are non-canonical (the `extension-system` series in this repo was already reconciled by hand; others may exist). A separate filesystem residue — an empty leftover leaf directory left after a prior merge removed its tracked files — is also local cleanup, not part of this systemic contract.
- Do not change the execution-marker folder naming convention or the stateless series-index format; the canonical leaf key is already the bare slug — this issue aligns the write path to it, it does not redefine it.
- Do not weaken the validator to accept non-canonical state; the fix raises the write path to the validator's bar, not the reverse.
- Keep the `.claude` and `.codex` skill copies differing only by agent role swaps, per the existing mirroring rule.

## Sanitized Evidence Summary

During an approved planning-to-implementation advance of a series leaf, and again during a `merge-issue` live-series audit, the guarded series operation refused with `Series materialized leaves mismatch`. Grounding the live lifecycle script showed the validator requires bare-slug leaf keys and a per-leaf git-add timestamp, while the write path persists caller-supplied keys and one uniform `created` across all leaves, and the transition writes before it validates — so the materialized state was inconsistent by construction and each prior "failed" command had silently advanced a leaf's phase. The defective write/validate logic is identical across the project copy and both global `init-issues` payloads, and the materialization caller that supplies the non-canonical inputs is the mirrored `consult-issue` skill.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts` (`createSeriesState`, `transitionSeriesLeaf`, `assertSeriesMatchesPhysical`, `markerSlugToLeaf`, `createdFor`, `findSeriesLeavesByPhase`)
- `issues/config.yaml`
- `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` (global payload source, `.claude` mirror; 57449 bytes, byte-identical to the `.codex` mirror)
- `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts` (global payload source, `.codex` mirror; 57449 bytes, byte-identical to the `.claude` mirror)
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` (Complex Series Issue Materialization Sub-Flow: the `createSeriesState` caller, `.claude` mirror)
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` (Complex Series Issue Materialization Sub-Flow: the `createSeriesState` caller, `.codex` mirror; differs from the `.claude` copy only by agent-role swaps)

## Doc/Code Tensions

- The `consult-issue` materialization instructions call the series-state write path with `leaves` and `created` but never state the canonical form those inputs must take, while the lifecycle validator enforces a specific canonical form (bare leaf keys, per-leaf git-add `created`). The instruction contract is silent where the code contract is strict — the gap that produced the non-canonical state.
- `createSeriesState` persists a series state and self-asserts only that it round-trips the keys it was *given*; it does not check that state against `assertSeriesMatchesPhysical`, the very invariant the same script enforces on every later operation. The write path's success check and the read path's validation check are not the same check.
- The `.claude` and `.codex` `init-issues` lifecycle payloads, and the project's copied script, are byte-identical — confirming the defect is a single shared source, not a local divergence.
