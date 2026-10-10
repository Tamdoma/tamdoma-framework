# Survey: declared-surfaces-contrast (build surfaces)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast
Scope: .claude/skills/dev-build-astro + .claude/skills/test-verify + wiring hooks. Quotes verbatim; line numbers are current HEAD of the worktree.

## Must-change files

### 1. dev-build-astro/libraries/tailwind-integration.md:50-128 — semantic contrast contract (MUST CHANGE)

The closed vocabulary the leaf re-maps. Key text:

- L54: "`tokens.yaml` must provide the complete closed `semantic.colors.<scheme>.surface_foreground` map for every scheme declared by `meta.theme_mode`."
- L58-68 closed vocabularies: `bg-surface-base|card|elevated` and `text-role-body|heading|muted|link|inverse`.
- L70: "Every text-bearing wrapper carries exactly one surface class. Text descendants use only roles permitted by that surface's map. Image or gradient decoration beneath text requires the design-system's deterministic scrim and worst-case composite proof; decoration never replaces the semantic surface carrier."
- L74-93 Runtime Binding: generated utilities are the carrier mechanism — `.bg-surface-base { background-color: var(--surface-base); --role-body: var(--surface-base-body); ... }` with each surface binding all five role vars, `.text-role-* { color: var(--role-*) }` reading "the nearest surface's variable".
- L100-108 theme_mode: `both` requires `@media (prefers-color-scheme: dark)` that "replaces every surface and role variable with the complete dark set"; `dark:bg-*` independent pairing paths are forbidden.
- L45 body carrier: `<body class="bg-surface-base text-role-body">`.

Change: the "closed surface vocabulary" widens to named declared-background classes + component-owned {component, variant}; the closed `bg-surface-*` list becomes legacy mapped values. Utility-generation text must emit declared-background classes, not only the three surface names.

### 2. dev-build-astro/libraries/tailwind-integration-reference.md:41-95 — token/utility reference (MUST CHANGE)

- L41: "Do not add a class-based dark-mode pairing path; `meta.theme_mode` still owns complete semantic variable-set selection."
- L49-66 `:root` defines `--surface-{base,card,elevated}` plus the 15 `--surface-<role>-<role>` foreground vars.
- L69-89 dark media block: "Emit only for meta.theme_mode: both" then the full dark variable set.
- L91-116 same utility pattern as tailwind-integration.md (explicit .bg-surface-* + .text-role-* CSS block).
- L121+: cascade-layer warning — unlayered author styles outrank utilities (`a { color: inherit; }` example).

Change: same vocabulary widening; add declared-background class emission and per-scheme variable pattern.

### 3. dev-build-astro/subroutines/phases/page-assembly.md:184-196, 240, 340 — section background application (MUST CHANGE)

- L194-195 (CUSTOM step 4): "- Apply `background` classes from composition / - Apply `decorations` from composition". This is the entire emission rule — no re-alternation in the build phase doc.
- L218 example: `<ContentBlock {...data.sections.story} className="bg-surface-card text-role-body" />`
- L240 atom mode: wrapper "owns spacing, background, decorations, and insertion point".
- L340 example: `<SectionSpecialtyBody background="bg-surface-base" foregroundRole="text-role-body">`

Change: three-state resolution (inherit / declared / component-owned) plus legacy bg-surface-* → declared class mapping goes here; no current branching logic exists to edit — the rule is one line.

### 4. dev-build-astro/subroutines/phases/whole-skill-default.md:293-297 — Phase 3C contract (MUST CHANGE)

- L296: "Each section entry specifies: `component` (the `comp-*` ID to render), `background` (exactly one semantic `bg-surface-base|card|elevated` contrast carrier, or inherited from the body), `decorations` (adjacent elements), and `wrapper` (layout pattern). Text descendants consume only the paired `text-role-*` values from `tokens.yaml`."
- L297: "use the single semantic `bodyBackground` surface for the page wrapper ... Decorations never replace the semantic contrast carrier; image/gradient text surfaces require the design-system scrim."
- L909-1013: template example emits per-section `bg-surface-base|card` classes that alternate by hand.

