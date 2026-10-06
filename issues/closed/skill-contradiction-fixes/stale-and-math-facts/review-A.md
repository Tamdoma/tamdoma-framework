# Review A: stale-and-math-facts

Base `e612d10ee07104ad28aa51abe8a1a6520b4dad76`; reviewed head `b705f53c9` (commits `889a7c33e`, `b705f53c9`). Diff: 3 markdown files, 24 insertions, 25 deletions. No test files changed; no `Test-Change:` trailers required or present. No AREA.md in the diff. Debate off, so no positions/rebuttals — expected.

## Verification performed

- Re-ran the `contrast-core.ts` computation for all 24 table pairs: every Ratio cell in `wcag-contrast.md` now equals the computed value at cell precision (script output: "all ratio cells match computed values").
- Criterion-1 grep across both owned files: no output, exit 1.
- Spot-checked the second-agent evidence: quote is verbatim from `pagination-and-incremental-page-loading`, page date `Last updated 2025-12-10 UTC` matches the brief's expected date. URL live-checkable in the commit message.
- Extended the same computation to the file's "Quick Formulas" / "Brand Color Accessibility" claims (consequence check): hue-600 scale on white — 10 of 17 shades fail the 4.5:1 body-text line the same file states (amber 3.19, yellow 2.94, lime 3.09, green 3.30, emerald 3.77, teal 3.74, cyan 3.68, sky 4.10, orange 3.56); yellow-600 2.94 also fails the 3:1 large-heading line the same file states for `-500-600` shades. `-700` shades of the failing families all pass (amber/yellow/lime/green/emerald-700 = 4.92-5.48). Dark-mode `-400` on zinc-900 all pass (6.4-11.75). `neutral-400 or lighter` and `neutral-600 or darker` both still hold and need no change.
- S1 look-alikes confirmed untouched and correctly out of scope: `spider-findings-ingest.md:114` describes Screaming Frog `pagination_all` export columns; blueprint lines 939/996/1544 are generic pagination prose with no signal claim.
- Worker-reported limitation (Gray 500/black 4.43 below 4.5 with stale ✅ AA mark) was repaired inside the W1 commit — plan D3's table had it as "same" marks; the plan cell was wrong, the implementation is right. Deviation noted, no defect.
- Report's pasted check results consistent: parity 17/0, contracts ok, selftest 2196/0, token-contrast 1/0 at both base and head. No rerun needed: no code changed and no specific concern beyond the verified claim above.

## Findings

### Fix F1: brand-shade guidance contradicts the corrected table

`.claude/skills/design-create-design-system/libraries/wcag-contrast.md` lines 66-67 and 107-108:

- Line 66: `| Body text | 4.5:1 | Prefer dark shades (600-900) |`
- Line 67: `| Large headings | 3:1 | Can use medium shades (500-600) |`
- Lines 107-108: `Light mode: Use **-600** or darker shade` / `Dark mode: Use **-400** or lighter shade`

Realistic source: an agent running `design-create-design-system` reads `wcag-contrast.md` in `tokens/color-system` and `targeted/apply-change` contexts (SKILL.md lines 24-50, context-loading-coverage.md:47) and applies this guidance when choosing brand text colors — picking e.g. green-600 or amber-600 body text on white.

Consequence today: the chosen color computes to 2.94-4.10:1, failing WCAG AA body text, while the guidance claims compliance. The corrected table two screens up now marks Green 600 ❌ Fail; the guidance below still routes the reader to exactly that failing shade. This is the same class of wrong-by-math fact the row fixed — derived from it and falsified by it — so it is an occurrence of the W1 fact, inside the leaf's owned file.

Criterion hit: done-criterion 2's substance ("the contrast table tells the model a failing colour passes AA" — the brief's own harm description) and design rule "each fix is its own commit… every occurrence".

Suggested shape (repair seat's call): change line 66's note to name a verified shade family, e.g. `Prefer shades ≥700 for warm hues (orange-yellow-lime); 600 passes only for blue-family and red/pink/rose/violet/purple/fuchsia`, or simply `Verify the specific shade against 4.5:1 — 600 fails for orange, amber, yellow, lime, green, emerald, teal, cyan, sky`. Line 67: `-500-600` → note that yellow-600 fails even 3:1; e.g. `-600 or darker (warm hues need -700)`. Lines 107-108: light mode `-600 or darker` → same correction; dark mode `-400 or lighter` verified safe on zinc-900 and can stay, or get the same "verify" caveat. The replacement must itself be a computed claim, not a new approximation.

## Verdict

`fix` — one Fix (F1). Everything else verified clean.

Doc review line: no documented behavior elsewhere changed; the three edited files are the docs.
