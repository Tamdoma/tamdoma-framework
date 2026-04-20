# Subroutine: phases/verification-gates

## Purpose

Enforce architecture compliance through mandatory checkpoint gates. Includes mockup fidelity checks, pre-page assembly verification, and post-execution validation.

## When to Use

Invoke at three critical points:
1. After Phase 7 (components) - Mockup fidelity check
2. Before Phase 10 (pages) - Pre-page assembly gate (BLOCKING)
3. After Phase 15 (build) - Post-execution verification (BLOCKING)

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `project_path` | string | Yes | Path to Astro project |
| `mockup_path` | string | No | Path to original mockup for fidelity comparison |
| `gate_type` | string | Yes | One of: `fidelity`, `pre-page`, `post-build` |

## Process

### Gate 1: Mockup Fidelity Check (Phase 7B)

For each component derived from mockup:

**Verification checklist:**
- [ ] Same outer tag/`id`/exact `class` string as mockup
- [ ] Same `data-section` value as mockup
- [ ] No added/removed/reordered elements/attributes
- [ ] JSON/content strings are verbatim (no paraphrase)

**If mismatch:** Fix or HALT (do not rationalize)

**Automated check** (when `mockup_path` provided):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <mockup-path> --strict
```

**Component library parity** (when `component_library_path` provided):
- [ ] Each `.astro` component mapped to a `comp-*` ID matches the library's canonical markup
- [ ] Authority: library definition takes precedence over `mockup_path` when they disagree
- [ ] `_component-map.json` status values are accurate (no `needs-creation` items remaining)
- [ ] `_component-map.json` source values are valid (`variant`, `content`, or `ia`) for all entries
- [ ] No styling-mechanism drift: Tailwind-expressible properties (spacing, typography, colors, layout, sizing, borders, transitions) are in HTML `class` attributes, not moved to scoped `<style>` blocks. When the component library defines styling via Tailwind utility classes, Astro components must preserve that approach.

**Composition map parity** (when `composition_maps_path` provided — automated Check 16):
- [ ] All CUSTOM pages have corresponding composition files in `custom/`
- [ ] All named template types have corresponding composition files in `templates/`
- [ ] All `comp-*` references in composition sections exist in the component library
- [ ] Section render order matches composition JSON order (Check 16 — automated, FAIL on mismatch)
- [ ] Every composition section has corresponding component import (Check 16 — automated, FAIL on missing)
- [ ] Render count matches composition section count for both CUSTOM and template pages (Check 16 — automated)
- [ ] No extra section-level components appear that aren't in the composition
- [ ] Template dynamic routes render contentArea.sections in order (Check 16 — automated, FAIL in strict mode when route missing)

**CUSTOM page file strategy** (when `composition_maps_path` provided — automated Check 18):
- [ ] Every CUSTOM composition in `custom/` has a dedicated `.astro` page file (Check 18 — automated, BLOCKING)
- [ ] No CUSTOM page is served by a dynamic route (`[slug].astro` or `[...slug].astro`) (Check 18 — automated, BLOCKING)

**Overflow strategy alignment** (all pages):
- [ ] Components with `contentArea.overflow` have corresponding overflow rendering in page assembly
- [ ] Overflow content renders in the correct position relative to the parent section
- [ ] When `contentArea.maxParagraphs` is set, page assembly applies overflow when content exceeds threshold
- [ ] Overflow strategy matches resolution order: composition `overflowStrategy` > component `overflowStrategies[0]` > `"subsection"` default
- [ ] `"accordion"` overflow uses `<details>`/`<summary>` elements with proper open/close behavior
- [ ] `"readmore"` overflow has JS toggle and accessible show/hide state

**Automated check** (when `component_library_path` provided and `mockup_path` available):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <mockup-path> --component-library-path <library-path> --strict
```

**When `mockup_path` is not available** (composition_maps_path-primary flow): skip mockup fidelity script; rely on component library parity and page composition parity checks above. The `composition_maps_path` checklist items are manually verified during Gate 1.

