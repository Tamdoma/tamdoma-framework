# Brief: declared-surfaces-contrast

## What
Section backgrounds follow what the design declares, and readability is measured on the real built site:
- The design system declares any number of named backgrounds as CSS variables, each with its own text colors. Each emits working CSS.
- A section background is one of three states: inherit, a named declared background, or component-owned.
- The parity rule, Gate 6 BACKGROUND_PARITY, Check 16 Check 3, the closed-class rules and build re-alternation are removed.
- One function script in development-render-verify measures text contrast on every built page.

It consumes from dist-root-binding the completed-build identity and route inventory through `inputs.dist_root`. The script measures exactly the published build's pages.

## Why
#141, #171: a fixed three-color surface vocabulary and a parity HALT reject approved designs. A route-string test passes pages it never renders. Unreadable text on a real page is never measured.

## Done-criteria
1. A design system with four named backgrounds emits working CSS for each, with its own text colors. Only pairs the design uses are checked, and no accent-on-every-surface or accent/white rule applies.
2. A section with no background inherits. A section naming a declared background gets its class. A component-owned section records component and variant, and the build adds no background to it. Existing `bg-surface-*` values build as the class of the matching declared background.
3. A composition that the old parity rule rejected now passes composition validation and build.
4. development-render-verify measures text contrast on every page in the built inventory (custom, template, secondary, 404, thank-you, form-error), at mobile and desktop, in each declared scheme. Text needs 4.5:1, 3:1 is allowed only at 18pt or 14pt bold, and link and button text use the text threshold.
5. On a built fixture site, a low-contrast pair on one template page fails, naming that page and its producer. After the fix it passes. A section over an image or gradient is reported unresolved, never passed.
6. A missing, empty or wrong `dist_root` stops the check with a named error, with no fallback and no rebuild.
7. The satellite network palette, contrast-core carrier rule, generator and renderers give the same results as before.
8. Each changed model instruction runs once for real and is replayed in `bun run hooks:selftest`. The runs go through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5), and each recording carries source, revision, date and capture command: (B)
   - design-create-design-system on a fixture brief that needs four backgrounds. Its output declares each named background with its own text colors, and the token emitter and verify-token-contrast accept it. (B)
   - One composer run on a fixture page. Its sections use inherit, a declared name and component-owned, and composition validation accepts them. This may be the composition spine's stage 2 recording when its fixture covers all three states. (B)
   - One design-create-components run that writes a component-owned background. It records component and variant, and the build adds no background to that section. (B)
9. The built fixture site in criterion 5 is built from the replayed outputs of criterion 8, not from hand-written design or composition files. (B)
