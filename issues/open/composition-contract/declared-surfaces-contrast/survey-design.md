# Survey: declared-surfaces-contrast live code surfaces

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast
Survey supports the leaf at issues/open/composition-contract/declared-surfaces-contrast/design.md.
Legend: CHANGE = edit in this leaf. READ = read for context, no edit. OOS = out of scope (design.md excludes satellite network files; Q3 3a).

Drift from the brief's line hints: color-system.md lives at subroutines/tokens/color-system.md (no libraries/ copy); rule 20 is contracts.md:322 not :321; compositions quickref is kit/quickref.md:36-42; the validator checklist line is :339 not :328; Check 16 Check 3 lives in dev-build-astro/scripts/lib/architecture/composition-checks.js (not under design-create-compositions).

## 1. design-create-design-system

### SKILL.md:255-257 — CHANGE
Line 257 verbatim: "Complete palette: brand colors (primary, secondary, accent with full 50-950 scales), neutral scale, semantic colors (success, warning, error, info), surface colors (base, card, elevated), typography colors (primary, secondary, muted, inverse), border colors. Verify WCAG AA contrast."
Role: Step 3 of the producer's process; fixes the three-surface vocabulary.
Minimal change: drop the fixed surface list; declare named backgrounds each with text colors.
Checklist at :357-358 ("Color system includes surfaces ... WCAG 2.1 AA") is neutral enough to survive; verify only.

### subroutines/tokens/color-system.md:31-79 — CHANGE
- :31-34 verbatim: "**3. Surface Colors:** - Base (main background) - Card (elevated surface) - Elevated (modals, dropdowns)" — the closed trio.
- :57-62 WCAG thresholds, verbatim: "- Body text: 4.5:1 contrast ratio (AA) / - Large text (at least 18px normal or 14px at weight 700+): 3:1 contrast ratio / - Interactive elements: 3:1 contrast ratio". Design corrects :61-62: link and button text follow the text threshold, not a blanket 3:1 interactive threshold.
- :64 verbatim: "Verify the complete reachable cross-product for each emitted scheme: every `base`, `card`, and `elevated` surface paired with `body`, `heading`, `muted`, `link`, and `inverse`. Write those references under `semantic.colors.<scheme>.surface_foreground`; missing schemes, surfaces, roles, or token references are invalid. Image and gradient surfaces require a deterministic scrim and worst-case-composite proof." — the cross-product instruction to rewrite for declared names.
- :72-79 validation checklist repeats "Surfaces include base, card, elevated" and the four text roles.

### kit/pattern-tokens-template.yaml:136-186 — CHANGE
Per-scheme block (light :141-161, dark :166-186):
- :142-145 "surface: base: "" card: "" elevated: """ — becomes a map of declared background names.
- :146-150 "text: primary/secondary/muted/inverse" — shared text palette referenced by each background.
- :158-161 surface_foreground rows, verbatim: "base: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }" — per-background foreground map shape to keep.

### kit/design-system-template.md:51-57, 108-120 — CHANGE
- :51-57 "### 2.3 Surface Colors" table hardcodes surface-base/card/elevated rows with purposes.
- :110 verbatim: "For every emitted scheme and every semantic surface (`base`, `card`, `elevated`), record all five foreground roles (`body`, `heading`, `muted`, `link`, `inverse`) resolved through `semantic.colors.<scheme>.surface_foreground`."
- :116 verbatim: "A section wrapper derives its foreground role from its single semantic surface class; descendants may select only roles allowed by that surface's map." — carrier rule to reword.
- :120 stamp sentence stays.

### kit/quickref.md:43-45 — CHANGE
- :43 "verified across every reachable scheme × surface × foreground role" — reword to declared names.
- :44 verbatim: "each emitted scheme defines `surface_foreground` mappings for `base`, `card`, and `elevated`" — direct vocabulary fix.
- :45 stamp rule stays.

### libraries/tailwind-colors.md:98-126, 137-157, 183-193 — CHANGE
- :100-112 "Light Mode Surfaces / Dark Mode Surfaces" map surface-base/card/elevated to neutral scale picks.
- :145 verbatim: "| `brand.accent` | Link-role source and decorative accent | ≥4.5:1 on every mapped semantic surface |" — universal accent-on-every-surface rule the leaf removes.
- :151-153 verbatim: "The accent color must pass contrast both ways: 1. `brand.accent` text on white background ≥ 4.5:1 2. White text on `brand.accent` background ≥ 4.5:1" — accent/white rule removed.
- :186-193 prohibited/good example uses "bg-surface-elevated text-role-inverse" as the closed carrier.

