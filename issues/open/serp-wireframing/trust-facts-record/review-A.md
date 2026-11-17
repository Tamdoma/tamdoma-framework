# Review A: trust-facts-record

Slot A, check.review, 2026-11-15.

- Base: 8939bc9980 (`origin/main`, `AKROGON_BASE`).
- Reviewed head: c283301670 (df8d178fb6 tests and fixtures, 99fd64a055 U1 code, c283301670 U2 docs).

## Verdict: nits

## Against the plan and criteria

- D1-D5: `parseTrustFacts`, `readTrustFacts`, the present-only `CHECKS` row and `build-trust-facts.ts` match the decided shape, refusals, order (`RECORD_EXISTS` first) and exit codes. `PAGE_TYPES` is derived from `TYPE_RULES` plus `SECONDARY` (D3). There is no per-item source (D2).
- D6: no new hook code. Create-only holds through `RECORD_EXISTS` in info-gathering and through the existing lane gate past it.
- D7, D8: all three blueprints hold the trust sub-steps before the check step. The local blueprint has the shape line. SKILL.md Step 2 renders and states the shape. halt.md has the never-halts case. The lane's Bash constraint is unchanged.
- Design exclusions hold. There is no placement, no `TRUST_FACT_GAP`, no disclosure gate and no role-enum change.
- Tests are unchanged since df8d178fb6. Every proof in `implementation/report.md` ran on c283301670, after the last change to the tests, fixtures and product files. `akrogon verify` is green on c283301670 and covers the configured `cheap` check.
- No grants, paid calls or model launches, so there are no count lines to audit.

## Verification run in this review

Concrete build on a temp business folder, with a confirmation holding YAML-hostile texts (`"yes"`, `"2024-01-01"`, a colon and dash text, `#`) and an unconfirmed disclosure with an invalid pageType:
- Exit 0. Every text was dumped quoted, and `readTrustFacts` read back the same strings.
- The unconfirmed bad disclosure was left out without being validated.
- The stderr summary listed each candidate as saved or left out, with its source.

## AREA.md and docs

- AREA.md path listing from the repo root: the only new path, `scripts/build-trust-facts.ts`, exists. The other unresolved names (`facts/trust.yaml`, `facts/gbp-profiles.yaml`, placeholders like `<business_data_path>/...`) are business-record or placeholder paths that were already in the file or follow its pattern, not repo paths. AREA.md is 40 lines with its four sections.
- Every doc that lists the facts records (SKILL.md, halt.md, the three blueprints) now names `facts/trust.yaml`. No other doc enumerates them, so nothing else is stale.

## Fixes

None.

## Nits

- N1: a confirmed disclosure with no `page_types` is refused as `FIELD_INVALID: facts/trust.yaml: disclosures[0].page_types`. The message gives the index among confirmed disclosures, not `candidates[<i>].page_types`.
  - Deferred: the refusal still happens with nothing on stdout, and it names the disclosure field. Reproduced only on handcrafted input.
  - Promote with: a real session that could not map the message back to its candidate.
- N2: a missing `--confirm` file ends with a Bun ENOENT stack trace instead of a `build-trust-facts:` line. It still exits 1 with empty stdout.
  - Deferred: the blueprint writes the file in the sub-step right before the build. Reproduced only on handcrafted input.
  - Promote with: a real run where the step order is broken.
- N3: the build sub-step says "`Write` its stdout" without saying "on exit 0". The local gbp step 6 uses the same wording.
  - Deferred: every refusal prints nothing on stdout, and an empty saved file is refused by the check step that follows.
  - Promote with: a real session that saved an empty `facts/trust.yaml` after a refusal.
