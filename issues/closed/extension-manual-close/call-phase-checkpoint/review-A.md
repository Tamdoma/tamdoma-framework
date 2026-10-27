# Review A: call-phase-checkpoint

Base: `472a63edb8fa12b4fff63edf2f9a4356eea031f5`. Reviewed head: `37996f8a31f5ffc7045ca645637f351c2ec0380f` (commits `df68106d4` tests + `37996f8a3` product).

## Evidence reviewed

- Diff base..head: 7 files, +186/−7. All changes match plan D1–D9; no scope creep.
- `akrogon verify` on head: green (`check-cheap-1792918523907-42754.log`).
- Red→green proof: plan.md records red output at `df68106d4` for C1/C2/C4; green logs `check-c1-entry-reconcile-arm-1792918477040-41047.log`, `check-c2-c4-validator-doc-1792918478614-41244.log`, `check-c3-production-registry-1792918480321-41493.log`, `check-fixture-files-1792918489440-42154.log` (80 tests, isolated).
- `Test-Change:` trailers present in `df68106d4` for all four changed test files; product commit touches no test file.

## Judgment

1. **Validator rule** (`extension-registry.ts`): fires only on literal `checkpoint === false` for a `skill` that lowercases to `manual` — matches composition's `phaseIdentity` normalization, avoids double-reporting absent/non-boolean, and flows through the existing `invalid-manifest` exclusion path unchanged. Edge shapes verified: `skill: Manual` fires; non-string `skill`/`checkpoint` keep schema findings; `raw.phases` non-array and non-record items skip safely.
2. **Manifest flip**: `journey-strategy-audit-call` `checkpoint: true` with `actor: system`/`invokes_blueprint` unchanged — mirrors `seo-audit-call` in `national-brand-website` per design.
3. **Criterion proof coverage**: C1's entry test drives the real production path (`checkedProgression` on a `write-research-voc` completion over the composed sequence) and C1b drives `reconcileChecked` on the stranded `blueprint_call: null` state — both named scenarios in the criterion, both red pre-change. C2's planted manifest is the deliberate break; `invalid-manifest` refusal proven through `composeEffectivePhases`. C3 is proven by the unchanged production-registry test reading real `.claude/extensions`. C4's doc test checks the writer states the rule.
4. **Fixture corrections** (`blueprint-call-refs`, `user-phase-gate`): each gains `checkpoint: true` with the correct reason — the asserted outcomes (`same_package`, index shift) are independent of the flag but would break without it.
5. **Docs**: `extensions.md` (manifest semantics), `extension-composition.md`, `blueprint-call.md`, `phase-lifecycle.md`, `extensions/README.md`, `extension.schema.yaml` checked — no documented behavior contradicts the new rule; the writer subroutine is the only doc the brief names. The README's stale extension inventory predates the leaf (doesn't list `emdash-*`) and is unrelated.
6. **Exclusions held**: `resolvePhaseActor`, `manual-gate-entry` non-checkpoint case, `checkedProgression`, blueprint-call return path, blueprint cadence, schema types — all untouched.

## Findings

None.

## Verdict

`ready`
