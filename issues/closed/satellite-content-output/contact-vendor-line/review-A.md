# Review A: contact-vendor-line

Base: `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`
Reviewed head: `abe9efba5252d7f700640944e77591cc85664ce1`
Diff inspected: `git diff 66bf99d1ae..abe9efba52` — two files, three insertions of product text plus test extensions.

## Judgment vs plan, criteria, exclusions

- **D1 (single rule home, two spots):** `page-kind-contact.md` gains the design-verbatim rule once as a template paragraph and once as a Validation bullet. No second copy exists (`grep -rni "formspark|form service|form provider|privacy" .claude/skills/write-satellite-content/` matches only the changed file; no contradicting doc).
- **D2 (repair mode coverage):** repair-mode render asserted `## Subroutine: targeted/page-kind-contact` alongside `targeted/repair-paragraphs`; the synthetic repair item carries the real emitted contact unit's fields, matching `batch-lane repair` shape (`{...entry, repair: {kind, items}}`). Live run confirmed this path, not just code reading.
- **D3 exclusions held:** no checker/verify change, `prepare-briefs.ts` untouched, no vendor list, no `contact-form.json` change. Diff contains only the two owned surfaces.
- **Criterion 1:** green `check contact-vendor-render: 0` on head; red `check contact-vendor-render: 1` on base at plan.synthesis. "On the base commit they do not" is evidenced.
- **Criterion 2:** exact-sentence `toContain` pins the `contact_form_fact` rule; `check contact-fact-value: 0` on the filtered existing test proves the brief value. Both shown red at planning via discarded edits.
- **Tests vs criteria:** every done-criterion has a catching test; assertions pin the design-locked clause literals (fixed references, not free prose preference). No mocked unit under test — the renders run real `inject-context.ts` over real `livePrepRun` output.
- **Checks receipt:** `akrogon verify` green on `abe9efba52` (`verify leaf abe9efba5252d7f700640944e77591cc85664ce1: green`), run after the final product commit.
- **Trailer:** `7ed589efe3` carries the `Test-Change:` trailer naming the added cases and that no existing expectation changed — B's formal check, noted here as consistent.
- **Doc/index pointers:** no `AREA.md` or doc files in the diff; the changed behavior's doc page is the subroutine itself. No documented behavior changed elsewhere.
- **Learnings:** none claimed, none needed.

## Findings

No Fixes. No Nits.

## Verdict

`ready`
