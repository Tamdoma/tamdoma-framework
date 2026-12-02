# Map rebuttal, slot B: small-contract-fixes

## Fork 1: resolver-workspace

- R1. I withdraw 1b as written. T4 in `.claude/hooks/tests/handoff-resolver.test.ts` proves the first-entry manifest gate breaks page-assembly-prep.
- R2. I disagree with 1a's second reader. `outputs_written` is not a separate reader of `workspace`. Every subroutine that templates `[workspace]` in `outputs_written` also declares `key: workspace` as an input: 3 of 3, zero exceptions (frontmatter scan of every `.claude/skills/*/subroutines` and `SKILL.md` file holding `[workspace]`). Example: `dev-build-astro/subroutines/finalize/forms-declaration.md` declares `workspace` required with the description "Workspace name resolving [workspace] in the forms.yaml and form-keys.yaml paths".
- R3. The real gap is narrower. `resolveReceivingManifest` in `subroutine-registry.ts` reads only the first route entry (`routes?.[route]?.[0]`). The page-assembly-prep route in `dev-build-astro/SKILL.md` has eight entries, and the one that declares `workspace` is not the first.
- R4. So the gate should be one rule: write `inputs.workspace` when any entry of the resolved route, or the skill's active variant, declares a `workspace` input. Declared inputs stay the single owner. 1a as written adds a second rule (parse output path templates) that today selects the same set, and the two can drift. If the leaf finds a subroutine that templates `[workspace]` without declaring it, that subroutine is the defect, and declaring the input fixes it.
- R5. Lens and changelog schemas: A is right and I was wrong. My own read printed `additionalProperties: false` under `properties.inputs` and I misread it. Neither skill declares `workspace` or templates `[workspace]` (`grep -rln "\[workspace\]"` over both skills returns nothing), so the R4 gate fixes them too. The class today is five closed shapes, not three.
- Pitfalls line: none.

## Fork 2: crawl-outcome

- Q1, Q2, Q4, C2 prose, test: none.
- Q3. I accept the uniform rule and drop "decide in the leaf". A list of dead pages that answer 404 still has HTTP statuses and passes. Only a list with no response at all fails, which is the same defect. `latest.json` already stays unmoved for list crawls (`executeCrawlAndFetch` moves it only when `provenance.crawl_list === null`), so list mode needs no extra branch.
- Q5. None. I accept `failed`.
- R6. CSV parser: I disagree with adding a local parser. `countCsvRows` in `integrations/seo-spider/shared.ts` is already one hand-written CSV reader, and `.claude/skills/_shared/libraries/parse-csv.ts` is another, so a new one is a third copy. The boundary allows reuse in both directions: `integrations/lens/scripts/prove-mockup-video.ts` imports `.claude/skills/_shared/scripts/mockup-bundle`, and `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` imports `integrations/_internal`. Precedent on the integration side is one script, not a command module, so the leaf should pick one of two shapes and no third parser: import the shared parser, or replace `countCsvRows` with one reader that returns both the row count and the status count.

## Split

- None.
