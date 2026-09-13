# Review B — coverage-basis-verdict

Base: `0a8353c6cd8a309ceecd5e2e6e7d6662a91ba2c2`
Reviewed head: `269ebcd75` (20 files, +97/-7)

## Criteria check

1. **Contract docs require `coverage_basis`** — PASS. `verification.md` gains `## Verdict Contract` (scope enum census|sample, surface, renditions; invalid without it; schema-enforced for machine-checked reports). `SKILL.md` Step 4 requires the `coverage_basis` log line and both Return Format blocks show it. `validation.md` explicit-verification section states the requirement and rejection rule. Brief's `verification.md:32-37` cite was stale (subroutine list); the contract section sits adjacent — noted in plan D4.
2. **Every verdict-emitting subroutine fills it; report validation rejects absence** — PASS. All 14 `subroutines/verify/*.md` carry a `coverage_basis` line (grep -L empty). `redirect-coverage-report.schema.json` requires the field; `verifyRedirectContinuity` populates census scope; `validateCoverageReport` is the single validator used by the CLI and fixtures.
3. **Fixture verdict lacking the field fails; carrying it passes** — PASS. New fixture test deletes `coverage_basis` and asserts `Coverage report schema validation failed`; the produced report validates and asserts `scope === "census"`. Test exercises the production validator, not a mock.

## Evidence

- `bun run test:redirect-continuity` — tsc strict + 26/26 fixtures pass (run by worker, output in brief-2 report; spot-verified in prior pass).
- `bun run hooks:parity` 36/0, `bun run contracts:verify` ok (pre-existing backlink-portfolio warnings), `bun run hooks:selftest` 1507/0, `bun run skills:scan` compliant.
- No `AREA.md` in diff — area-path check vacuous.
- No consumers of `CoverageReport` outside test-verify; `skill-dependencies.yaml` description still accurate.

## Findings

- **Nit N1** — `nav-render-coverage.md` scope value is the compound `census of typed panels, sample of nested labels/hrefs`, not the `census|sample` enum the contract declares. More honest than collapsing to `sample`, but deviates from the declared shape; log-form only, unenforced.
- **Nit N2** — Subroutine `coverage_basis:` lines read as literal output lines rather than instructions ("record a coverage_basis line naming…"). A reader could mistake them for fixed values; the SKILL.md contract resolves the intent.
- **Nit N3 (documented limitation, plan R1)** — Only the redirect-continuity JSON report is schema-enforced; the 13 log-form verdicts and the two shared-library JSON reports (`.image-coverage.json`, `.mockup-coverage.json`) carry no `coverage_basis`. Contract-level only; sibling-owned libraries excluded by design.

## Verdict

`nits` — all done-criteria met, all blocking checks green, no defect.