**Content Specimen structural check** (when `component_library_path` provided):
- [ ] Content Specimen present with two-tier `<details>/<summary>` structure
- [ ] All 10 required element types present (h3, h4, p, ul>li, ol>li, blockquote, table, hr, a, strong)

```bash
bun .claude/skills/dev-build-astro/scripts/verify-content-specimen.js <_component-library.html>
```

### Gate 2: Pre-Page Assembly (CHECKPOINT - BLOCKING)

**MANDATORY before building ANY pages.**

**Manual verification checklist:**

| # | Check | Command | Expected |
|---|-------|---------|----------|
| 1 | No `pages.json` exists | `ls src/data/pages.json 2>/dev/null` | File not found |
| 2 | No centralized bundles | `ls src/data/services.{ts,json} 2>/dev/null` | File not found |
| 3 | Per-page data files exist | `ls src/data/pages/*.json \| wc -l` | >= page count |
| 4 | Section components created | `find src/components -name "*.astro" \| wc -l` | >= mockup sections * 0.8 |
| 5 | No inline HTML planned | Review Phase 7 output | All sections are components |
| 6 | Page composition alignment (when `composition_maps_path` present) | Compare data files against composition spec | Section order matches template composition |
| 7 | Astro scripts in package.json | Check package.json scripts block | dev, build, preview all present |
| 8 | Composition consumption proof (when `composition_maps_path` provided) | For each page with a composition JSON: inspect data file for structured entries with `sectionId` + `parseStatus: "structured"` + `component` + `blocks[]`. CUSTOM pages must have a `sections` wrapper object. | **HALT** if any composition-driven page has zero structured sections. Report: "N structured per page." |

**If ANY check fails:**
1. STOP - Do not proceed to Phase 10
2. IDENTIFY which phase was incomplete
3. RETURN to incomplete phase
4. RE-RUN this checkpoint

**Automated check** (include `--mockup-path` only when `mockup_path` is available):
```bash
# With mockup path:
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path>

# Without mockup path (composition_maps_path-primary flow):
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --component-library-path <library-path> --composition-maps-path <composition-path>
```

### Gate 3: Post-Execution Verification (BLOCKING)

**MANDATORY before marking skill complete.**

**Checks:**

1. **Architecture Compliance:**
   - No pages.json exists
   - No centralized bundles
   - Per-page data files: [count]/[expected]
   - Section components: [count]/[expected-sections] (from composition_maps_path or mockup)
   - No inline HTML in pages
   - No bulk re-export index files
   - `BaseLayout.astro` imports `../styles/app.css` in frontmatter and does not load `../styles/` from a `<style>` tag

2. **Data Granularity:**
   - No dist JSON > 200KB
   - Largest JSON within budget

3. **Content Safety:**
   - No raw markdown syntax in built HTML output
   - No writer metadata in data files (SEO Principles, Handoff Notes)
   - All `set:html` sinks use `md()` or explicit sanitization

4. **Page Composition Compliance** (when component map has `composition_maps_path`):
   - Built pages' section order matches `composition_maps_path` spec for each template type
   - Background classes applied per composition spec
   - SVG symbols and global decorations rendered when specified

5. **Content Completeness (Prohibition 6):**
   - No `substring(0,` in any `.astro` render file
   - No `blocks[0]` cherry-picking in any `.astro` render file
   - No `<p set:html={md(` nesting in any component
   - No `RichBlocks` imports remaining
   - All sections props consumed (not just destructured)
   - All `<div set:html={md(` include map-specified `contentArea.proseClasses` or fallback `contentAreaClasses`
   - Content Specimen present in component library (when applicable)

