# Review B: review-page-contracts

Base: `92c08936e48657d5876b21bd13b4aef49ac3ebe9`. Reviewed head: `fcc5cff32f7886c3cf9bea1a40f8cfa4e02df07b`. Blind review; peer review not read. `debate: no`, so no positions/rebuttals expected.

## Verification evidence (rerun on the reviewed head)

- `grep -rn "reviewRating\|review_rating_value\|#reviewer\|REVIEWER_POOL\|name-pools/reviewers" .claude/skills/arch-discover-page-schema .claude/skills/write-satellite-content` → no output, exit 1.
- `bun test ./.claude/skills/write-satellite-content/test/` → 14 pass, 0 fail, 127 expects across 3 files.
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warnings).
- Diff inspection: all plan checklist items 1-9 present; verbatim dispatch guard lines intact and ordered; `layout_plan_path` untouched; `review-topn-list.json` / `review-comparison.json` untouched; `runbook.md`, planner, sitemap schema, frontmatter schema untouched; no `issues/` files on the branch; no `AREA.md` in the diff (count 0).
- Tests use real `runPerSiteDispatch`, real templates, real ajv validation; no mocks of units under test; assertions pin literal codes only. The single `as unknown` (test line 101) is `any` → `unknown` into ajv, not a fixture-silencing cast.

## Findings

### F1 (Fix): loader accepts evidence entries beyond one per provider

Design invariant (leaf architecture, binding): "`evidence` has exactly one numeric entry per provider name". Plan D5: "one evidence entry per provider". `validateDossierGeography` in `content-weaver-contract.ts` checks evidence-name uniqueness and that every provider name is covered, but never checks the count, so an extra entry for a non-listed provider loads clean. Reproduced on the reviewed head: appending `{provider: "Ghost Provider", value: 1.0, ...}` to Phoenix evidence → `LOADED: extra evidence entry accepted`. Downstream effect: `assertSourcedNumbers` records every evidence value as an allowed number, so ghost values become citable. Fix: reject when `evidenceNames.length !== names.length` (one line) plus a loader test with an extra entry. Cites done-criterion 3 (`PROVIDERS_SCHEMA_INVALID` when malformed) and the design invariant.

### N1 (Nit): stale token in the criterion-1 test file

`TOKEN_VALUES` in `review-page-contracts.test.ts` still carries `'seeded.review.author.name': 'Fixture Reviewer'`, a token no template emits since brief-1. Harmless (`renderTemplate` only substitutes tokens present), but it suggests the old shape still exists. Reason: dead reference to deleted machinery; remove it or drop the entry on the next touch.

## Non-findings (checked, conformant)

- Dispatch allowlists dossier names/cities + `Google` only (no persona in handoff): plan-conformant, recorded as a known limitation in the report; expanding the handoff would widen locked scope.
- `page-kind-anatomies.schema.json` unchanged: plan D8 resolves this explicitly (shape-generic schema; requirement enforced via docs + fixture + check).
- `00-network/` `phaseInputPaths` rule absent: owned by parallel provider-dossier leaf per plan; map entries are literal strings as criterion 2 requires.
- `REVIEW_CONTRACTS_TEMPLATE_DIR` seam, `POST_WEAVE_CHECKS_FAILED` aggregate code, wrapper-test slice bound, process.md rule renumbering (provider rule is now rule 4): all plan-conformant mechanics.
- `content-weaver:review_body` still declared though unreferenced: brief scoped deletion to the rating slot; no criterion requires its removal.

## Verdict

`fix` — one concrete, reproducible validator defect (F1) with a one-line repair; no criterion fully fails, but the trust-boundary contract is demonstrably loose.
