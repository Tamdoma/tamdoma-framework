# Implementation report: call-phase-checkpoint

Base: `472a63edb8fa12b4fff63edf2f9a4356eea031f5` (AKROGON_BASE). Head: `d476a2acf58cfcda723b475dfdabd463a7ce32cc`. Refresh: `git fetch origin` + rebase onto `origin/main` — already up to date, no move. Mode: serial-solo (every wave holds one unit), A implemented all units.

## check.fix — 2026-10-25

Repaired F1 handed to A (`review-B.md`): the `manual-checkpoint:` doc test was removed from `extension-verify-gates.test.ts` — a two-substring prose assertion is rejected evidence (forbidding wording satisfies it too) — and C4's proof mapping was corrected in `plan.md` to direct review of `intent-normalization.md`'s field table and Validation checklist, which state that a `skill: manual` inserted phase carries `checkpoint: true`. Commit `d476a2acf` (`Test-Change` trailer cites `review-B.md` F1).

Reruns on `d476a2acf` (the test file was the only changed proof input): `check c2-validator: 0` → `implementation/check-c2-validator-1792918695837-72035.log` (5 remaining `manual-checkpoint:` tests pass); `check extension-gates-full: 0` → `implementation/check-extension-gates-full-1792918697496-73457.log` (22 tests, isolated); `akrogon verify` → `verify leaf d476a2acf58cfcda723b475dfdabd463a7ce32cc: green` → `implementation/check-cheap-1792918728612-74575.log`. C1/C3 proofs kept: their inputs did not change since `37996f8a3`.

## Changed files

- `.claude/extensions/journey-strategy-buildout/extension.yaml` — `journey-strategy-audit-call` `checkpoint: false` → `true` (D1). The root cause of #393: a manual phase without `checkpoint: true` arms no gate at any of the four arming sites, so the call phase could never be closed.
- `.claude/hooks/infrastructure/extension-registry.ts` — `validateExtensionManifest` gained one cross-field pass over `raw.phases` after the schema loops: `skill` (lowercased, matching `phaseIdentity`) `=== 'manual'` plus literal `checkpoint === false` emits `phases[<i>].checkpoint: skill "manual" requires checkpoint: true on phase "<name>"` (D2). Absent checkpoint keeps its required-field finding; non-boolean keeps the boolean finding — no double reporting.
- `.claude/skills/meta-create-extension/subroutines/analysis/intent-normalization.md` — the `checkpoint` field row and the Validation checklist state a `skill: manual` inserted phase carries `checkpoint: true` (D7).
- `.claude/hooks/tests/manual-phase-close.test.ts` — C9a/C9b tests; `seedWorkspaceAt` gains an `extensionIds` param; `write-research-voc` copied into the temp root; `reconcileChecked`/`ReconcilePhaseResult` imported.
- `.claude/hooks/tests/extension-verify-gates.test.ts` — six `manual-checkpoint:` tests; `composeEffectivePhases` imported.
- `.claude/hooks/tests/blueprint-call-refs.test.ts` — `ext-local-call` fixture `checkpoint: false` → `true` so the `same_package` refusal stays the asserted outcome post-rule (D8).
- `.claude/hooks/tests/user-phase-gate.test.ts` — `test-shift-ext` `inserted-phase` `checkpoint: false` → `true` so the index-shift assertion stays valid post-rule (D8).

## Proof results (committed head `37996f8a3`)

- **C1** — `bun test --test-name-pattern 'journey-strategy-audit-call' ./.claude/hooks/tests/manual-phase-close.test.ts`: 2 pass, 0 fail. `check c1-entry-reconcile-arm: 0` → `implementation/check-c1-entry-reconcile-arm-1792918477040-41047.log`. C9a drives the real production path: `info-gathering-research` completion → `checkedProgression` advance+arm → gate `journey-strategy-audit-call`, `skill: manual`, `awaiting_user`, index research+1. C9b: `reconcileChecked` realigns the stranded `blueprint_call: null` state and arms the same gate. Both were red at `df68106d4` (recorded in plan.md).
- **C2** — `bun test --test-name-pattern 'manual-checkpoint' ./.claude/hooks/tests/extension-verify-gates.test.ts`: 6 pass, 0 fail. `check c2-c4-validator-doc: 0` → `implementation/check-c2-c4-validator-doc-1792918478614-41244.log`. Planted `checkpoint: false` manifest produces the phase-named finding, is absent from `extensions`, and `composeEffectivePhases` returns `invalid-selection`/`invalid-manifest` carrying it; `skill: Manual` fires; `checkpoint: true` registers clean; absent/non-boolean keep only their schema findings.
- **C3** — `bun test --test-name-pattern 'production extension registry' ./.claude/hooks/tests/extension-verify-gates.test.ts`: 1 pass. `check c3-production-registry: 0` → `implementation/check-c3-production-registry-1792918480321-41493.log`. Reads the real `.claude/extensions`; every shipped manifest loads with no manual-checkpoint finding.
- **C4** — same `manual-checkpoint` run (log above): doc test asserts `intent-normalization.md` states the `skill: manual` → `checkpoint: true` rule.
- Fixture regression — `bun test --isolate` over the five touched/adjacent files: 80 pass, 0 fail. `check fixture-files: 0` → `implementation/check-fixture-files-1792918489440-42154.log`. (An earlier non-isolated run mixed temp roots and failed for ambient-env reasons; the isolated rerun is the valid one.)
- `akrogon verify` → `verify leaf 37996f8a31f5ffc7045ca645637f351c2ec0380f: green` → `implementation/check-cheap-1792918523907-42754.log`.

## Notes

- Wall times: criterion proofs under 1s; `fixture-files` ~1.4s; `akrogon verify` (~2 min total for the cheap stage tail observed).
- The non-isolated multi-file run is recorded as superseded: files that `chdir` into temp project roots cannot share a process; `--isolate` is the correct invocation and is green.
- Known limitations: none. Stranded consumer walks need no code — the operator runs `reconcile-phase.ts`, approves, and re-dispatches `journey-strategy-distill` (design Q2).
- Commits: `df68106d4` tests-first (red recorded in plan.md), `37996f8a3` product.
