# Rebuttal: page-structure-rules (slot C)

One disagreement.

D1. Q3 home footer part: I dispute B's "keeps the footer part's current content obligation and defers removing it", as kept in the merge's Q3 Pitfalls. Evidence (better-than-training, `.claude/skills/dev-render-satellite/scripts/render-page.ts` `footerModule` and `renderPage`, 2026-10-21): the footer renders only copyright, `chrome.footerLine`, contact link and client link. Body markdown renders inside `<main>` only. Nothing a writer puts in a body "footer" part ever reaches `<footer>`, so the part's name is false, and that false name in the output list is what produced `## Footer` on all 5 home pages in #343 (practitioner, INTAKE, 2026-10-21). Keeping the closing line as plain closing prose is fine. Keeping it as a footer part keeps the defect's label in the template.

No other disagreement. The merge states my picks, pitfalls and open points correctly, and drops nothing that changes a decision.
