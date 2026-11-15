# Review A: directions-repeat-refusal

Initial blind review. Base `7f6b9be9a4`, reviewed head `cafcde718c` (product) on test commit `c2a4ea00b3`.

## Diff judgment

- `check-homepage-directions.ts` coverage block: `directionIds` built by walking `entries`; one violation per extra row for a configured `site_id` (D1), message names the site and the delete-to-one-row remedy (D2), gated by `configIds` so an unconfigured repeat keeps only its unknown-site line (D3). Collected, no early return. The only semantic change in the validator; `main`, array shape and CLI untouched.
- `verification-gates.json`: `homepage-directions-valid.description` gains the repeat clause with the prevented outcomes and the accepted variation (D4/L5). Existing client/brand/domain, duplicate-direction and set-exact clauses kept; `routes`, `blocking`, `script`, `args`, `timeout_ms` unchanged. JSON parses.
- Tests (planning commit): four new cases match the plan's criterion map — C1 non-adjacent repeat refused with remedy line, C2 prep plan-only handoff carrying the bare CLI line into both fields plus repair-proceeds, C3 either-order pass, C4 repeat + missing site in one refusal, plus the CC1 unconfigured-scope case. No existing expectation changed.
- Exclusions held: `design-prep.ts`, `network-plan.md`, `check-design-instructions.ts` untouched (verified by diff); consumers reused.

## Verification evidence

- `akrogon verify` green on `cafcde718c` (receipt recorded in `implementation/report.md`).
- Criterion proofs on head: c1-repeat-cli 0, c2-repeat-prep 0, c3-row-order 0, chain-spine 0 (9 pass), c4-repeat-missing 0, scope-unconfigured 0; skill sweep 133 pass / 0 fail.
- Planned red-first evidence for C1/C2/C4 plus the discarded break demonstrations recorded in `plan.md` with run-check logs; consistent with `git show` of the pre-product state.
- No covered operation, no grants, no count lines needed.
- Live doc surface: the only doc describing the changed behavior is the gate `description` itself (updated); `network-plan.md` rule 1 already states one entry per site and `SKILL.md` names no violation list — no documented behavior changed, no `AREA.md` in the diff.

## Findings

None.

Verdict: ready
