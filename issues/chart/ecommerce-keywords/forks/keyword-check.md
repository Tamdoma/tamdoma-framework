# Exact duplicate primary keyword check

## Question

Q1. Where does the mechanical check attach?
- 1a (recommended) At the IA artifact: one function that reads the IA rows' keyword cell, run by arch-create-ia on its full and `targeted/apply-change` routes before it reports done, refusing with both routes and the shared phrase. It reuses the IA row parser that already exists (`write-content/scripts/map-unit-types.ts` `parseIaRows`, which today drops the keyword field). Stated limit: a hand edit by the operator outside the skill is not checked.
- 1b In `test-verify/scripts/meta-plan-summary.js` `planViolations`, which already parses `primary_keyword`.
- 1c Both.

Q2. What does "exact, normalized" mean?
- 2a (recommended) Decode HTML entities, Unicode NFC, lowercase, strip surrounding quotes, trim and collapse whitespace; skip empty and `-`. No diacritic folding, stemming, plural folding or page-type word list.
- 2b Also fold diacritics and strip punctuation.

Q3. How is a keyword cell holding two languages ("garažni pod / garage floor tiles") compared?
- 3a (recommended) Split the cell on " / " and compare every part against every other row's parts. A single-language cell is one part.
- 3b The contract says one phrase in one language per cell (B: one phrase per route and locale; D: multi-language IAs become new intake).

### Carries

- Signposts 4a (a new blocking check only where no producer can guarantee the property and the failure reaches production silently; attaches to the changed artifact; every change to what blocks is the operator's decision) and needs row N4, ecommerce-keywords item: "IA refuses two indexable URLs with the exact same normalized primary keyword (#603); intent overlap stays with the IA writer's instructions."
- Related: [keyword-ownership](keyword-ownership.md).

## Findings

- No script reads the IA keyword cell today; `arch-create-ia/scripts/` is empty (C,D). Three IA row readers exist: `parseIaRows` (map-unit-types.ts, name/route/type), `iaRoutes` in `design-create-compositions/scripts/check-candidate-bindings.js` and in `dev-build-astro/scripts/check-extracted-entries.js` (A).
- `plan_violations` is data, not a verdict (`test-verify/subroutines/verify/meta-content-coverage.md` "Cross-reference"), and the seo-planning agent cannot edit the IA, so a check there bounces an operator-approved IA back two phases late (D; C moved to 1a in rebuttal). Cross-skill imports are an existing pattern (for example `admin-satellite-approve/scripts/resolve-gate.ts` imports from `dev-cf-domain-purchase`) (A).
- Flexadur IA (consumer, read only): whole-cell exact compare finds 0 duplicates; per-part compare finds 3 exact groups (`garage floor tiles` EN category/product, `podloga protiv umora` and `gumeni pod za štalu` HR category/product). The other 6 reported groups are suffix variants or intent overlap and stay with the producer rule (A,C,D). Cells contain `&amp;` (D).
- Parser returns 0 rows from Flexadur's HR meta-mapping because the hand-written mirror renamed headers (B,C). No framework localization route exists (A,B,C,D).
- Research: better-than-training · seroundtable.com/google-seo-accented-characters-31666.html (Google, 2021-06-28), read 2026-11-12 by D · Google recommends the correct accented form · folding is a language judgment, so 2a keeps diacritics; D moved to keep. Practitioner · Ahrefs keyword mapping (B) · no practitioner source prescribes an exact-string normalization; this is a framework contract, stated in N4.

## Taken

A's picks, 2026-11-12, under full autopilot. Not operator words. Every block change here waits on the operator's N4 answer.

- Q1: 1a. Reason: the keyword is born and changed in the IA, and the agent that sees the refusal is the one that can fix it on both full and targeted routes; reusing `parseIaRows` adds a field, not a parser (signposts 1a, 3a). N4's own wording is "IA refuses". Rejected 1b: reports to an agent that cannot edit the IA and needs a new verdict path anyway; 1c: a second run point on a same-language copy is a duplicate part. Dissent: B wants the operator-patch bypass named, adopted as the stated limit; C would add a run point for locale meta files, not adopted (no framework locale route).
- Q2: 2a. Reason: exact identity after encoding noise only; folding or word lists turn an intent judgment into a refusal with no override (signpost 4a). Rejected 2b: can merge distinct words. Dissent: none after rebuttals (B, C, D keep diacritics; D's entity decoding adopted, punctuation stripping not).
- Q3: 3a. Reason: catches the three real exact collisions on the reported site, is a no-op for single-language cells, and adds no localization feature; two rows sharing any part both claim that query. Cost: a single-language keyword that itself contains " / " is split, so a row sharing one side would be refused; none known. Rejected 3b: catches nothing on the reported site and pushes a live pattern to new intake. Dissent: B (one phrase per route and locale) and D (one language per cell) hold 3b.

Binding decisions carried to leaves:
- The function lives beside `parseIaRows` or imports it; no new IA parser.
- Refusal names both routes and the shared phrase.
- No refusal for intent overlap; that stays with [keyword-ownership](keyword-ownership.md) 2a.

Leaf review corrections (A, 2026-11-12, slots/leaf-review-{B,C,D}.md; final-shape check folded into this exchange):
- Only non-empty, non-`-` cells are compared and conflicts count only between distinct routes; noindex pages carry `-` under the keyword-intent contracts rule (B).
- Blocked by keyword-intent: the unchanged SAB-6 and ECOM-6 formulas would be refused (D). Route text only in `arch-create-ia/SKILL.md` (routes default, ecommerce, national-brand, targeted) and `subroutines/targeted/apply-change.md`, so process files change in one leaf (C).
- Tests live under `.claude/hooks/tests/`, run by `hooks:selftest` in `framework:verify:core`; the draft's "no package script" claim was wrong (B, D).
- Entity decode names `&amp; &lt; &gt; &quot; &#39;` and numeric references, no new dependency (D). Criteria add NFC composed/decomposed and quoted/unquoted pairs (C), a second table repeating routes passes (D), and criterion 4's baseline is the committed spine IA fixture (D).
- N4 is pending at charting; the leaf waits on it at handoff (C).