Change: "exactly one ... or inherited" already anticipates the inherit state; needs the declared/component-owned states and the legacy mapping.

### 5. dev-build-astro/kit/* — bg-surface carriers baked into templates (MUST CHANGE, mechanical)

Hits (file:line — usage):
- kit/pattern-layout-template.astro:146 `<body class="min-h-screen flex flex-col bg-surface-base text-role-body">`; :150 skip-link `focus:bg-surface-elevated focus:text-role-inverse`; :178 footer `bg-surface-card`.
- kit/emdash/pattern-emdash-layout.astro:99,105,122 — same body/skip-link/footer pattern.
- kit/pattern-page-template.astro:94 section `bg-surface-card text-role-body`; :97 CTA `bg-surface-elevated text-role-inverse`.
- kit/pattern-button-template.astro:54-70 — elevated/card surfaces on button states.
- kit/form-error.astro:9,13; kit/thank-you.astro:39,43 — `bg-surface-base` section + `bg-surface-elevated` link.
- kit/pattern-page-data.template.json:13 `"backgroundImage": "/images/[hero-bg.jpg]"` (data field, unrelated to classes).
- kit/contracts.md:132,138 — composition-v1 example carries `"background": "bg-surface-base|card"`; L195-196 page example passes `className="bg-surface-* text-role-body"`. No parity rule in this file; it is a data-shapes contract (sections A-G).
- kit/typed-header-template.astro:228,237,254 and kit/typed-mobile-nav-template.astro:176 use raw `background:` CSS vars, not surface classes — likely out of the leaf's remit.

### 6. dev-build-astro/scripts/lib/architecture/composition-checks.js:221-233 — Check 16 template-branch "Check 3" (MUST CHANGE or REMOVE)

L221-233, inside the template-page branch of `checkCompositionParity`:

```js
// Check 3: Background-class parity for sections with specified backgrounds
for (const section of sortedSections) {
  if (!section.component || !section.background) continue;
  const variants = compIdToPascalVariants(section.component);
  // Check if the route file contains the expected background class near the component
  if (!routeContent.includes(section.background)) {
    if (strict) {
      violations.push(`Template ${templateType}: Background "${section.background}" for ${section.component} not found in route file`);
    } else {
      console.log(`  [WARN] Template ${templateType}: Background ...`);
    }
  }
}
```

Notes: literal-substring check on `section.background` in the route file. Under three-state backgrounds a route may legitimately contain no surface class (inherit) or a component-owned variant — the check as written forces the composition value verbatim. Renumbering: none. The "Check N" labels are comments local to each branch (CUSTOM branch has its own Check 1/2/3 at L104/113/132; outer functions are Check 16/17/18 = `checkCompositionParity`/`checkOverflowCompliance`/`checkCustomPageFileStrategy`, L8/255/488). Removing this block renumbers nothing programmatic; optionally re-comment. Exported API (L558) is unchanged.

### 7. dev-build-astro/verification-gates.json — gate wiring (MUST CHANGE only if contrast script is a skill-gate)

Gates are invoked by `hooks/posttool/skill-completion.ts` (runVerificationGates, ~L520-755): per gate entry `{id, phases:[...], blocking:true, script, args, timeout_ms}`; args interpolate `${<handoff.inputs.*>}` (resolveTemplateValue, L493-505 — falls back to `${log_path}`/`${deliverable_dir}`, else empty string filtered out at L719); spawned as `spawnSync(process.execPath, [scriptPath, ...resolvedArgs], {cwd: repo root})`. All existing gates are `"phases": ["development"]` — post-build-gate phase, not test-verify. Example row:

```json
{ "id": "markdown-leak-dist", "phases": ["development"], "blocking": true,
  "script": "scripts/verify-markdown-leak.js",
  "args": ["${project_path}", "--dist-root", "${dist_root}"], "timeout_ms": 30000 }
```

`verify-script-execution.js` gate (id "script-execution") already runs a browser path: "serves dist/ on an ephemeral localhost port and drives it through the blepsis CLI", timeout 60000 — the closest existing wiring for a measured-contrast gate.

## Read-only references (pattern sources)

### 8. --dist-root consumers (dist-dir pattern)

