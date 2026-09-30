# missing-outputs, slot A

## Q1 · Report missing outputs as MISSING, validator unchanged?
Recommend yes.
- Resolver copies outputs only from an existing handoff (`handoff-resolver.ts:623`) or overlay (`:395`) and computes status from ambiguous/missing lists only (`:861-865`). Nothing ever adds an output key to `missingFields`.
- Contract already says mark missing (`handoff-drafting.md:84`). Output fields are locked (skill-lane-rebuild handoff-outputs, Taken 2026-09-12).
- Blueprint phases give no machine-readable output contract: `local-business-website.md:805,1295,1423` mention `deliverable_dir` in prose only. So in practice every draft without overlay or existing outputs becomes MISSING. That is the honest state: the orchestrator writes outputs at Step 5 (`invoke-contract.md:91`).
- Derivation from prefix category is not authority: `validate-spec-path.ts:1-4` "Allows unmatched .spec/ writes with catalog guidance", so the lane is advisory, not one exact path.

## Q2 · Where does the "which keys are required" rule live?
Recommend one exported rule in `validate-handoff-schema.ts`, consumed by both `validateHandoffOutputs` (`:1301-1309`) and the resolver. Keys: `outputs.log_path` always; `outputs.deliverable_dir` unless skill `output-type: log` (`getSkillByName(...).outputType`); `deliverable_dir` also when `work.items` is non-empty (`validateBatchOutputs`, `:1266`). A copied rule in the resolver would drift the moment the validator changes, which is the exact bug class #108 reports.

## Q3 · Next step text
One `orchestrator_next_steps` entry per missing output key naming the key and pointing at invoke-contract Step 5. No value, no candidates (a candidate would be a guess).

## Q4 · Status flip blast radius
RESOLVED assertions that would flip unless fixtures supply outputs: `handoff-resolver.test.ts:204,224,240,782,801,847,876`, `phase-advance-replays.test.ts:1716`. Fixtures add outputs where the test is about inputs; one new test asserts MISSING for absent outputs.

## Q5 · Stale example
`input-resolution.md:203` shows removed `outputs.deliverable_path`. The validator blocks it (`validate-handoff-schema.ts:1252`). Same trial-and-error pain, one line. Include in this leaf.

## Done-criteria (cheapest test)
1. Draft with no outputs for a non-log skill returns MISSING with `outputs.log_path` and `outputs.deliverable_dir` in missing_fields (unit test).
2. Draft for an `output-type: log` skill lists only `outputs.log_path` (unit test).
3. Draft with overlay outputs supplying both keys returns RESOLVED and its draft passes `validateHandoffEnvelope` + `validateHandoffOutputs` (resolver-to-validator parity test, the real proof of #108).
4. The exact report command `handoff-resolver.ts draft <handoff skill> --mode direct` returns MISSING (real invocation, output captured).
