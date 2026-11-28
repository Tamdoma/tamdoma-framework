# Review A — gallery-any-trade (initial)

Base: `f51388f168824a34a11b912df7ddbb784323cbc9`. Reviewed head: `565416ffc90fabe4d7639e0da57f3baaa904aa96`. Diff scope: `f51388f168..HEAD`, 31 files.

## Evidence reviewed

- Full diff inspected commit by commit (62299dfc70, 8d6a2ab0d1, e698829d4d, 234d44fc09, c426298bef, 565416ffc9).
- `implementation/report.md` read; kept logs cited and present: coverage (0), coherence (0), contracts:verify (0), verify cheap (0).
- Criterion proofs mapped to `plan.md` commands; C2 read on the changed text at `extract-unit-specs.md` Step 2.6c (per-section precondition split is present and correct).
- Live-surface checks I ran myself:
  - `grep -rn "mediaSource" .claude/skills/` → only `mediaSourceRoot` in `dev-build-astro/test/offer-scoping/run-fixtures.ts` (unrelated variable name). No `mediaManifests`, no `media-empty`/`unsafe-manifest` references remain in `skills/` or `package.json`. C3's "no live contract, validator, schema or kit fixture reads `mediaSource`" holds.
  - `grep -rn "trigger the Local-Business Coverage Contract" .claude/skills/` → six files, one fixed by the leaf, five not (Fix F1).
- Verifier logic trace: `industrySatisfied` — `Any` cell skips industry for that row; non-`Any` requires a string industry matching a full `|`-token. `plb-no-industry-positive` (absent key) yields gallery only; `pest control`/`cleaning` yield gallery only; `plumbing` yields both. C1 holds.
- Aggregation test reseeds `framing-literal-negative` — the deleted `media-empty-negative` is unreferenced by tests; `readJson` ENOENT cannot occur.
- `contracts.md` compositions contract: `mediaSource` bullet and rule-4/rule-13 mentions gone; `propsSource` sentence now reads "it does not count as a content authority."
- `client-gallery.md` rewritten for `images[]`; `section-shape-contract.{ts,md}` `allows_absent_when` = "absent when the pool holds no client photo" in both.
- AREA.md files: none in diff, nothing to check.
- No `checks` failures: `verify cheap: 0` on `c426298bef` (head differs only by a trailer-only commit).

## Findings

### F1 — Fix: five sibling subroutine frontmatters still claim industry gates the whole Local-Business Coverage Contract

- Files: `.claude/skills/design-create-components/subroutines/analysis/section-extraction.md:24,27`, `subroutines/build/component-construction.md:24,27`, `subroutines/phases/whole-skill-default.md:29,32`, `subroutines/validation/markdown-field-coverage.md:30,33`, `subroutines/validation/visual-validation.md:27,30`.
- Defect: each carries `business_scope`/`industry` `description:` lines saying "PLB and SAB trigger the Local-Business Coverage Contract when paired with supported industry…" and "plumbing, hvac, electrical, and roofing trigger the Local-Business Coverage Contract when paired with supported scope and pageType inputs." After this leaf those sentences are false for the `client-gallery` row (industry is irrelevant, including absent).
- Realistic source: a real `design-create-components` blueprint run routes subroutines by effective input manifest; any route declaring `industry` (section-extraction, component-construction, whole-skill-default, markdown-field-coverage, visual-validation) injects this false sentence into the model context. On a pest-control/cleaning/no-industry site the model reads the same wrong rule the leaf just deleted elsewhere — the exact #838 mechanism, surviving in five copies.
- Consequence today: misinformed model judgment of gallery requirement on non-four-trade PLB/SAB sites; contradicts the new `kit/contracts.md` preamble the leaf just wrote.
- Criterion: C1/C2-adjacent contract truth (the contract itself is now per-row; these descriptions are the duplicate claim surface that made #838). Same defect family the leaf already repaired in `gap-analysis.md`/`SKILL.md` — scope was simply missed.
- Repair: replace both `description:` lines in each of the five files with the wording landed in `gap-analysis.md` (four trades satisfy the `service-area-grid` row; the `client-gallery` row applies regardless of industry).

## Verdict: `fix`

One Fix (F1). Everything else reviewed clean: criteria proofs green and mapped, `mediaSource` removal total, test locks and trailers in order, report accurate.