scripts/lib/dist-dir.js exports `parseDistRoot, assertDistRoot`. Consumers: verify-404.js, verify-analytics-id.js, verify-archetype-intent.js, verify-astro-architecture.js, verify-astro-data-granularity.js, verify-consent-lifecycle.js, verify-h1-meta-content.js, verify-markdown-leak.js, verify-nav-closure.js, verify-page-map.js, verify-schema-conformance.js, verify-script-execution.js, verify-sitemap.js, prune-sitemap-noindex.js. Canonical CLI shape (verify-markdown-leak.js:52-71):

```js
const args = process.argv.slice(2);
const projectPath = path.resolve(args[0] || '.');
const parsed = parseDistRoot(args);
if (parsed.error) { console.error(...); process.exit(1); }
const dist = assertDistRoot(projectPath, parsed.distRoot);
if (dist.error) { ...; process.exit(1); }
process.exit(verifyDist(dist.distRoot));
```

`verify-variant-parity.ts` is the odd one out: takes `--dist <dir>` raw (no dist-dir binding).

### 9. development-render-verify wiring (test-verify path)

- Blueprint phase (workspaces/website/blueprints/local-business-website.md:195-198): `name: development-render-verify / skill: test-verify / scope: render / route: render / repairs_with: dev-assemble-batch`. Route "render" (test-verify SKILL.md:106-110) = render-coverage + image-coverage + meta-content-coverage + nav-render-coverage.
- Contract rows (line 1482 header: `id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence`). A coverage row: `local-business-rendered-output-omission-example | development-page-assembly-finalize | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-LBW-904 | .claude/skills/test-verify/subroutines/verify/render-coverage.md`. A test-verify row may use logical artifacts `handoff:<snake_case>` / `runtime:<kebab-name>` (e.g. image-slot-coverage row, L1535).
- contracts-verify.ts:117-119 enforces: test-verify rows have blocksAtKinds `['verification-phase']` and evidence must start `.claude/skills/test-verify/subroutines/verify/`.
- To add a contrast check under development-render-verify: new `test-verify/subroutines/verify/<name>.md`, entry in SKILL.md `context_loading.targets.subroutines` + routes entry (new route or appended to render route) + subroutine table row, plus a blueprint row per blueprint.
- Subroutine contract shape (subroutines/verify/meta-content-coverage.md): frontmatter `inputs.required: phase_handoff_path (+ previous_phase_handoff_path)`, `inputs.optional: dist_root` ("Freshly rebuilt Astro dist directory"), `outputs.repairs` = findings.json + repairs.json via gate-repairs.ts emit. Body: Read list, Cross-reference steps ("1. Resolve `dist_root` from `inputs.dist_root`."), PASS/FAIL thresholds with finding codes, `coverage_basis: scope=...; surface=...; renditions=...` line (mandatory, SKILL.md Step 4), and a Repairs mapping table whose `kind` must be in ROUTE_KINDS — `development-render-verify: ['failing_checks']` (skills/_shared/scripts/gate-repairs.ts:22).
- Helper-script pattern: subroutine invokes a script as an implementation detail, e.g. meta-content-coverage runs `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <p> --dist <dist_root>` and `extract-meta-slice.js <dist_root>`; css-output-coverage runs `.claude/skills/test-verify/scripts/extract-css-classes.js` (positional CSS paths/globs, class names on stdout — not a blueprint-wired gate at all; the subroutine doc is the contract).

### 10. Browser/measurement harness for the contrast script

Playwright is NOT the repo's measurement runtime. Existing harnesses:

