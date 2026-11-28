# Brief: writers-write-the-spec-sections

## What

The writer writes exactly the sections its unit spec names, in spec order, and the rule lives once, in `write-content/libraries/writer-brief.md` § 4. The 17 unit files lose their fixed section lists, minimum counts and hard-coded section ids and keep only page-type constraints. `kit/quickref.md` loses its unit templates, `kit/templates.md` keeps only Reusable Blocks, `kit/contracts.md` stops showing a fixed page shape and stops pointing workers at templates, and `test-verify/scripts/check-writing-pages.ts` checks the hero H1 against `inputs.seo.h1` for every `hero` or `hero-*` first section. All as the #721 decision states, with A's corrections recorded in the binding decisions.

## Why

Prep already carries the wireframe's sections into every spec, but 15 unit files tell the writer to write their own fixed lists, so pages drop spec sections and add invented ones (Tamdoma/tamdoma-framework#721).

## Done-criteria

1. Locked done test, first sentence: a rendered write-batch worker for a service, location, legal and contact unit holds no fixed section list, no hard-coded section id and no minimum link count. The four renders are read by the reviewing seat, never by a text scan.
2. Locked done test, second sentence: a page written from a synthetic service spec shaped like Buffalo's `bed-bugs.yaml` with 18 sections carries all 18 spec sections in order and passes `check-writing-pages.ts`. Proven by one real write-batch run (one capture invocation whose prep, write and verify sessions share one scratch consumer workspace, so they run in order) recorded as a committed client-voice-spine website case, replayed by the spine test.
3. Locked done test, third sentence: a `hero-minimal` legal page written in the same run has an H1 and the date, with no hook or CTA, and passes `check-writing-pages.ts`.
4. `check-writing-pages.ts` gives a `structure` finding on that page, and never throws, when a spec with a `hero` or `hero-*` first section has no `inputs.seo.h1` or the page's H1 differs from it; an equal H1 passes; a page with no hero section is unaffected. Proven by the checker's own CLI test on synthetic fixtures, each case shown red by one deliberate break.
5. writer-brief § 4's section rule says each section covers every `required_topics` entry as far as § 5 allows, with no `word_ceiling` clause (seed decision #722 decision 2). core-contact copies office phone numbers from `inputs.offices` and email, address and hours from `inputs.email`, `inputs.address` and `inputs.hours`, used when present. Prep's "Office phones (all scopes)" paragraph writes `inputs.offices` on `core-contact` units as well as `custom-page` units, in one instruction. `kit/contracts.md`'s hero display-line rule exempts a `hero-minimal` hero. Read by the reviewing seat on the rendered workers.
6. No live pointer in the framework names a heading D5 removed from `kit/quickref.md` or `kit/templates.md`, and `kit/contracts.md` no longer points batch workers to `kit/templates.md`.
