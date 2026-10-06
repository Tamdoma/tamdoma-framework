# Rows: design-create-design-system decision table

Second agent (this file): verified evidence independently, applied accept/typed-reject to no-evidence rows, verified seed boundaries. Sources: implementation/scan.md (proposals), implementation/judge.md (blind picks), plan D2/D4/D5. All contrast values recomputed by importing contrastRatio/relativeLuminance/parseColor/isLargeText from .claude/skills/test-audit-satellite-network/scripts/contrast-core.ts under bun; inputs recorded per row. All computed values match the scan's Side B numbers exactly.

## Summary

| Final class | Rows | Count |
|---|---|---|
| true | 1, 2, 5, 6, 8 | 5 |
| look-alike | 7, 13, 16 | 3 |
| unsure | 14, 15 | 2 |
| cross-boundary seed | 3, 4, 9, 10, 11, 12 | 6 |

Judge blind score: **10/10 on evidenced rows** (rows 1, 2, 5, 6, 8, 9, 10, 11 plus outside-evidence seeds 3, 12 where evidence names a side; the judge picked the evidenced side on every row where evidence exists). Seeds 9-11 count because computed evidence does name a side even though the fix is cross-boundary. Row 6 counts as evidenced because verification confirmed the judge-cited evidence (typography_class on discovery_answers).

Judge picks rejected: 7, 13, 14, 15, 16, plus boundary-rejects on all six seed rows (3, 4, 9, 10, 11, 12).

## Rows

### Row 1 — Info semantic color family

- Final class: **true** | Winning side: **A** (color-system.md:46 "Info (blue family)")
- Evidence (verified): subroutines/tokens/color-system.md:46 declares the Info family as blue — confirmed at that line. scripts/generate-satellite-tokens.ts:299 generates info as semanticRamp(215); hue 215 sits in the blue band and outside the file's own cyan band (line 603 defines cyan as hue 170-200). libraries/tailwind-colors.md:89 (header "Cyan/Sky (Info)") and :136 (Info = cyan-600/cyan-400) confirmed as the losing occurrences.
- Judge pick: A ("Info (blue family)"). My verdict: **accept** — evidence holds for A; the cyan mapping loses. Judge agreement marker: **agree**.
- Fix scope: libraries/tailwind-colors.md:89 header label and :136 table row (cyan -> blue-family naming/shades). cyan-500 at :205 and the script's cyan sweep are unrelated; leave.

### Row 2 — Google Font mandate in brief template

- Final class: **true** | Winning side: **B** (any source valid)
- Evidence (verified): SKILL.md:261 states "Any source literal is valid (local, provider-embed, google, system); there is no preferred provider"; same rule at subroutines/tokens/typography-scale.md:15 ("Any source is valid ... no preferred provider and no rejected-family list") and kit/quickref.md:42 ("Client fonts are facts from any source ... no rejected families"). The client_fonts schema in typography-scale.md:27 carries source: local | provider-embed | google | system. Only kit/pattern-brief-template.yaml:56,59 asserts "MUST be Google Font". SKILL.md:262 also allows font_family empty when the client supplies no fonts, making the template's mandatory framing stale.
- Judge pick: B. My verdict: **accept** — three independent statements plus the schema carry the rule. Judge agreement marker: **agree**.
- Fix scope: kit/pattern-brief-template.yaml:56,59 comments (remove the Google-Font mandate). See row 6 for the surviving exception-clause wording.

### Row 3 — Large-text pixel definition

- Final class: **cross-boundary seed** | No in-skill fix (D2; side B is outside the skill)
- Verification: contrast-core.ts:216-219 confirmed — isLargeText returns true for fontSizePx >= 24 || (fontWeight >= 700 && fontSizePx >= 18.67); checked isLargeText(18,400)=false, (24,400)=true, (14,700)=false, (18.67,700)=true. In-skill side A occurrences confirmed: kit/quickref.md:43, subroutines/tokens/color-system.md:61, kit/design-system-template.md:116, libraries/wcag-contrast.md:9-10,16-17.
- Judge pick: B (docs corrected to pt->px values). My verdict: **reject — cross-boundary**: deciding side sits outside the skill, so no in-skill fix per D2; the 18px/14px doc phrasing stays in this leaf, recorded for K11. Judge agreement marker: agree (same side picked).

