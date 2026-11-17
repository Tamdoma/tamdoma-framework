# Brief: seo-planning-narrow

## What

`test-audit-technical-seo` planning reads the page plan and, through the shared reader (wireframe-skill-revamp), the wireframes, and writes technical output only:

- `meta-mapping.md` per page: title, meta description and a new H1 column. SEO planning owns the exact H1; `parseMetaMapping` returns it (wireframe-readers-move carries it into the write-content unit spec and names it in write-content `kit/contracts.md`); test-verify's meta content coverage (`test-meta-content-coverage-cases.ts` plan correspondence, which today compares title and description only) adds the H1.
- `schema-recommendations.md`: schema items each tied to a section id or a recorded fact that exists; no FAQPage.
- Never writes sections or slugs. `content-cluster-map.md` is no longer written (today by `finalize/audit-merge.md` Step 4, national scope) and its blueprint and test references go. No media SEO and no link map.

Consumes: from wireframe-skill-revamp, the shared reader and stem lists; from ia-skill-revamp, the page plan.

## Why

SEO planning rewrote structure and wrote files no one reads; H1 had two owners (signposts S6, S11, intake "SEO Planning produces technical output only").

## Done-criteria

1. On the Buffalo scope (committed by wireframe-evidence), from committed inputs and one recorded planning run, `meta-mapping.md` holds title, meta and H1 for every page in the page plan, and every schema item names a section id present in the stem list or a fact present in the records; no FAQPage.
2. The planning check refuses a schema item naming a missing section or fact, and a page missing an H1, each naming the page.
3. `parseMetaMapping` returns the H1 per page, and test-verify refuses a page whose H1 differs from it.
3a. The schema-spine case is re-recorded against the edited planning subroutines and its replay passes.
4. Planning writes no `content-cluster-map.md`, and no live file names it.
5. The synthetic national and e-commerce fixtures, from committed inputs and one recorded planning run each, pass criteria 1-2.
6. The SEO planning stage of the IA spine passes on the Buffalo scope and both synthetic fixtures.
