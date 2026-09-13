# Brief 1 — contract docs and subroutine coverage_basis lines

## 1. Goal

Write the `coverage_basis` requirement into the three contract docs and all 14 test-verify verify-subroutine docs. Plan D1, D3, D4. Docs only — no code.

## 2. Acceptance criteria

1. `.claude/workflow/orchestrator/verification.md` has a `## Verdict Contract` section requiring every test-verify verdict to carry `coverage_basis` with `scope` (`census` or `sample`), `surface`, and `renditions`; a verdict without it is invalid; machine-checked reports enforce it by schema.
2. `.claude/skills/test-verify/SKILL.md` Step 4 requires a `coverage_basis` line in the verification log and the Return Format shows it.
3. `.claude/docs/validation.md` explicit-verification section states the requirement and that report validation rejects verdicts lacking it.
4. Every file in `.claude/skills/test-verify/subroutines/verify/*.md` (14 files) contains a `coverage_basis` instruction naming that check's concrete scope, surface, and renditions. `grep -L coverage_basis` over that directory returns nothing.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-verify-gates/coverage-basis-verdict/plan.md` (decisions D1–D5)
- `.claude/workflow/orchestrator/verification.md` — insert `## Verdict Contract` after the recommended-subroutine list (after line 37), before `## Verifier Allocation Rule`
- `.claude/skills/test-verify/SKILL.md` — Step 4 (log contract) and Return Format block
- `.claude/docs/validation.md` — "Explicit Verification Phases" section near the end
- Each `.claude/skills/test-verify/subroutines/verify/*.md` — read before writing its line
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

Canonical field shape (use verbatim in all docs):

```text
coverage_basis: { scope: "census" | "sample", surface: string, renditions: string[] }
```

Log-line form for subroutine docs and the SKILL.md Return Format:

```text
coverage_basis: scope=<census|sample>; surface=<what was searched>; renditions=<representations checked>
```

Per-subroutine concrete values (scope; surface; renditions):

- component-coverage: census; every referenced component identifier; component files on disk
- content-extraction-coverage: census; every user-authored section marker/heading in source markdown; extracted JSON output
- content-writing-coverage: census; every required IA/wireframe section plus routes with a resolvable primary keyword; written content deliverable
- css-output-coverage: census; literal class attributes in source templates vs dist CSS selectors; `dist/_astro/*.css`
- image-coverage: census; every rendered HTML page and every literal `img src`; built HTML plus image files
- invariant-adherence: census; every `operator_invariant_refs[]` declaration; declared target artifacts
- meta-content-coverage: census; every built HTML route (indexable subset for per-route assertions); rendered meta slice plus meta-mapping.md
- mockup-content-coverage: census; every non-skipped writer paragraph; every paired mockup HTML file
- nav-render-coverage: census of typed panels, sample of nested labels/hrefs; `_navigation-spec.json` typed items; built HTML
- proper-noun-consistency: census; every person/credential/affiliation surface on both compared phases; evidence records
- redirect-continuity: census; every crawled-200 URL vs approved map; `public/_redirects`, `dist/_redirects`, rebuilt dist file tree — note the JSON report carries `coverage_basis` enforced by `redirect-coverage-report.schema.json`
- remediation-coverage: census; every execution-plan entry and every affected route; files on disk plus rendered HTML
- render-coverage: sample; one rendered page per template type plus custom-layout pages; built HTML
- report-coverage: census; report sections 3, 4, 11, 15; rendered report slice

## 5. Do-not, reasons and exceptions

- Do not rewrite subroutine bodies or thresholds — append the `coverage_basis` line only; sibling leaf `render-census-and-meta` owns content changes to `render-coverage.md` and `meta-content-coverage.md`, and minimal diffs cut merge collisions.
- Do not touch `verify-redirect-continuity.ts`, the schema, or fixtures — brief-2 owns them.
- Do not touch shared libraries (`_shared/libraries/*`) — outside leaf ownership.
- Do not invent a different field shape — D1 is locked; a conflicting requirement is a mismatch return, not a local redesign.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. `verification.md`: add `## Verdict Contract` between the subroutine list and `## Verifier Allocation Rule` (criterion 1).
2. `SKILL.md`: extend Step 4 bullet list and the Return Format blocks (criterion 2).
3. `validation.md`: extend the explicit-verification section (criterion 3).
4. Each of the 14 subroutine files: append the `coverage_basis` line from section 4 (criterion 4).
5. Run `grep -L coverage_basis .claude/skills/test-verify/subroutines/verify/*.md` — must print nothing.

Advisory size: 17 files, under 70 turns.

## 7. Commands

```bash
AKROGON_BASE=0a8353c6cd8a309ceecd5e2e6e7d6662a91ba2c2 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All four criteria hold; grep output empty; commands pass. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