### Row 4 — per-site-design-system route vs v2 absent-token list

- Final class: **cross-boundary seed** | No in-skill fix (D2; the test governs only the v2 manifest)
- Verification: test-satellite-network-blueprint.ts:86-91 V2_ABSENT_TOKENS includes 'per-site-design-system'; :285-289 reads only .claude/workspaces/seo/blueprints/satellite-network-v2.md and :297 checks content.includes(token) on that file alone. grep confirms the manifest has zero 'design' occurrences — skill files are not scanned, so nothing in the skill is required absent. Phase consumers confirmed: verification-gates.json:7, hooks/tests/verification-gates.test.ts:356-365, workspaces/seo/satellite-network/test/run-fixture-network.ts:638 (the fixture blueprint runs per-site-design-system with the real skill). In-skill side A confirmed at SKILL.md:182,319 and subroutines/finalize/satellite-tokens.md:28.
- Judge pick: B (skill's v1 dispatch wording stale). My verdict: **reject — cross-boundary**: the test covers only the manifest; the skill's text documents a real gate phase the fixture consumes, so no in-skill change. Recorded for K11. Judge agreement marker: agree (side B).

### Row 5 — Teal brand.accent contrast comment

- Final class: **true** | Winning side: **B** (comment wrong by math)
- Evidence (recomputed): contrastRatio(parseColor('#0d9488'), parseColor('#ffffff')) = **3.7443**; white-on-teal symmetric = 3.7443. Both fail the file's own contract at libraries/tailwind-colors.md:152-154 (both ways >= 4.5:1). Losing occurrence: libraries/tailwind-colors.md:178 comment "4.5:1 on white" (hex #0d9488 declared at :172).
- Judge pick: B. My verdict: **accept** — computed evidence decisive. Judge agreement marker: **agree**.
- Fix scope: the comment and/or accent shade at :178 per fixer (correct the claim or deepen the shade); wcag-contrast.md tables untouched.

### Row 6 — Brief template conditions on an absent field

- Final class: **true** | Winning side: **A** (exception valid; wording gains the discovery_answers. prefix)
- Evidence (verified): typography_class is confirmed absent from the template's typography: block (kit/pattern-brief-template.yaml:53-65 collects only heading_font, body_font, mono_font) — but it is a real upstream field: SKILL.md:263 ("if discovery_answers.typography_class is exactly system-fonts-operator-tooling") and subroutines/tokens/typography-scale.md:44 ("When discovery_answers.typography_class is exactly ...") both bind it to discovery_answers. SKILL.md:79 confirms discovery_answers is an input alternative to brief_path. So the exception is real; only the unqualified field name misleads.
- Judge pick: A (qualify the field name). My verdict: **accept** — the judge-cited evidence verifies; the scan's "no code evidence decides" is superseded by this confirmed evidence. Judge agreement marker: **agree** (judge picked A; verified evidence supports A's substance).
- Fix scope: kit/pattern-brief-template.yaml:56,59 — qualify as discovery_answers.typography_class. Reconcile with row 2's mandate removal (fixer: both rows touch the same two comment lines).

### Row 7 — Process step count

- Final class: **look-alike** (confirmed unchanged)
- Verification: kit/quickref.md:32-39 lists exactly the six numbered items shown (steps 1, 2, 3, 4, 4.5, 5). SKILL.md:214-288 sequence confirmed: Step 0, Step 0.5, Steps 1-4, 4.5, 5, Final Step. The quickref's six items are a numbering-consistent subset; different counting scope, same term.
- Judge pick: B (realign quickref). My verdict: **reject — not the same case**: the quickref summarizes Steps 1-5(+4.5) and omits startup/final steps by convention; no contradiction to fix. Judge agreement marker: disagree.

### Row 8 — "-600 or darker guarantees AA" claim