### libraries/wcag-contrast.md:111-112 — CHANGE (small)
Verbatim: "- Use `placeholder:text-role-muted` within a `bg-surface-* text-role-body` carrier."

### scripts/verify-token-contrast.ts (whole file) — CHANGE (core script)
- :10 verbatim: "import { parseContrastTokens } from '../../test-audit-satellite-network/scripts/contrast-core';" — the import the leaf replaces with its own website reader.
- :26-33 tokenDigest: sha256 over canonical JSON of {theme_mode, primitive_colors, semantic_colors}.
- :43-49 checkContract wraps parseContrastTokens; halt code CONTRAST_SURFACE_FOREGROUND. :51-59 verifyFile: contract check then digest equality, CONTRAST_VERIFIED_STALE.
- :62-89 applyStamp inserts/rewrites the "  contrast_verified: "<sha256>"" line inside the accessibility: block (appends block if absent).
- :96-99 stampTokensFile: exported for dev-render-satellite/scripts/site-dist.ts:707 ("the render pipeline cannot ship unstamped tokens"). Preserve signature and semantics — the satellite pipeline is OOS and must not break.
- :117-220 selfTest(): five fixtures under .temp/token-contrast/. validTokensYaml (:136) and operatorToolingYaml (:160) both use the base/card/elevated + surface_foreground shape via the foregroundRoles constant (:126). Cases: unstamped-valid, stamp/verify, missing-surface-foreground-role, palette-edited-after-stamp, stamp-refuses-broken, failing-pair (primary "#ffffff" on white). Rewrite fixture strings to the declared-names shape; keep one legacy-shape fixture if legacy acceptance is proven here.
- Website reader vs satellite path split: contrast-core.ts:98-133 (parseScheme/parseContrastTokens) enforces exact surfaceRoles keys via assertExactKeys (:70-76) and calls validateSchemeContrast (:201-215) — universal 4.5:1 on every surface×role pair. The website reader drops exact-keys for surfaces (any declared names), drops the universal token-pair check (design: "Token pairs are not held to universal 4.5:1 before rendering"), and checks only pairs the design uses. Numeric helpers shared: parseColor/compositeColor/relativeLuminance/contrastRatio/isLargeText at contrast-core.ts:135-219.
- "Legacy stamps accepted": the digest covers semantic.colors as a whole, so a stamped file stays valid only if the reader accepts its shape. site-dist.ts stamps satellite-shaped tokens through stampTokensFile, and hooks/tests/verification-gates.test.ts:60-90 asserts --stamp succeeds on a legacy base/card/elevated fixture — the new reader must accept the legacy vocabulary or both break.
- Exported API to preserve: runCases (:224) for test/token-contrast-runner.test.ts; stampTokensFile for site-dist.ts.

### test/token-contrast-runner.test.ts — READ
Runner-aggregation contract over runCases only; no vocabulary dependency.

### verification-gates.json:15-22 — READ
Wildcard gate "token-contrast" runs verify-token-contrast.ts --verify with three candidate paths in every phase. Keep the CLI contract (--verify/--stamp/--self-test).

### subroutines/finalize/brand-tokens.md:40,52 — READ; finalize/satellite-tokens.md:40,52 — OOS-read
Both invoke --stamp and checklist the stamp. Fine while --stamp keeps working.

### subroutines/targeted/apply-change.md:28 — READ
Re-stamps on color edits.

## 2. design-create-compositions

