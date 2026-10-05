# Brief: pagetype-forms

## What
Apply the settled C10 decision. arch-create-ia writes pageType as `CUSTOM`, `SECONDARY` or the uppercase TYPE for named template pages in its contract and all five architecture templates (no lowercase `*-page` values). write-content identifies a page by TYPE plus URL or slug and renames its "IA Page Type" mapping column (`subroutines/prep/extract-unit-specs.md:602-620`). dev-build-astro page assembly picks the root file by TYPE `HOME` and the layout by pageType (`subroutines/phases/page-assembly.md:129-141`).

## Why
pageType has three forms today (`CUSTOM/SECONDARY/TYPE` in `arch-create-ia/kit/contracts.md:135-137`, lowercase `*-page` in 31 template rows, page kinds like `homepage` in consumers). Each consumer reads a different form, so model readers guess and the local-business components check never fires.

## Done-criteria
1. arch-create-ia's pageType contract and all five architecture templates use only `CUSTOM`, `SECONDARY` or the uppercase TYPE for named template pages. Homepage is TYPE `HOME`, pageType `CUSTOM`. Service pages are TYPE and pageType `SERVICE`.
2. write-content maps pages by TYPE plus URL or slug, the renamed column documents that mapping, and About, contact, privacy, terms, pricing and case-study pages each map to one unit type.
3. dev-build-astro page assembly writes `src/pages/index.astro` for the TYPE `HOME` page and picks every other file strategy by pageType. Its strategy table no longer lists `HOME` as a pageType.
