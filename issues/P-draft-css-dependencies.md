# Seeded Framework Issue

## User Intent Snapshot

The component build skill (`dev-build-astro`) should produce components that render correctly out of the box. When a component uses CSS utility classes that require a plugin, that plugin must be installed as part of the build phase. Verification phases should catch any dead or no-op CSS classes before the project advances to later phases.

## Observed Symptom

Legal/prose pages (privacy, terms, accessibility) rendered all text at uniform size and weight. Headings, lists, paragraphs, and links were visually indistinguishable. The content was present in the HTML but every element inherited the same base styles.

## Expected Behavior

The `ContentBody` component uses Tailwind's `prose` typography classes (`prose`, `prose-lg`, `prose-slate`, `prose-headings:font-syne`, `prose-headings:text-navy`, `prose-a:text-brand-700`). These classes should produce a styled typographic hierarchy: distinct heading sizes, paragraph spacing, list indentation, and link colors.

## Violated Framework Intent

The component build skill promises that assembled components render correctly when composed into pages. A component whose CSS classes silently do nothing violates this promise. The verification skills (`test-verify` at foundation-verify and render-verify scopes) are designed to catch exactly this category of defect — components that exist structurally but fail visually — and did not.

## Why This Is Framework-Owned

The framework's `dev-build-astro` skill authored the component. The framework's `test-verify` skill verified the build at two separate checkpoints (foundation-verify and render-verify). Neither the build skill nor the verification skill detected that the component's CSS classes were inert. The consumer project did not introduce this defect and had no mechanism to prevent it.

## Broken Systemic Contract

**Contract:** Components produced by the build skill must have all their CSS utility dependencies satisfied at build time.

**Breach:** The build skill generated a component that uses Tailwind's `prose` utility classes, which require the `@tailwindcss/typography` plugin. The plugin was never added to `package.json` or imported in the CSS configuration. Without the plugin, `prose` and all its modifier classes are dead — Tailwind ignores them entirely, producing no styles. The build completed with zero errors and zero warnings. Both verification phases passed.

## Scope Of The Framework Problem

This is a class of defect, not a one-off miss:

1. **Build skill gap:** The skill does not validate that CSS utility classes it generates have their required plugins installed. Any plugin-dependent utility class (`prose`, `@tailwindcss/forms` classes, `@tailwindcss/aspect-ratio` classes, etc.) could be generated without its plugin.

2. **Verification skill gap:** The foundation-verify scope checks that component files exist and map entries resolve. The render-verify scope checks that pages build without errors. Neither scope detects dead CSS classes — classes that are syntactically valid but produce no output because their plugin is missing.

3. **Silent failure mode:** Tailwind v4 does not warn when it encounters utility classes from uninstalled plugins. It silently ignores them. This means the defect is invisible to any verification that relies on build output (exit codes, warnings, error counts).

## Recommended Direction

1. **Build skill: dependency resolution.** When the build skill generates a component that uses plugin-dependent CSS classes, it should ensure the corresponding plugin is installed and imported. At minimum, `prose` → `@tailwindcss/typography`, `form-*` → `@tailwindcss/forms`.

2. **Verification skill: dead-class detection.** The render-verify scope should include a check that compares CSS classes used in component templates against the classes Tailwind actually generates. Classes present in templates but absent from Tailwind's output are dead and indicate a missing plugin or misconfiguration.

3. **Build skill: post-install validation.** After installing dependencies, the build skill should run a build and verify that all pages produce non-trivial CSS output for their declared classes.

## Acceptance Criteria

1. The build skill installs required CSS plugins when it generates components that depend on them
2. The verification skill detects and reports dead CSS utility classes (classes in templates that produce no output)
3. No component produced by the build skill silently renders without its intended styles
4. The silent-failure mode (Tailwind ignoring unknown classes without warning) is mitigated at the framework level

## Constraints And Exclusions

- Do not require the consumer project to manually audit CSS class dependencies after each build phase
- Do not change Tailwind's behavior — mitigate at the framework verification layer
- Do not expand scope to general CSS linting or style auditing — focus on the specific class of "plugin-dependent utility classes with missing plugins"
- The local fix (installing `@tailwindcss/typography` in the consumer project) is excluded from framework scope

## Sanitized Evidence Summary

During the page assembly and render verification phases of a consumer project, a prose-rendering component was built using Tailwind's `prose` typography classes. The `@tailwindcss/typography` plugin was never installed. All three legal pages rendered with flat, unstyled text. The build completed with zero errors. Both the foundation-verify and render-verify checkpoints passed without detecting the defect. The issue was discovered during manual review when the user noticed all text on legal pages looked identical regardless of HTML element type.