### kit/contracts.md — CHANGE
- :45 verbatim: ""background": "bg-surface-base | bg-surface-card | bg-surface-elevated"," — schema example becomes the three-state form.
- :61 verbatim: "bodyBackground: One semantic surface class for the page body/outermost wrapper: `bg-surface-base`, `bg-surface-card`, or `bg-surface-elevated`" — closed-class body field.
- :80 verbatim: "background: Exactly one closed semantic surface class for this text-bearing section wrapper: `bg-surface-base`, `bg-surface-card`, or `bg-surface-elevated`. Do not use raw palette, image, or gradient classes as the contrast carrier; an image/gradient decoration needs a deterministic scrim beneath text." — the field contract to replace with omitted/empty | "<declared-name>" | { component_owned: { component, variant } }.
- :96,119,136,158 — template example bodyBackground/section values; rewrite examples.
- :177 — template-level bodyBackground, same closed-class text as :61.
- :216-222 Wrapper/Child Ownership Contract, verbatim: "Wrapper (`component`) | Renders once as the section shell and owns spacing, background, decorations, and insertion point." — closest existing language to "component paints its own", but it is atom-mode shell ownership, not a component-owned background state.
- :322 rule 20, verbatim (whole line): "20. **Background parity:** Adjacent sections sharing the same `background` class are a validation error, not a warning." — delete. No rule 21 exists; renumbering is a leaf decision.
- Component-owned precedent: nothing else. No field anywhere distinguishes a component-painted background — component_owned is a new contract surface.

### kit/quickref.md:36-42 — CHANGE
Verbatim: "## Background Rhythm / Apply alternating backgrounds for visual rhythm: 1. `bg-surface-base` — default for most sections / 2. `bg-surface-card` — alternating surface / 3. `bg-surface-elevated` — CTA and emphasized sections / 4. Follow the pattern from the chosen variant" — producer alternation instruction.

### SKILL.md:194, 222-258 — CHANGE
:194 "Read design system tokens for background/color decisions" survives. :232,241,254 example JSON hardcodes "background": "bg-surface-base|card".

### subroutines/build/page-composition.md — CHANGE
- :100-106 verbatim: "#### Step 4: Assign Backgrounds / Apply alternating background rhythm from the variant aesthetic ... using the closed semantic surface vocabulary: - Primary sections: `bg-surface-base` - Alternating sections: `bg-surface-card` - CTA sections: `bg-surface-elevated` - Follow the pattern established in the component library" — replace with the three-state assignment.
- :186 example "background": "bg-surface-base".
- :207 verbatim: "- [ ] Background rhythm is consistent (alternating pattern)" — remove.

### subroutines/build/template-composition.md:119, 242 — CHANGE
:119 generic tokens read survives; :242 verbatim "- [ ] Background rhythm is consistent with CUSTOM page compositions" — remove.

### subroutines/finalize/composition-validator.md — CHANGE
- :144-151 Gate 6, verbatim: "### Gate 6: Consistency Check / Cross-reference compositions for consistency: / 1. Adjacent sections within a page must not share the same `background` class — background parity is an error. Violations → `HALT: BACKGROUND_PARITY: [page, section_ids]`. / 2. Chrome components (header, footer) should be consistent across template types / 3. Image assignments should be semantically appropriate ... / Items 2–3 inconsistencies → WARN (not HALT) with list in validation report." — delete item 1; decide whether the gate heading survives as warnings-only.
- :339 verbatim: "- [ ] Background parity violations halted as errors" — remove.

### kit/fixtures/composition-rules/*.json — 13 fixtures CHANGE or DELETE
- background-parity-negative.json — expectedHalt: "BACKGROUND_PARITY", two adjacent bg-surface-base sections; becomes a pass case or is deleted (design says pass case).
- positive.json — 4×bg-surface-base, 2×card, 1×elevated across two compositions.
- multi-source-positive.json — 2×base, 1×card, 1×elevated.
- 10 negatives (conditional-cta, content-authority-ambiguous, content-source-duplicate, content-source-empty-list, cta-terminal, geo-surface-multiple, orphan-by-removed-assignment, orphan-section, props-only-empty, props-only-item-field) all carry bg-surface-* values; rewrite to drop the fixed classes.

### scripts/verify-composition-rules-fixtures.js — CHANGE
- :146-157 validateBackgroundParity verbatim core: "if (previous.background && previous.background === current.background) { return `BACKGROUND_PARITY: ${pageLabel(composition)}, ${previous.component},${current.component}`; }" — delete fn and its call loop at :190-194.
- :228 'BACKGROUND_PARITY' sits in the docs-code list asserting "HALT: <code>" appears in validatorMarkdown — remove the entry or the check fails once Gate 6 text is gone.
- Fixture list entry 'background-parity-negative' — remove/rename.

