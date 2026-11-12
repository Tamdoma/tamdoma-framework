# Leaf review, chart link-final-url, slot D

Read 2026-11-12 at HEAD 84e53c1e11: both leaf drafts, plus the source named per point (tier 2). The corrections taken from my final-check (F1 to F7) state what I meant. Proof commands `test:satellite-content`, `test:audit-satellite-network` and `test:href-gate` exist in `package.json` and run the named folders or self-test.

## satellite-body-routes

- S1, missing owned surface: `write-satellite-content/scripts/finding-records.ts`. Assembly builds every finding through `FINDING_RECORDS[code]` (`assemble-page.ts`, the `findings.push({ kind: FINDING_RECORDS[code].kind ...` line), and the record holds the repair kind and remedy text. A new finding code cannot be emitted without a record there. The design lists the code name as "open for the plan" but does not own the file. `write-satellite-content/test/finding-records.test.ts` exists and reads it.
- S2, missing owned surface: `write-satellite-content/subroutines/targeted/repair-links.md`, and likely `subroutines/shared/repair-page-procedure.md`. The links repair unit names its finding codes there. The design owns only "the writer subroutines that tell the writer how to write body links", which reads as first-write instructions. Name the repair subroutines, or word the surface as "writer and repair subroutines".
- S3, a case the criteria get wrong: a brief written before the fix. `assemble-page.ts` and `verify-network.ts` both validate the brief against `data/page-brief.schema.json` and stop with `BRIEF_SCHEMA_INVALID`. The schema is `additionalProperties: false` with a `required` list. If the plan adds the route list as a required field, every built network's on-disk briefs fail when criterion 3's repair re-assembles the page. That breaks the forward path the leaf names (6a).
  - Add a criterion: a brief with no route list still assembles, and the membership check still runs, because the check reads `03-ia/sitemap.json` and not the brief.
  - Related gap: the repair writer for such a page has no route list. For a slash variant the finding names the route. For a non-route such as `/pricing` nothing does. State where that writer gets the routes: the finding detail, the repair entry, or a re-run of `prepare-briefs.ts`.
- S4, criterion 5 needs one more half. It proves the fold is gone for link targets. It does not prove the dist-file projection stays. Add: a site whose only link to the page is `/contact` reports nothing unreached, on the same fixture. Without it, a worker can pass criterion 5 by breaking the `htmlByRoute` lookup.
- S5, minor: `state.yaml` lists #600 as a source. This leaf answers #593 only.
- Otherwise no disagreement.

## website-final-hrefs

- W1, owned surfaces are far short of criterion 5. The criterion says no instruction or example shows a trailing-slash route. My count of slashed route examples in non-fixture instruction files (regex over `.md`, `.json`, `.yaml`; approximate, some hits are not routes):
  - `arch-create-ia/`: about 197 lines in 24 files (owned, as "under `arch-create-ia/`")
  - `dev-build-astro/subroutines/`: about 28 lines in 10 files (only `shared-data-prepass.md` is owned)
  - `design-create-compositions/`: 7 lines in 5 files (owned as one "composition contract")
  - `write-content/`: 10 lines in 3 files (two files owned)
  - `test-audit-technical-seo/`: 11 lines in 7 files (not owned). Its planning mode writes per-route title and meta plans, so it is a producer of route strings.
  - `design-create-components/` 1 line and `dev-build-emdash/` 1 line (not owned)
  - Fix: own the instruction and example text of these skills by folder, and scope criterion 5 to that list. As drafted the criterion cannot pass inside ownership.
- W2, criterion 5 has no runnable proof. "The report quotes each changed line and slot B checks" does not show that no slashed example remains. With about 250 lines across about 50 files, a miss is likely, and each miss teaches a writer the form the gate refuses. Under the standing rule that mechanical checks cover function only, I would not add a text grep. Prove the function: one fixture or recorded run where the unit-spec and nav prepass outputs built from the kit's own IA example carry slash-free routes. If that is too large for this leaf, say in the criterion that the proof is a reviewer read and list the files.
- W3, the "read from the project's build record when one exists" correction (my F5) has no criterion and no named reader. `.build-published.json` is written to the project root by the kit integration (fixture `scripts/fixtures/href-gate/base-pass/project/.build-published.json` shows it). State which instruction reads it (the IA route contract), or the correction is a binding decision with no home.
- W4, a case to add to criterion 3: the home page under a base. For `base: /docs` with `file`+`never`, `fileUrl` gives `/docs/` for `index.html` (`_shared/libraries/file-route/index.js` `fileUrl`, the `pathname === '/'` branch). So a link `/docs` must fail naming `/docs/`, and `/docs/` must pass. The `base-pass` fixture has no link to the home page today, and this is the one place where the slash-free rule of thumb is wrong.
- W5, criterion 2's `/shadow` case needs the rule order stated as a result, not only in the design: an href `/shadow` fails even though `shadow.html` is built, and an href to a built page with no rule still passes on the same fixture. The draft has the first half only.
- W6, minor: `state.yaml` lists #593 as a source. This leaf answers #600.
- Otherwise no disagreement. The exclusions (no rewriter, no `html_handling` change, emission left to redirect-continuity) match the Taken text, and my rewriter dissent is already recorded.
