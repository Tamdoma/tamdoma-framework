# Scan: design-create-design-system contradictions

Unit: U1 (scanner). Scope: `.claude/skills/design-create-design-system/` in worktree `design-system-contradictions-u1`, plus cited outside sides. All ratios computed by importing `contrastRatio`/`parseColor` from `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` under bun (not inlined); inputs recorded per row.

## Candidates

### 1. Info semantic color family (seed)

Side A — `subroutines/tokens/color-system.md:46`:
> `- Info (blue family) — light, DEFAULT, dark`

Side B — `libraries/tailwind-colors.md:89` and `:136`:
> `### Cyan/Sky (Info)`
> `| Info | cyan-600 | cyan-400 |`

### 2. Google Font mandate in brief template (seed)

Side A — `kit/pattern-brief-template.yaml:56` (same text repeated at `:59`):
> `# Heading font (for H1-H6, display text) — MUST be Google Font unless typography_class is "system-fonts-operator-tooling"`
> `# Body font (for paragraphs, UI text) — MUST be Google Font unless typography_class is "system-fonts-operator-tooling"`

Side B — `SKILL.md:261`; same rule at `subroutines/tokens/typography-scale.md:15` and `kit/quickref.md:42`:
> `Any `source` literal is valid (`local`, `provider-embed`, `google`, `system`); there is no preferred provider and no rejected-family list.`
> `Any source is valid: `local`, `provider-embed`, `google`, or `system`. There is no preferred provider and no rejected-family list.`
> `Client fonts are facts from any source (`local`, `provider-embed`, `google`, `system`); no rejected families.`

### 3. Large-text pixel definition (seed)

Side A — `kit/quickref.md:43` (same definition at `subroutines/tokens/color-system.md:61`, `kit/design-system-template.md:116`, `libraries/wcag-contrast.md:9-10,16-17`):
> `3:1 large text (at least 18px normal or 14px at weight 700+)`
> `Large text (at least 18px normal or 14px at weight 700+): 3:1 contrast ratio`
> `Large text is only text at least 18px at normal weight or at least 14px at weight 700 or greater`
> `| Large text (≥ 18px or 14px bold) | **3:1** | 4.5:1 |` / `**18px (1.125rem)** or larger at normal weight` / `**14px (0.875rem)** or larger at **bold** weight (700+)`

Side B — `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:217-219` (outside the skill):
> `// WCAG large text is 18pt / 14pt bold, which is 24px and 18.67px.`
> `return fontSizePx >= 24 || (fontWeight >= 700 && fontSizePx >= 18.67);`

### 4. per-site-design-system route vs v2 absent-token list (seed)

Side A — `SKILL.md:319` (also `SKILL.md:182`, `subroutines/finalize/satellite-tokens.md:28`, `verification-gates.json:7`):
> `- Satellite `per-site-design-system` dispatch selecting `finalize/satellite-tokens`: `[output_path]/05-design-system/` with `design-system.md` and `tokens.yaml`.`
> `Invoke as the finalize surface for the `per-site-design-system` phase.`
> `"phase": "per-site-design-system",` (gate `satellite-tokens-schema`)

