# missing-outputs, merged A+B

Sources: slots/missing-outputs-A.md, slots/missing-outputs-B.md. Main 42b90cbc0, 2026-09-30.

## Q1 · Resolver reports missing output keys from one rule shared with the validator (A,B)
- Resolver never counts absent outputs (`handoff-resolver.ts:623,861`); validator requires them (`validate-handoff-schema.ts:1266,1301`). B reproduced RESOLVED for an artifact skill and for a log-only batch; both drafts fail validation.
- One exported requirement function in `validate-handoff-schema.ts`, used by `validateHandoffOutputs` and the resolver (A,B). Validator acceptance and diagnostics unchanged (A,B).
- Required keys (A,B): `outputs.log_path` always; `outputs.deliverable_dir` unless registry output-type is `log`; also `deliverable_dir` when `work.items` is non-empty, even for log skills. Output-type from the registry incl. aliases (B).
- One missing_fields entry per absent key, dotted key names, new ResolverSource `handoff_contract`, `verification_required: false` (B). Empty value counts as missing (B).
- Missing outputs alone give MISSING; AMBIGUOUS keeps precedence and still lists missing outputs (B).
- No derivation from skill prefix: `handoff-drafting.md:84` forbids it and `validate-spec-path.ts:1-4` shows the lane is advisory (A,B). No blueprint phase outputs field exists to use (B: `phase-actor.ts:47,279`, `blueprint.schema.yaml:58`); this leaf adds none (A,B).

## Q2 · Next step per missing key (A,B)
One `provide_output` next step per key (`type` is a free string, `contracts.ts:191`), field = dotted key, message: supply the destination via existing handoff or overlay per invoke-contract Step 5, it need not exist yet, ask the user only if no authorized destination exists. No candidates, no producer skill (A,B). Document the action in `handoff-drafting.md` (B).

## Q3 · Stale example fixed in this leaf (A,B)
`input-resolution.md:204` uses removed `outputs.deliverable_path`, rejected at `validate-handoff-schema.ts:1252`. Replace with a directory-valued `outputs.deliverable_dir`. No other doc cleanup (A,B).

## Callers (A,B)
No production code branches on ResolverReport.status (B). Agent docs already say resolve missing_fields first (`invoke-contract.md:46`). Tests asserting RESOLVED without outputs get explicit fixture outputs, not weaker assertions: `handoff-resolver.test.ts:204,224,240` (A,B), `:984,:1441` (B), `phase-advance-replays.test.ts:1716` (A,B). A also flagged `:782,801,847,876`; implementer checks each.

## Done-criteria (A,B)
1. Table-driven resolver/validator parity: artifact and log posture, no/empty outputs, each key missing, non-empty and empty work.items.
2. Supplied outputs survive; only absent keys reported; no verification action for destinations.
3. Output-only omission gives MISSING; mixed ambiguous stays AMBIGUOUS with both lists.
4. Real CLI draft for a registered artifact skill with no outputs returns MISSING with both keys; with explicit outputs, those omissions go.
5. Resolver, validator and phase-advance tests pass after fixture repair; hooks typecheck, `bun run hooks:verify` and `bun run contracts:verify` pass (B rebuttal, `package.json:10`).
6. Example and drafting guide match Step 5.