- .claude/skills/_shared/libraries/page-measure.mjs — blepsis-backed CDP page ops. Exports: `VIEWPORTS=[360,1440]` (mobile/desktop widths), `launchIsolatedBrowser/closeBrowser/openPage/setViewport/evalOnPage/measurePage/capturePage`, static serving via `serveStatic` (_shared/libraries/static-http.mjs). Emulation: `bcOk(... 'emulate_media', target, 'reduced-motion'|'none')` exists; no color-scheme op wrapped here (blepsis CLI carries it, below). Ships `EXPR_CONTRAST` — an in-page evaluator already computing fg/bg luminance ratios per visible text element (L56-80). Failure mode: no browser → "BROWSER_UNAVAILABLE" stderr, exit 3.
- test-audit-satellite-network/scripts/audit-core.ts:1083-1107 `liveContrastEvidence` — measured contrast pattern: serve dist via `withDistHttp` (serveStatic), then `blepsis extract_text_style_evidence <url> --color-scheme <light|dark>` per scheme; evidence shape `{records: TextStyleEvidence[]}` with selector/excerpt/foreground/fontSizePx/backgrounds[]/unresolvedReason.
- test-audit-satellite-network/scripts/contrast-core.ts — reusable evaluator: `parseContrastTokens` (tokens.yaml → per-scheme surfaces + surface_foreground maps, strict key assertions), `validateStaticSemanticCarrier(html)` (static carrier rule: exactly one surface class + one role class on text ancestry, flags non-semantic text-* color utilities), `evaluateTextStyleEvidence` (records → findings), `schemePasses` (themeMode → scheme list), `SATELLITE_COLOUR_PAIRS` (rest/hover/focus min ratios 4.5/3), `SATELLITE_CONTRAST_MARGIN=0.5`. Types import from _shared/schemas/semantic-carrier-contract.ts which hardcodes `SEMANTIC_SURFACE_ROLES=['base','card','elevated']` and the `^bg-surface-(base|card|elevated)$` / `^text-role-(...)$` patterns — under the leaf this contract widens.
- test-audit-satellite-network/subroutines/validation/check-rendered-contrast.md — the existing measured-contrast subroutine contract (halt codes CONTRAST_BELOW_AA / _BACKGROUND_UNRESOLVED / _DARK_SCHEME_INVALID / _SAMPLE_DRIFT).
- Playwright proper: dev-build-astro/scripts/verify-variant-parity.ts:195-258 — `chromium.launch({channel:'chromium',headless:true})`, `browser.newContext({viewport:{1440,900}, hasTouch:true})`, extra contexts for `reducedMotion:'reduce'` and `javaScriptEnabled:false`, tracing on, serves two roots via local http servers. No colorScheme emulation anywhere. kit/pattern-playwright.config.template.ts is a project-scaffold template (devices Desktop/Mobile), not a harness.

## Alternation / re-alternation audit

- No code in dev-build-astro re-assigns or re-alternates section backgrounds at build time. The only emission rule is page-assembly.md:194 ("Apply `background` classes from composition"). "Check 3" in composition-checks.js (above) is the only build-side enforcement of the emitted class.
- The alternation rule lives upstream in design-create-compositions: kit/contracts.md:322 "Adjacent sections sharing the same `background` class are a validation error, not a warning"; subroutines/finalize/composition-validator.md:147 `HALT: BACKGROUND_PARITY`; subroutines/build/page-composition.md:102 "Apply alternating background rhythm ... Primary: bg-surface-base / Alternating: bg-surface-card / CTA: bg-surface-elevated"; template-composition.md:119 same assignment. design-create-components/subroutines/build/component-construction.md:187 "Alternate backgrounds between adjacent sections" (layout-variety checklist).
- Advisory doc text: dev-build-astro/libraries/mockup-to-components-guide.md:195 "Background — alternate between page colors (e.g., offwhite → beige → offwhite) to create visual rhythm" (legacy mockup-path guidance).
- composition-v1 background field is owned by design-create-compositions/kit/contracts.md:45 (`"background": "bg-surface-base | bg-surface-card | bg-surface-elevated"`) and :80 ("Exactly one closed semantic surface class ... an image/gradient decoration needs a deterministic scrim beneath text"). dev-build-astro only consumes it.

## Gap notes

- No existing file mentions a named/declared background vocabulary or {component, variant} ownership — all new.
- css-output-coverage has no blueprint row; contrast script following its pattern = subroutine doc + helper script under test-verify/scripts/, not a verification-gates.json row.
- dist_root reaches test-verify gates via handoff inputs (dist-root-binding leaf); it reaches dev-build-astro verification-gates.json via `${dist_root}` arg interpolation — both already work.
