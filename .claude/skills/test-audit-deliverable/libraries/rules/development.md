# Development Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## When `target_skill = dev-build-astro`

### Component-First Architecture
- **Rule:** Every mockup section must be an Astro component
- **Check:** Verify components exist in `src/components/` for each mockup section
- **Severity:** Critical if pages have inline HTML content

### Content Separation
- **Rule:** Content stored in JSON data files, not inline in components
- **Check:** Verify `src/data/*.json` files exist and components use props
- **Severity:** High if hardcoded content in components

### Pages Are Compositional
- **Rule:** Page files only import components and data, NO inline HTML content
- **Check:** Verify .astro page files only compose components
- **Severity:** High if inline HTML in pages

### TypeScript Props
- **Rule:** Components must have TypeScript Props interfaces
- **Check:** Search for `interface Props` in component files
- **Severity:** Medium if props untyped

### Svelte Islands Only
- **Rule:** Interactive components use Svelte exclusively (no React/Vue/Preact)
- **Check:** Verify no .jsx, .tsx (React), .vue files in islands
- **Severity:** High if non-Svelte islands

### Island Directive
- **Rule:** Islands use `client:visible` by default
- **Check:** Search for client:load and flag if overused
- **Severity:** Medium if client:load used unnecessarily

### ViewTransitions Enabled
- **Rule:** Layout includes ViewTransitions
- **Check:** Search for `<ViewTransitions />` in layout
- **Severity:** Medium if missing

### Build Completes
- **Rule:** `npm run build` must complete with 0 errors
- **Check:** Verify dist/ folder exists or build log shows success
- **Severity:** Critical if build fails

### Mockup Coverage
- **Rule:** >= 95% of mockup sections implemented
- **Check:** Compare mockup section count vs component count
- **Severity:** High if under 95%

### No Placeholder Text
- **Rule:** No placeholder text in built pages
- **Check:** Scan for Lorem ipsum, [TODO], "placeholder"
- **Severity:** Critical if found

---

## Universal Development Rules

### No Secrets in Code
- **Rule:** No hardcoded API keys, passwords, or tokens
- **Check:** Scan for patterns: API_KEY, SECRET, password=, token=
- **Severity:** Critical if found

### No TODO/FIXME Comments
- **Rule:** No TODO, FIXME, HACK, XXX in production code
- **Check:** Grep for TODO, FIXME, HACK, XXX patterns
- **Severity:** High if found

### Import Paths Valid
- **Rule:** All import statements must resolve
- **Check:** Build should catch broken imports
- **Severity:** Critical if broken imports

### Execution Log
- **Rule:** Execution log exists at expected path
- **Check:** Verify `/.spec/workspaces/[workspace]/logs/development/[skill]/` has log file
- **Severity:** High if log missing

### Handoff Notes
- **Rule:** Execution log includes Handoff Notes
- **Check:** Search for "Handoff Notes" in log
- **Severity:** Medium if missing

### Test Coverage (Advisory)
- **Rule:** Tests recommended if project has test config
- **Check:** If vitest.config or jest.config exists, check for test files
- **Severity:** Low (advisory only - not required by skill checklists)
