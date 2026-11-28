# Review A: seo-targets-ia-keyword (check.review)

- Base: `32ce6d03d3` (`AKROGON_BASE`). Reviewed head: `92ac90095a` (empty trailer commit on top of `366c9b38a3`, the verified head).
- Verdict: `nits`.

## Verification evidence

- Final proofs on `366c9b38a3` (implementation/report.md "Pass 3 final proofs"): ia-spine 188 pass, schema-spine 37 pass, live-site plan-audit and e2e 38 pass, page-identity 37 pass, keyword-intent 17 pass, meta-content-coverage 101 pass, verify-spec-contracts exit 0, `[seo-c8]` exit 0. `92ac90095a` changes no file, so these stand.
- `akrogon verify` on `366c9b38a3`: green.
- Sweep on the reviewed head: `rg -n "50-60|50–60|60 char|Character Limits|Title too long|evidence.read.query" .claude` (fixtures, recordings and jsonl excluded). Every hit is a description cap, plus `keyword-intent.test.ts:216`, which asserts `evidence.read.query` is absent. No `|` in any title tag example in the guide, the planning subroutines, kit templates or `arch-create-ia/libraries`. No title tag length rule in `test-audit-live-site`.
- Recorded stage 7 meta-mappings (buffalo, national, ecommerce): no escaped pipe in any Quick Reference title tag. Buffalo `/` is `Pest Control - Western New York - Call Us Today!` for plan keyword `pest control western new york`. Location rows are `Pest Control - <City>, NY - Call Us Today!`.
- Buffalo IA recording `ia/buffalo/run/ia.md`: 0 "near me" cells.

## Criteria

1. `check-seo-plan.ts` reads `readStampedPlan`, so an unstamped plan exits 2 naming `stamp-page-plan.ts`. `keywordFaults` emits `SEO_PLAN_KEYWORD` for a `primary_keyword` word sequence that differs from the plan keyword, and for a plan keyword word missing from the title tag. Normalization: lower case, strip non letters and digits, split on whitespace. A `-` plan keyword skips both. `[seo-c8]` covers a wrong-place title tag, a read-query primary keyword, case and punctuation, a `-` skip and the unstamped refusal. It was shown red before U1 (report, `check-seo-c8-red-…`). Holds.
2. The one title tag rule with its separator line is in `on-page-elements-guide.md` "Mapping Guidelines", with the place-segment sentence, the length line and the H1 rule. The three subroutines keep one pointer plus slot values. The outcome-page title tag line and the H1 pointers stay. The template rule copies became pointers. Title length rows are gone from `meta-mapping-template.md`, `spider-findings-triage.md`, `severity-classification.md`, `whole-skill-validation.md`, `testing.md`, `r1-r7-execution-method.md`, the three blueprints and test-verify (`meta-plan-summary.js`, `meta-content-coverage.md`, `verify-spec-contracts.ts`). Description caps are unchanged. The SKILL.md fault list names `SEO_PLAN_KEYWORD` with its repair. Holds.
3. P1 in all three subroutines reads the page plan entry's `keyword`. Each subroutine declares `page_plan_path`. Holds.
4. Stage 4 re-recorded: buffalo, titles, ecommerce, both audits, keyword-intent. The README exception names exactly `ia/national/` and why. `[ia-c2]`, `page-identity` and `plan-audit` follow the `/` cell by the Keyword Cells rule (`market_regions[0].phrase` when `covers_all`). Holds.
5. Buffalo scope and inputs re-cut, stage 5 rebuilt. The changed `parse-list.yaml` took the D16 stop, and the operator's `grants[1]` paid the 2 pages. Stage 6 buffalo and ecommerce (its trigger fired on the IA `navigation.md`), stage 7 three cases, the three producers and the worker (N3, after the operator's grant) were re-recorded by driver runs. Family plans stamped. All replays green. Holds.
6. The report lists each re-recorded case with cost and wall time, or "not recorded by the driver" for the schema sessions with run-check wall time, and each case left valid with its reason. Holds.

## Docs

No `AREA.md` in the diff. The documented behavior that changed is in the docs this leaf owns: the ia-spine README exception, the schema-spine README stamp line, and the SKILL.md fault list. They match the code. No other documented behavior changed.

## Nits

- N1. `[we-c1]` (`ia-spine.test.ts:4018`) now checks the derived reference count against the committed `parse-list.yaml` index length instead of the literal 94. The later full `list` equality and the reference comparison already catch the same failure, so the line is redundant, not wrong. Deferred because it weakens nothing today. Evidence that would promote it: a break in `build-parse-list.ts` that this test misses.
- N2. Finding D10 (report "Finding for a later chart"): the built site still appends ` | Brand` to every rendered title tag (`dev-build-astro/kit/pattern-layout-template.astro:49`, EmDash `getSeoMeta`). A planned ` - ` title tag therefore renders with a pipe. The design excludes this surface from this leaf ("Open for the plan"). Deferred to a later chart. Evidence that would promote it: none in this leaf, because it is out of scope by design.

No Fix.