**Commands** (include `--mockup-path` only when `mockup_path` is available):
```bash
# With mockup path:
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path> --strict
# Without mockup path (composition_maps_path-primary flow):
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --component-library-path <library-path> --composition-maps-path <composition-path> --strict

bun .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js <project-path> --max-json-kb 200

bun .claude/skills/dev-build-astro/scripts/verify-metadata-boundary.js <project-path>

bun .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js --project-path <project-path> --composition-maps-path <composition-path>

# Content safety checks
# Raw markdown in built HTML (expanded: links, bold, italic, headings, code)
grep -rPl '\[.+?\]\(/.+?\)|\*\*.+?\*\*|^\#{1,4}\s|`[^`]+`' dist/ --include='*.html' | head -10
# Expect: empty — no raw markdown syntax in built HTML

grep -rl 'SEO Principles\|Handoff Notes' src/data/ | head -5
# Expect: empty — writer metadata must not enter data files

grep -rn 'set:html=' src/components/ src/pages/ | grep -v 'md(' | grep -v 'sanitize'
# Expect: only non-markdown values

# All text-rendering components use set:html for prose props (not bare {prop})
# Bare prose interpolation check (catches {body}, {text}, {description}, etc.)
grep -rPn '\{(body|text|description|answer|content)\}' src/components/ --include='*.astro' | grep -v '// plain-text' | head -10
# Expect: empty — all prose props must use set:html

# Content completeness checks (Prohibition 6 — expanded to all .astro render files)
grep -rn "substring\|\.slice\|\.split.*\[0\]" src/components/ src/pages/ --include='*.astro' | grep -v "allLocations"
grep -rn "blocks\[0\]" src/components/ src/pages/ --include='*.astro'
grep -rn "<p.*set:html={md" src/components/
grep -rn "RichBlocks" src/components/
# All MUST return empty

# Content Specimen structural validation (when component_library_path provided)
bun .claude/skills/dev-build-astro/scripts/verify-content-specimen.js <_component-library.html>
```

## Output

**Verification Report (include in execution log):**

```
POST-EXECUTION VERIFICATION REPORT
==================================
Date: [YYYY-MM-DD]
Project: [project-name]

Architecture Checks:
- [ ] No pages.json exists
- [ ] No centralized bundles (services.ts, etc.)
- [ ] Per-page data files: [count]/[expected]
- [ ] Section components: [count]/[mockup-sections] ([%])
- [ ] No inline HTML in pages: [PASS/FAIL]
- [ ] No bulk re-export index files: [PASS/FAIL]

Data Granularity Checks:
- [ ] No dist JSON > 200KB: [PASS/FAIL]
- [ ] Largest JSON: [filename] ([size])

Content Safety Checks:
- [ ] No raw markdown in HTML output: [PASS/FAIL]
- [ ] No writer metadata in data files: [PASS/FAIL]
- [ ] All set:html sinks use md() or sanitize: [PASS/FAIL]

Content Completeness Checks:
- [ ] No substring(0, in any .astro render file: [PASS/FAIL]
- [ ] No blocks[0] cherry-picking in any .astro render file: [PASS/FAIL]
- [ ] 0 unaccounted render-eligible keys per page (strict mode): [PASS/FAIL]
- [ ] No <p set:html={md( nesting in any component: [PASS/FAIL]
- [ ] No RichBlocks imports remaining: [PASS/FAIL]
- [ ] All sections props consumed (not just destructured): [PASS/FAIL]
- [ ] All <div set:html={md( include map-specified proseClasses or fallback contentAreaClasses: [PASS/FAIL]
- [ ] Content Specimen present in component library: [PASS/FAIL]

Font Loading Checks:
- [ ] No @import url() external font stylesheet in source CSS: [PASS/FAIL] (automated: check 20)
- [ ] Font delivery evidence in built output (@font-face or <link> stylesheet): [PASS/FAIL] (automated: check 21)
- [ ] BaseLayout frontmatter imports ../styles/app.css and no <style>@import loads ../styles/: [PASS/FAIL] (automated: check 22)
- [ ] Font preload <link> tags present in built HTML <head> for 1-2 critical weights: [PASS/FAIL]
- [ ] font-display: swap present in @font-face declarations (if Fontsource path): [PASS/FAIL]
- [ ] If <link> fallback path: external origin documented, CSP relaxation noted: [PASS/FAIL]
- [ ] Visual spot-check: heading and body fonts render as specified, not as fallback: [PASS/FAIL]

Composition Fidelity Checks (when composition_maps_path provided):
- [ ] Composition consumption proof: [N] structured per page: [PASS/FAIL]
- [ ] CUSTOM pages have sections wrapper: [PASS/FAIL]
- [ ] Zero composition-driven pages with 0 structured entries: [PASS/FAIL]

Final Status: [PASS/FAIL]
```

## Hook-Enforced Gates

As of v1.1.0, verification gates are enforced by the posttool-skill hook via `verification-gates.json` in the skill directory. Key behaviors:

- **Execution before phase advance**: Gate scripts run _before_ the auto-advance logic, so a failing gate blocks progression to the next phase.
- **No bypass**: The `skipVerificationGates` flag has been removed. Gates always run when a `verification-gates.json` exists.
- **Same-skill retry recovery**: When a gate fails, the enforcement rule blocks all Task/Skill spawns _except_ re-running the same skill. This allows the agent to fix issues and re-run without deadlocking.
- **Shell-safe execution**: Gate scripts are executed via `spawnSync(process.execPath, [script, ...args])` with `shell: false` — no shell interpolation of arguments.
- **`phases` array matching**: Gates use `"phases": ["development"]` (array) instead of the legacy `"phase"` string. The hook supports both formats for backward compatibility.
- **Fail-closed**: Missing scripts and malformed JSON set a pending gate (block), rather than silently skipping.
- **Evidence gates**: In addition to `type: "script"` (default), the hook supports `type: "evidence"` for non-script BLOCKING checks using required evidence assertions from files/logs.
- **Architecture font and layout CSS checks**: `verify-astro-architecture.js` checks 20-22 are part of the architecture-compliance gate.

**TypeScript composition binding (composition-coverage gate):**

The `composition-coverage` gate now covers both JSON and TypeScript composition paths. When `_compositions.ts` files exist in `src/data/` subdirectories, the gate:

- Discovers TS composition declarations and extracts expected section types
- If `_vocabulary-manifest.json` exists in `composition_maps_path`: uses canonical keys from the manifest (deterministic validation)
- If no manifest: uses heuristic extraction from `_compositions.ts` (regex-based pattern matching)
- **Strict mode:** If heuristic extraction cannot deterministically resolve bindings, fails with `UNVERIFIABLE_TS_BINDING`. All section keys must match exactly (no substring matching).
- **Non-strict mode:** Ambiguous heuristic extraction emits WARN only. Unresolved sections are warnings, not violations.
- Validates that each expected section key exists in the corresponding TS data file

**Gate registry:** `.claude/skills/dev-build-astro/verification-gates.json`
**Enforcement rule:** `verification-gate-failure` (priority 16)

## Validation

- [ ] All three gates defined and enforced
- [ ] Blocking behavior implemented (both manual checklist AND hook-enforced)
- [ ] Verification scripts exist and are executable
- [ ] Report template followed
- [ ] `verification-gates.json` lists all blocking gates with correct script paths

## Failure Recovery

| Gate | Failure | Action |
|------|---------|--------|
| Fidelity | Markup drift | Return to Phase 7, fix components |
| Fidelity | Styling-mechanism drift | Return to Phase 7, move scoped CSS properties to Tailwind utility classes |
| Pre-page | Missing data files | Return to Phase 4, extract content |
| Pre-page | Few components | Return to Phase 7, create components |
| Post-build | Centralized bundles | Split into per-page modules |
| Post-build | Large JSON | Split by route, use import.meta.glob |
| Post-build | External font @import | Return to Phase 5, run font-setup subroutine |
| Post-build | No font delivery evidence | Return to Phase 5, verify Fontsource install succeeded |
| Post-build | Root-layout CSS import violation | Return to Phase 8, move the stylesheet import to BaseLayout frontmatter per `tailwind-integration.md` |
