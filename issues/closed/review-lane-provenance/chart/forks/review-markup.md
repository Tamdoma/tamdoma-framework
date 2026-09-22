# Review markup

## Question
Q3 With real providers, what may a review page emit: `Review` and `reviewRating` structured data and a reviewer `Person`, or ranked comparison prose with no ratings and no reviewer identity?

### Carries
Q1 (third-party-identity.md): client ranked first.

## Findings
(A 2026-09-22, better-than-training) Google review snippet guidelines, https://developers.google.com/search/docs/appearance/structured-data/review-snippet, read 2026-09-22: "Ratings must be sourced directly from users"; "If the entity that's being reviewed controls the reviews about itself, their pages ... are ineligible for star review feature"; fake reviews forbidden in markup. A satellite the client controls ranking the client first is a self-controlled review. Current templates: `review-provider.json` emits `Review`, `reviewRating`, `Person` author from `name-pools/reviewers/default.json`; `review-topn-list.json` emits `ItemList` only. Writer subroutines `page-kind-provider_review.md` ("verdict: careful, evidence-light") and `page-kind-topn_list.md` ("no invented scoring source").

## Taken
Q3 (2026-09-22), operator verbatim: "comprehensive reviews based on that data". Review pages are full prose reviews grounded in the gathered provider data. Not chosen: structured `Review`/`reviewRating`/`Person` markup; the operator was silent on markup, so that stays open as Q5.
Q4 (2026-09-22): "4a". When the data does not rank the client first, the planner halts `CLIENT_NOT_RANKABLE`, prints the table, and the operator adds a documented criterion with evidence; the page's methodology note names it. Foreclosed: a client bonus in the formula.

## Taken
Q3 "comprehensive reviews based on that data"; Q4 "4a"; Q5 "5a" (2026-09-22): full prose reviews from the gathered data, no `Review`, `reviewRating` or `Person` markup, `ItemList` stays on top-N pages; halt `CLIENT_NOT_RANKABLE` with the table when the data does not rank the client first, operator adds a documented criterion with evidence, the methodology note names it. Foreclosed: rating markup filled from Google numbers; client bonus in the formula.

## Leaf review merge (2026-09-22)
B's D16 to D21 accepted: page-schema discovery takes `providers_path` and resolves `provider.website` from the dossier; the grep is scoped to the two owned skills and `schema.schema.json` plus the reviewer section of `entity-intake.md` are owned; the writer leaf owns preflight, the per-site phase and `per-site-dispatch.ts`, which validates emitted bytes; post-weave checks are `UNSOURCED_NUMBER`, `UNKNOWN_PROPER_NOUN`, `METHODOLOGY_NOTE_MISSING`; the note is required on `topn_list` and `comparison` and the client's `provider_review` verdict states the reason; a rendering test replaces the fixture-runner claim. Held (A): an unsupported qualitative claim without a number or name is not caught deterministically and is recorded as an accepted limitation.