- Final class: **true** | Winning side: **B** (claim wrong by math)
- Evidence (recomputed), each -600 vs #ffffff: green-600 #16a34a = **3.2957**, amber-600 #d97706 = **3.1858**, cyan-600 #0891b2 = **3.6820**, teal-600 #0d9488 = **3.7443**, emerald-600 #059669 = **3.7682** — all below 4.5. (blue-600 #2563eb = 5.1686, red-600 #dc2626 = 4.8294 pass.) The same file's teal example at :178 also fails (3.7443).
- Judge pick: B. My verdict: **accept** — five counterexamples computed. Judge agreement marker: **agree**.
- Fix scope: libraries/tailwind-colors.md:156-157 ("Safe choices from any brand palette: Use -600 or darker shade ..."). Also noted: libraries/wcag-contrast.md:107 carries the same claim in prose ("Light mode: Use **-600** or darker shade") — D2 scopes this file's prose to this leaf (sibling owns only the ratio/pass-mark tables); fixer should treat it as a same-row occurrence or flag for review. wcag-contrast.md:101 ("neutral-600 or darker ... guarantee AA") computes true (gray-600 = 7.81 on white) — leave it.

### Rows 9-11 — wcag-contrast.md contrast tables ("On White" / "On Black" / "On Dark Surfaces")

- Final class: **cross-boundary seed** (all three) | No in-skill fix — sibling leaf stale-and-math-facts owns every ratio and pass mark in these tables (plan D2; sibling brief confirmed).
- Verification: cited lines confirmed at libraries/wcag-contrast.md:25-35, 41-48, 54-58. Recomputed (all match scan Side B): on white — gray-900 17.9278, gray-800 15.1335, gray-700 10.3684, gray-600 7.8139, gray-500 4.7417, gray-400 2.5225, blue-600 5.1686, blue-500 3.6779, **green-600 3.2957 (printed "4.5 AA" is wrong — fails body AA)**, red-600 4.8294; on black — gray-50 20.1195, gray-100 19.2620, gray-200 16.6708, gray-300 14.1675, gray-400 8.3251, gray-500 4.4288 (printed "4.6 AA" fails 4.5), gray-600 2.6875; on dark — white/zinc-900 17.7168, zinc-400/zinc-900 6.9128, zinc-500/zinc-900 3.6659 (printed "4.1 Large only": ratio wrong, verdict still holds >=3), white/zinc-950 19.8954, zinc-400/zinc-950 7.7628.
- Judge picks: B on all three. My verdicts: **reject — cross-boundary** (sibling leaf owns; recorded here for handoff). Judge agreement markers: agree (side B on each).

### Row 12 — Large-text relaxation vs enforced gate threshold

- Final class: **cross-boundary seed** | No in-skill fix (enforcement side lives outside the skill)
- Verification: contrast-core.ts:205-210 confirmed — validateSchemeContrast throws on any surface_foreground pair under 4.5 for every text role; SEMANTIC_TEXT_ROLES includes heading (_shared/schemas/semantic-carrier-contract.ts:9 confirmed). Gate registration: verification-gates.json:17-25 (token-contrast, phases ["*"], blocking). Doc side occurrences confirmed at color-system.md:61,77, quickref.md:43, design-system-template.md:116.
- Judge pick: B (docs catch up to the stricter gate). My verdict: **reject — cross-boundary**: the enforced contract is outside this skill; the docs' 3:1 large-text language stays in this leaf, recorded for K11 alongside row 3. Judge agreement marker: agree (side B).

### Row 13 — tokens.yaml content list

- Final class: **look-alike** (confirmed unchanged)
- Verification: SKILL.md:280 and kit/quickref.md:28-29 list the slim file as "(meta, colors, typography, accessibility)". SKILL.md:270-274 (Step 4.5) and kit/pattern-tokens-template.yaml footer comment confirm photo_treatment is conditional and optional ("Optional — only from client-supplied image rules"). Checklist at SKILL.md:371 confirmed. An abbreviated list of mandatory sections does not contradict an optional conditional section.
- Judge pick: B (add "+ optional photo_treatment" to the slim list). My verdict: **reject — not the same case**: the list describes the fixed sections; the optional section's conditional existence is evidence of non-contradiction. Judge agreement marker: disagree.

### Row 14 — Schemes emitted vs theme_mode