### scripts/verify-canonical-section-coherence-fixtures.js:174-180 — CHANGE
Docs-code list includes 'BACKGROUND_PARITY' asserting validatorMarkdown contains "HALT: BACKGROUND_PARITY" — remove the entry.

### test/aggregation.test.ts:58-69 — READ
Only breaks cta-terminal-negative and orphan-section-negative fixtures; survives if fixture names stay.

## 3. design-create-components

### kit/contracts.md — CHANGE
- :184 example '"background": ""' — already demonstrates inherit-by-empty.
- :343 "Container components ... define section layout, background, padding" — survives.
- :430-445 pageComposition example: :432 bodyBackground "bg-surface-base"; :437-440 section values bg-surface-base/card/base/elevated.
- :451 verbatim: "| `bodyBackground` | string | Yes | Exactly one of `bg-surface-base`, `bg-surface-card`, or `bg-surface-elevated` for the page `<body>` or outermost wrapper |".
- :462 verbatim: "| `background` | string | No | Exactly one of `bg-surface-base`, `bg-surface-card`, or `bg-surface-elevated` for this section's wrapper (empty string inherits the body's single semantic surface) |" — already encodes inherit-as-empty; extend to declared names + component_owned.
- :466 "alternating backgrounds, decoration density" — prose mention.

### libraries/tailwind-rule.md:26-27 — CHANGE
- :26 verbatim: "**Foreground roles:** Use only `text-role-body`, `text-role-heading`, `text-role-muted`, `text-role-link`, or `text-role-inverse`; do not add opacity modifiers that escape the closed role vocabulary." — foreground roles are not in the removal list; keep.
- :27 verbatim: "**Surface tokens:** Use only `bg-surface-base`, `bg-surface-card`, or `bg-surface-elevated` for text-bearing surfaces." — closed-class rule to rewrite for declared names.

### subroutines/phases/whole-skill-default.md — CHANGE
- :152 "capture composition metadata: background class from parent/adjacent elements".
- :280 verbatim: "**Subsection variant rule:** When creating OverflowContent or any subsection component, its `variant` (background) must differ from the parent section's background. ... produces an undifferentiated blob -- this is a violation." — a form rule internal to component build; leaf decision whether it survives.
- :308 '"wrapperClasses": "bg-surface-card py-16"' example; :345-353 pageComposition example values; :361 "alternating background pattern from the variant".

### subroutines/analysis/section-extraction.md:92,113 — CHANGE
:92 "| `background` | Background class for this section (from variant HTML parent/adjacent elements)"; :113 "| `background` | Assigned from variant's alternating background rhythm |".

### subroutines/analysis/gap-analysis.md:106,203 — READ/minor
Generic background mentions only.

### subroutines/build/component-construction.md:80,187 — CHANGE
:187 verbatim: "- Alternate backgrounds between adjacent sections".

### libraries/canonical-sections/client-gallery.md:63, service-area-grid.md:83 — CHANGE
Both embed '"background": "bg-surface-base"' in the canonical composition example.

### kit/quickref.md:39 — READ
Generic "with backgrounds" mention survives.

## 4. dev-build-astro (owned surfaces per leaf architecture)

### libraries/tailwind-integration.md:45-95 — CHANGE
- :45 body example "bg-surface-base text-role-body".
- :54 verbatim: "`tokens.yaml` must provide the complete closed `semantic.colors.<scheme>.surface_foreground` map for every scheme declared by `meta.theme_mode`. If any surface or foreground-role mapping is missing, halt instead of inventing a pair."
- :56-60 verbatim: "Closed surface vocabulary: - `bg-surface-base` - `bg-surface-card` - `bg-surface-elevated`".
- :70 verbatim: "Every text-bearing wrapper carries exactly one surface class. Text descendants use only roles permitted by that surface's map."
- :74-87 Runtime Binding verbatim start: "Generate explicit surface utilities. Each surface sets its background and all five inherited role variables; each `text-role-*` utility reads the nearest surface's variable." with the .bg-surface-* { --role-* } CSS pattern — generalize to any declared background name.

### libraries/tailwind-integration-reference.md:85-126 — CHANGE
Worked CSS: --surface-<name>-<role> variables, .bg-surface-base/card/elevated blocks, .text-role-* utility definitions, and theme_mode media-query scheme rules (:126). Rewrite as declared-name-driven emission.