Side B — `.claude/workflow/scripts/test-satellite-network-blueprint.ts:86-91,297` (outside the skill; scan target is `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, line 285):
> `const V2_ABSENT_TOKENS = [ ... 'per-site-design-system', ... ]`
> `const absent = V2_ABSENT_TOKENS.filter((token) => content.includes(token));` where `content` is the v2 manifest read at line 289

### 5. Teal brand.accent contrast comment (seed)

Side A — `libraries/tailwind-colors.md:178` (hex declared at `:172`):
> `--color-brand-600: #0d9488;`
> `--color-brand-accent: var(--color-brand-600);  /* 4.5:1 on white */`

Side B — computed via `contrastRatio`/`relativeLuminance` from `contrast-core.ts:186-210`; inputs: `parseColor("#0d9488")` vs `parseColor("#ffffff")` = 3.7443:1; white on teal = 3.7443:1. The file's own contract at `libraries/tailwind-colors.md:152-154`:
> `The accent color must pass contrast both ways:`
> `1. `brand.accent` text on white background ≥ 4.5:1`
> `2. White text on `brand.accent` background ≥ 4.5:1`

### 6. Brief template conditions on an absent field

Side A — `kit/pattern-brief-template.yaml:56,59`:
> `— MUST be Google Font unless typography_class is "system-fonts-operator-tooling"`

Side B — `kit/pattern-brief-template.yaml:53-65` (entire `typography:` block has no `typography_class` field) vs `SKILL.md:263`:
> `**Only exception:** if `discovery_answers.typography_class` is exactly `"system-fonts-operator-tooling"`, record the single system entry...`
(the template collects only `heading_font`, `body_font`, `mono_font`)

### 7. Process step count

Side A — `kit/quickref.md:32-39`:
> `## Process (6 steps)` listing steps 1, 2, 3, 4, 4.5, 5

Side B — `SKILL.md:214-288`:
> `### Step 0: Load Handoff (BLOCKING)`, `### Step 0.5: Business Data Discovery`, `### Step 1: Input Validation (BLOCKING)`, `### Step 2`, `### Step 3`, `### Step 4`, `### Step 4.5`, `### Step 5`, `### Final Step: Write Execution Log`

### 8. "-600 or darker guarantees AA" claim

Side A — `libraries/tailwind-colors.md:156-157`; same rule at `libraries/wcag-contrast.md:117` (`Light mode: Use **-600** or darker shade`):
> `**Safe choices from any brand palette:**`
> `- Use `-600` or darker shade (e.g., `blue-600`, `emerald-600`)`

Side B — computed via `contrastRatio` (`contrast-core.ts:199-202`), text color vs `#ffffff`: green-600 `#16a34a` = 3.30, cyan-600 `#0891b2` = 3.68, teal-600 `#0d9488` = 3.74, emerald-600 `#059669` = 3.77, amber-600 `#d97706` = 3.19. The file's own failure example at `libraries/tailwind-colors.md:178`:
> `--color-brand-accent: var(--color-brand-600);  /* 4.5:1 on white */` (teal-600 computes 3.74:1)

### 9. "On White" contrast table rows

Side A — `libraries/wcag-contrast.md:25-35` (verbatim):
> `| Black | #000000 | 21:1 | ✅ AAA | ✅ AAA |`
> `| Gray 900 | #171717 | 18.1:1 | ✅ AAA | ✅ AAA |`
> `| Gray 800 | #262626 | 14.7:1 | ✅ AAA | ✅ AAA |`
> `| Gray 700 | #404040 | 10.4:1 | ✅ AAA | ✅ AAA |`
> `| Gray 600 | #525252 | 7.5:1 | ✅ AAA | ✅ AAA |`
> `| Gray 500 | #737373 | 4.6:1 | ✅ AA | ✅ AAA |`
> `| Gray 400 | #a3a3a3 | 2.7:1 | ❌ Fail | ⚠️ UI only |`
> `| Blue 600 | #2563eb | 4.5:1 | ✅ AA | ✅ AAA |`
> `| Blue 500 | #3b82f6 | 3.1:1 | ❌ Fail | ✅ AA |`
> `| Green 600 | #16a34a | 4.5:1 | ✅ AA | ✅ AAA |`
> `| Red 600 | #dc2626 | 4.5:1 | ✅ AA | ✅ AAA |`

Side B — computed via `contrastRatio`, each hex vs `#ffffff`: 21.00, 17.93, 15.13, 10.37, 7.81, 4.74, 2.52, 5.17, 3.68, 3.30, 4.83.

### 10. "On Black" contrast table rows

Side A — `libraries/wcag-contrast.md:41-48` (verbatim):
> `| White | #FFFFFF | 21:1 | ✅ AAA | ✅ AAA |`
> `| Gray 50 | #fafafa | 19.9:1 | ✅ AAA | ✅ AAA |`
> `| Gray 100 | #f5f5f5 | 18.1:1 | ✅ AAA | ✅ AAA |`
> `| Gray 200 | #e5e5e5 | 14.2:1 | ✅ AAA | ✅ AAA |`
> `| Gray 300 | #d4d4d4 | 11.0:1 | ✅ AAA | ✅ AAA |`
> `| Gray 400 | #a3a3a3 | 7.8:1 | ✅ AAA | ✅ AAA |`
> `| Gray 500 | #737373 | 4.6:1 | ✅ AA | ✅ AAA |`
> `| Gray 600 | #525252 | 2.8:1 | ❌ Fail | ⚠️ UI only |`

Side B — computed via `contrastRatio`, each hex vs `#000000`: 21.00, 20.12, 19.26, 16.67, 14.17, 8.33, 4.43, 2.69.

### 11. "On Dark Surfaces" contrast table rows

Side A — `libraries/wcag-contrast.md:54-58` (verbatim):
> `| Zinc 900 (#18181b) | White | #FFFFFF | 18.4:1 | ✅ AAA |`
> `| Zinc 900 (#18181b) | Zinc 400 | #a1a1aa | 6.9:1 | ✅ AAA |`
> `| Zinc 900 (#18181b) | Zinc 500 | #71717a | 4.1:1 | ⚠️ Large only |`
> `| Zinc 950 (#09090b) | White | #FFFFFF | 20.4:1 | ✅ AAA |`
> `| Zinc 950 (#09090b) | Zinc 400 | #a1a1aa | 7.6:1 | ✅ AAA |`

Side B — computed via `contrastRatio`: white/#18181b = 17.72, #a1a1aa/#18181b = 6.91, #71717a/#18181b = 3.67, white/#09090b = 19.90, #a1a1aa/#09090b = 7.76.

### 12. Large-text threshold vs enforced gate threshold

Side A — `subroutines/tokens/color-system.md:61,77` and `kit/quickref.md:43` and `kit/design-system-template.md:116`:
> `- Large text (at least 18px normal or 14px at weight 700+): 3:1 contrast ratio`
> `- [ ] All text colors meet WCAG AA (4.5:1 body, 3:1 large)`

Side B — `contrast-core.ts:205-210` enforcing via `verify-token-contrast.ts` (a blocking gate, `verification-gates.json:17-25`); `SEMANTIC_TEXT_ROLES` includes `heading` (`.claude/skills/_shared/schemas/semantic-carrier-contract.ts:9`):
> `for (const textRole of textRoles) { ... if (ratio < 4.5) { throw new Error(...) } }` — every `surface_foreground` role including `heading` is held to 4.5, with no large-text relaxation.

### 13. tokens.yaml content list

Side A — `SKILL.md:280` (same list at `kit/quickref.md:28-29`):
> `- `tokens.yaml`: Slim token file (meta, colors, typography, accessibility)`

Side B — `SKILL.md:270-274` and `kit/pattern-tokens-template.yaml` photo_treatment footer comment:
> `Write a `photo_treatment` section in `tokens.yaml` (after the accessibility section)...`
> `# PHOTO TREATMENT (Optional — only from client-supplied image rules)`

### 14. Schemes emitted vs theme_mode

Side A — `kit/design-system-template.md:37`:
> `theme-mode` must equal `meta.theme_mode` in `tokens.yaml`. `light` emits only the light token block`

Side B — `scripts/generate-satellite-tokens.ts:266-268,285` (evidence surface, not a fix target):
> `// Both schemes are always emitted ...`
> `const schemes: Scheme[] = ['light', 'dark'];` with `theme_mode: themeMode` (light possible)

### 15. Canonical brand-token path shape

Side A — `SKILL.md:157,318`:
> `/`.spec/workspaces/[workspace]/deliverables/design/systems/[project]/` (e.g. and canonical dispatch path)

Side B — `subroutines/finalize/brand-tokens.md:9`:
> `Canonical brand token deliverable directory (for example `website/.spec/deliverables/design/brand-tokens/`)`

### 16. Gate phase field shape

Side A — `verification-gates.json:7`:
> `"phase": "per-site-design-system",` (gate `satellite-tokens-schema`)

Side B — `verification-gates.json:18`:
> `"phases": ["*"],` (gate `token-contrast`)

## Proposals

1. **true** — winning side B (cyan). Evidence: `tailwind-colors.md:89,136` names cyan explicitly for Info in both the palette header and the recommendations table; Tailwind treats blue and cyan as separate scales. "blue family" is the losing phrasing.
2. **true** — winning side B (any source valid). Evidence: three files state the any-source rule (`SKILL.md:261`, `typography-scale.md:15`, `quickref.md:42`) and the `client_fonts` schema carries `local | provider-embed | google | system`; only the brief template asserts the Google Font mandate.
3. **cross-boundary seed** — side B sits outside the skill; no in-skill fix per D2. Recorded: skill text says 18px/14px bold; enforced code says 24px/18.67px bold (the WCAG pt→px conversion). Both candidate-fix sides' in-scope occurrences: quickref.md:43, color-system.md:61, design-system-template.md:116, wcag-contrast.md:9-10,16-17.
4. **cross-boundary seed** — side B is outside the skill. Re-class notes: the absent-token check scans only `satellite-network-v2.md` (test lines 285-289), not the skill file, so no text in the skill is "required absent" by that test. The phase is registered in `verification-gates.json:7` and consumed by `hooks/tests/verification-gates.test.ts:356-365` plus fixture `run-fixture-network.ts:638`; skill text stays, record for K11.
5. **true** — winning side B (the comment is wrong by math). Evidence: `contrastRatio(#0d9488, #ffffff)` = 3.7443 via imported `contrast-core.ts` functions under `bun -e` (recorded above); fails the file's own two-way 4.5 rule at `tailwind-colors.md:152-154`. Fix touches the comment/example, not `wcag-contrast.md` tables, so in scope.
6. **unsure** — brief template conditions on `typography_class` but never collects it (the field only arrives via `discovery_answers` per SKILL.md:263). Either the template is missing a field or the condition text is stale; no code evidence decides which.
7. **look-alike** — quickref lists its own six numbered items; it summarizes Steps 1-5 plus 4.5 and omits startup/final steps by convention. Same term ("steps"), different counting scope.
8. **true** — winning side B (the rule is wrong by math). Evidence: five of the palette's -600 shades compute below 4.5 on white (3.19-3.77) via imported `contrastRatio`, inputs recorded above; the same file's teal example at :178 fails. In-scope prose/examples, not a `wcag-contrast.md` contrast table; note `wcag-contrast.md:117` carries the same claim — its fix classification is deferred to the sibling leaf since it sits inside that file's quick-formulas prose.
9. **cross-boundary seed** — sibling leaf `stale-and-math-facts` owns the `wcag-contrast.md` contrast tables (plan D2). Row diffs (printed → computed): Gray 900 18.1→17.93, Gray 800 14.7→15.13, Gray 700 10.4→10.37, Gray 600 7.5→7.81, Gray 500 4.6→4.74, Gray 400 2.7→2.52, Blue 600 4.5→5.17, Blue 500 3.1→3.68, **Green 600 4.5 "AA" → 3.30 fails**, Red 600 4.5→4.83.
10. **cross-boundary seed** — same exclusion. Row diffs (printed → computed): Gray 50 19.9→20.12, Gray 100 18.1→19.26, Gray 200 14.2→16.67, Gray 300 11.0→14.17, Gray 400 7.8→8.33, Gray 500 4.6→4.43, Gray 600 2.8→2.69.
11. **cross-boundary seed** — same exclusion. Row diffs (printed → computed): white/zinc-900 18.4→17.72, zinc-400/zinc-900 6.9→6.91, zinc-500/zinc-900 4.1 "Large only"→3.67, white/zinc-950 20.4→19.90, zinc-400/zinc-950 7.6→7.76.
12. **cross-boundary seed** — enforcement side lives in `test-audit-satellite-network` and `_shared` (outside the skill); no in-skill fix. Recorded for U2/judge: docs allow 3:1 for large text but the blocking gate rejects any `surface_foreground` role (heading included) under 4.5.
13. **look-alike** — "(meta, colors, typography, accessibility)" is a non-exhaustive slim-list; photo_treatment is conditional and optional, so the list is not contradicted, just abbreviated.
14. **unsure** — template says `light` emits only the light block; the satellite generator always emits both schemes and stamps `meta.theme_mode` independently. Plausibly two different outputs (authored vs generated), but both produce `tokens.yaml` in the same shape; no evidence decides which rule governs.
15. **unsure** — SKILL.md's canonical dispatch path and the subroutine's "for example" canonical path name different directory shapes (`design/systems/[project]/` vs `design/brand-tokens/`). Both are framed as examples; which is canonical is unresolved.
16. **look-alike** — the runner accepts both `phase` string and `phases` array (`skill-completion.ts` gate loop: `Array.isArray(gate.phases)` else `typeof gate.phase === 'string'`); both gates work. Internal inconsistency of field shape, not a behavioral contradiction.
