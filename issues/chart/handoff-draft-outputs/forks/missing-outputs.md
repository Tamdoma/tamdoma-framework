# Missing outputs in resolver drafts

## Question
Q1: When no existing handoff, overlay or explicit phase contract supplies outputs, does the resolver report them in missing_fields and return MISSING, with the validator unchanged?

### Carries
- handoff-drafting.md:84: "Mark missing unless the path came from existing handoff, overlay, or explicit phase contract."
- Lock: issues/closed/skill-lane-rebuild/chart/forks/handoff-outputs.md (Taken 2026-09-12): keep outputs.deliverable_dir and log_path only; posture from skill output-type.
- invoke-contract.md:91: the orchestrator writes outputs at Step 5.
- Split: ../legacy-update-adoption/forks/split.md.

## Findings
See ../legacy-update-adoption/slots/map-merged.md F4. (A) dropped its prefix-category derivation option as contradicting handoff-drafting.md:84.
- Independent rounds: slots/missing-outputs-A.md, slots/missing-outputs-B.md. Merge: slots/missing-outputs-merged.md. Rebuttal: slots/missing-outputs-rebuttal-B.md (one point, accepted: add `bun run contracts:verify` to done-criterion 5).
- (A,B) Q1 shared requirement rule, Q2 `provide_output` next step per missing key, Q3 fix stale `deliverable_path` example. No held disagreement.

### Operation proof
- Command: `bun .claude/hooks/infrastructure/handoff-resolver.ts draft cast-draft-changelog --mode direct` (cast-draft-changelog is `output-type: artifact`). Inputs: none beyond args, no overlay. Identity: operator's local shell, no credentials. Versions: Bun 1.4.2, framework main 42b90cbc0. Date: 2026-09-30T07:44:43Z. Result: exit 0, `status: RESOLVED`, `draft_handoff.outputs` absent, `missing_fields: []`. Cleanup: read-only, no files written (stdout captured to scratchpad only). Limits: proves today's CLI entry point and report shape, not the fixed behaviour; log-only posture (e.g. `admin-activate-workspace`) not exercised here.
- Baseline checks at 42b90cbc0: `bun run hooks:typecheck` exit 0; `bun run hooks:verify` exit 0; `bun run contracts:verify` exit 0 (two pre-existing warnings in test-audit-backlink-portfolio anti-ai-smell.md).

## Taken
Operator 2026-09-30: "1a 2a 3a".
- Q1 1a: one exported output-requirement function in `validate-handoff-schema.ts`, consumed by `validateHandoffOutputs` and the resolver. Required keys: `outputs.log_path` always; `outputs.deliverable_dir` unless registry output-type is `log`, and also when `work.items` is non-empty. One missing_fields entry per absent key (dotted key, source `handoff_contract`, `verification_required: false`); empty value counts as missing; missing outputs alone give MISSING, AMBIGUOUS keeps precedence. Validator acceptance and diagnostics unchanged. Reason: one rule source removes resolver/validator drift. Foreclosed: 1b copied rule in the resolver; deriving paths from skill prefix; relaxing the validator; adding a blueprint phase outputs field.
- Q2 2a: one `provide_output` next step per missing key, telling the orchestrator to supply the destination via existing handoff or overlay per invoke-contract Step 5 and ask the user only when no authorized destination exists; no candidates, no producer skill; documented in `handoff-drafting.md`. Foreclosed: 2b ask_user for every missing output.
- Q3 3a: replace `outputs.deliverable_path` in `input-resolution.md:204` with a directory-valued `outputs.deliverable_dir`, plus the next-step note in `handoff-drafting.md`. Foreclosed: 3b separate intake; other doc cleanup.