### subroutines/phases/page-assembly.md:194, 240, 340, 397 — CHANGE
- :194 verbatim: "- Apply `background` classes from composition" — must special-case component_owned (never add a background).
- :240 atom-mode wrapper "owns spacing, background, decorations".
- :340 example: "<SectionSpecialtyBody background="bg-surface-base" foregroundRole="text-role-body">".
- :397 checklist "[ ] Background classes applied from composition".

### subroutines/phases/whole-skill-default.md:293-297, 885 — CHANGE
- :296 verbatim: "`background` (exactly one semantic `bg-surface-base|card|elevated` contrast carrier, or inherited from the body)". :297 "the single semantic `bodyBackground` surface for the page wrapper".
- :885 subsection "variant must differ from the parent section's background -- use a transitional color".

### libraries/content-separation-patterns.md:394-404, 427-430 — CHANGE (decide)
Transitional-background heuristic: :394 "Subsections use a transitional background. One step away on the palette from the parent section ... Never the same background as the parent."; :428 fallback "const wrapperCls = overflowConfig?.wrapperClasses ?? 'bg-surface-card py-16';". Adjacent to (not identical with) re-alternation — leaf decision.

### scripts/lib/architecture/composition-checks.js:221-233 — CHANGE (the removal)
Check 16 (checkCompositionParity) Check 3, verbatim:
    // Check 3: Background-class parity for sections with specified backgrounds
    for (const section of sortedSections) {
      if (!section.component || !section.background) continue;
      const variants = compIdToPascalVariants(section.component);
      // Check if the route file contains the expected background class near the component
      if (!routeContent.includes(section.background)) {
        if (strict) {
          violations.push(`Template ${templateType}: Background "${section.background}" for ${section.component} not found in route file`);
        } else {
          console.log(`  [WARN] Template ${templateType}: Background "${section.background}" for ${section.component} not found in route file`);
        }
      }
    }
Note: this is a route-file-contains-string test for template dynamic routes only; the CUSTOM branch (:104-136) has no background check. Delete the block, keep Checks 1-2 (component references, render order).

### Invocation chain for the removed check — READ
verify-astro-architecture.js:860-872 runs checkCompositionParity as "Check 16" under the gate "architecture-compliance" (dev-build-astro/verification-gates.json:36, phase development). Command lines: post-build-gate.md:163,165; pre-page-gate.md:80,83. Only Check 16's Check 3 is background; the rest of composition parity stays.

### kit/contracts.md:120-141, 195-196 — CHANGE
Composition example carries "background": "bg-surface-base"/"bg-surface-card" (:132,138); assembled-page example emits className="bg-surface-base text-role-body" (:195-196).

### Kit templates + status-page generator + test layouts — CHANGE
bg-surface-* literals that must "build as the class of the matching declared background":
- kit/pattern-layout-template.astro:146,150,178; kit/emdash/pattern-emdash-layout.astro:99,105,122 (body bg-surface-base, skip-link bg-surface-elevated, footer bg-surface-card)
- kit/form-error.astro:9,13; kit/thank-you.astro:39,43
- kit/pattern-page-template.astro:94,97; kit/pattern-button-template.astro:54-70 (hover/active bg-surface-card)
- scripts/generate-status-pages.mjs:28-34 embeds the same section markup
- test/emdash-kit/site/src/layouts/BaseLayout.astro:106,110,128; test/mpa-navigation/src/layouts/BaseLayout.astro:96,100,128

### subroutines/phases/post-build-gate.md, pre-page-gate.md — READ
CLI invocations only; no background text.

## 5. Satellite path — OOS, must keep working