- Final class: **unsure** (typed rejection applied; no file changes)
- Verification: kit/design-system-template.md:37 confirmed — "theme-mode must equal meta.theme_mode ... light emits only the light token block ... both emits ... @media (prefers-color-scheme: dark)" — CSS/doc-block language, governing the design-system.md surface. scripts/generate-satellite-tokens.ts:266-268 confirmed — "Both schemes are always emitted" for the satellite tokens.yaml, with theme_mode: themeMode at :285 possibly 'light'. Consistent under that reading: satellite-tokens.schema.json requires only semantic.colors.light; parseContrastTokens (contrast-core.ts:124-132) requires only the schemes meta.theme_mode names; the fixture (run-fixture-network.ts:141-145) runs contrast passes only for named schemes. Extra dormant schemes are valid by construction. pattern-tokens-template.yaml:164 ("Dark Mode (if theme_mode includes dark)") supports the conditional-emission reading for the authored path.
- Judge pick: B (correct template prose to always-both). My verdict: **reject — not the same case** -> final class **unsure** per criterion 5. The template's "emits" describes rendered token blocks (CSS media-pass language), while the generator's "schemes" describes tokens.yaml contents; both statements hold on different artifacts. Nothing proven broken on either side, and "evidenced for the other side" does not apply — the template's rule has its own named reader (pattern-tokens-template.yaml:164). Judge agreement marker: disagree.

### Row 15 — Canonical brand-token path shape

- Final class: **unsure** (typed rejection applied; no file changes)
- Verification: both shapes are live contracts for different readers. Side A shape /.spec/workspaces/[workspace]/deliverables/design/systems/[project]/ confirmed at SKILL.md:157,318 and consumed by workflow/skill-dependencies.yaml:122 (output_path_pattern), design-create-mockup/subroutines/prep/variant-planner.md:361 (design_system_path), and hooks/tests/orchestrator-wrapper.test.ts:212 (asserts this text survives in SKILL.md). Side B shape confirmed: subroutines/finalize/brand-tokens.md:9 example website/.spec/deliverables/design/brand-tokens/; the canonical contract workflow/orchestrator/handoff-schema.md:761 uses /.spec/workspaces/website/deliverables/design/brand-tokens/ for this subroutine's own handoff, promoted to /.spec/shared/deliverables/design/brand-tokens/ (handoff-schema.md:773); hooks/tests/shared-promotion.test.ts:223-226 exercises it. Each side is canonical for a different dispatch (client-brand output vs orchestrator-managed brand-token pack).
- Judge pick: A (correct brand-tokens.md example to the systems shape). My verdict: **reject — not the same case** -> final class **unsure** per criterion 5. Renaming side B to the systems shape would mis-describe the subroutine's own promotion contract (handoff-schema.md:761); renaming side A would break the variant-planner/skill-dependencies readers. Neither side is wrong in its own context. Judge agreement marker: disagree.

### Row 16 — Gate phase field shape

- Final class: **look-alike** (confirmed unchanged)
- Verification: verification-gates.json:7 uses phase string; :18 uses phases ["*"]. Runner accepts both (hooks/posttool/skill-completion.ts:556-558: Array.isArray(gate.phases) else typeof gate.phase === 'string'). Behavior verified by test hooks/tests/verification-gates.test.ts:356-365: satellite-tokens-schema runs only in per-site-design-system, token-contrast runs everywhere. Sibling convention check: dev-build-astro is asserted to use phases arrays (verification-gates.test.ts:345-352), so the array form is the dominant schema — but a shape difference is not a behavioral contradiction.
- Judge pick: B (normalize to phases array). My verdict: **reject — not the same case**: both gate forms are accepted and behaviorally correct; this is internal field-shape inconsistency, not a contradiction the fixer should touch. (Sibling-uniformity cleanup may still be desirable, but it is not a contradiction fix.) Judge agreement marker: disagree.

## Rejection ledger

| Row | Judge pick | Typed reason | Outcome |
|---|---|---|---|
| 3 | B | cross-boundary seed | stays seed; K11 |
| 4 | B | cross-boundary seed | stays seed; K11 |
| 7 | B | not the same case | stays look-alike |
| 9 | B | cross-boundary seed | stays seed (sibling owns) |
| 10 | B | cross-boundary seed | stays seed (sibling owns) |
| 11 | B | cross-boundary seed | stays seed (sibling owns) |
| 12 | B | cross-boundary seed | stays seed; K11 |
| 13 | B | not the same case | stays look-alike |
| 14 | B | not the same case | stays unsure |
| 15 | A | not the same case | stays unsure |
| 16 | B | not the same case | stays look-alike |

## Stale facts

None proposed; none found.