- test-audit-satellite-network/scripts/contrast-core.ts (492 lines) — OOS (Q3 3a). Holds assertExactKeys (:70-76), numeric helpers (:135-219), rendered-evidence evaluator (:226-295), validateStaticSemanticCarrier (:349-390), SATELLITE_COLOUR_PAIRS (:396-431), checkSatellitePairs (:484-492).
- _shared/schemas/semantic-carrier-contract.ts — OOS. Defines SEMANTIC_SURFACE_PREFIX 'bg-surface-', SEMANTIC_SURFACE_ROLES ['base','card','elevated'], SEMANTIC_TEXT_PREFIX 'text-role-', SEMANTIC_TEXT_ROLES, and class regexes. Consumed by contrast-core, generate-satellite-tokens.ts, 12 dev-render-satellite renderers (1.0.0-1.6.3), check-colour-allowlist.ts.
- design-create-design-system/scripts/generate-satellite-tokens.ts — OOS. Generates base/card/elevated palettes; imports contrast-core helpers and SEMANTIC_* lists (:29-32).
- dev-render-satellite: tokens-css.ts halts on missing surface_foreground (:81-87); templates/styles.ts:54 emits '.bg-surface-<surface>' utilities; site-dist.ts:31,707 stamps via stampTokensFile. OOS.
- test-audit-satellite-network/test/run-fixtures.ts and test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:66 — OOS, but they exercise the legacy vocabulary; they are why the website reader must not break the legacy shape or the shared exports.
- .claude/workspaces/seo/satellite-network/test/fixture-network/**/dist — built satellite HTML/CSS artifacts carrying bg-surface classes; OOS.

## 6. Collector + invocation surfaces for the Q1 function script

- _shared/libraries/page-measure.mjs:56-81 — CHANGE. EXPR_CONTRAST collector: drops elements with children (:67 e.childElementCount !== 0 — misses parent-carried text), caps at 60 (:72 .slice(0,60)), bgOf walks parents to first opaque backgroundColor defaulting to white (:62-64), no fontSize/fontWeight captured (d.mts:19 types contrast_pairs as unknown[]). Q1 1a needs: parent text covered, alpha compositing and root backgrounds, font size/weight recorded, no cap, per-viewport and per-scheme, full built inventory, unresolved (image/gradient/opacity/pseudo-element) never a pass.
- Wiring target: development-render-verify phase in website blueprints (website/blueprints/local-business-website.md:195,539; ecommerce-website.md:189,957; national-brand-website.md:189,521), implemented by test-verify verification-phase subroutines (render-coverage.md, image-coverage.md, nav-render-coverage.md, meta-content-coverage.md). Reads inputs.dist_root per dist-root-binding.
- design-create-mockup/kit/pattern-mockup-template.html:49-53,145 — template emits surface.base/card/elevated token references and body class bg-surface-base; upstream of the component library, flagged for the leaf to scope.

## 7. Parity encodings inventory (classified)

Instruction text to rewrite:
- design-create-compositions/kit/contracts.md:322 (rule 20)
- design-create-compositions/subroutines/finalize/composition-validator.md:147 (Gate 6 item 1), :339 (checklist)
- design-create-compositions/kit/quickref.md:36-42; SKILL.md:232,241,254
- design-create-compositions/subroutines/build/page-composition.md:100-106,207; template-composition.md:242
- design-create-components/subroutines/build/component-construction.md:187 ("Alternate backgrounds between adjacent sections")
- design-create-components/subroutines/phases/whole-skill-default.md:280,361; analysis/section-extraction.md:113; kit/contracts.md:466
- dev-build-astro/libraries/mockup-to-components-guide.md:195 ("alternate between page colors ... visual rhythm")
- dev-build-astro/subroutines/phases/whole-skill-default.md:885; libraries/content-separation-patterns.md:394-404 (transitional-background subsection rules — leaf decides)

Fixture to rewrite or delete:
- design-create-compositions/kit/fixtures/composition-rules/*.json — all 13 carry bg-surface-*; background-parity-negative becomes a pass case
- .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json (4 bg-surface values), stage-10/inputs/composition.json (4 values), stage-10/output/.../[...slug].astro (5 classes) — replayed by .claude/hooks/tests/composition-spine.test.ts (owns stages 2,3,10); recordings are regenerated via real runs, never hand-patched
- Transcripts embedding the validator text: composition-spine/recordings/stage-2/transcript-child.jsonl (Gate 6 text), apply-change-routes/recordings/compositions/child-transcript.jsonl — regenerate with re-recording
- context-acceptance/context-delivery recordings contain bg-surface — context fixtures, likely survive untouched

Test assertion to update:
- verify-composition-rules-fixtures.js:146-157,190-194 (validateBackgroundParity + loop), :228 (docs-code list), fixture list
- verify-canonical-section-coherence-fixtures.js:179 (BACKGROUND_PARITY docs assertion)
- .claude/hooks/tests/verification-gates.test.ts:60-90 — tokens.yaml fixture uses the legacy shape; keep as the legacy-acceptance case or update
