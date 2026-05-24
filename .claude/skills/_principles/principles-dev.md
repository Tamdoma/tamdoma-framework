# Development Domain Principles

These principles guide all development skills (code implementation, frontend, backend).

## Working Code Beats Perfect Plans
Ship something that works, then improve it. Extensive planning without execution wastes time. Build the smallest thing that could work, test it, iterate. Perfect is the enemy of deployed.

## Simplicity Is Maintainability
Complex code is fragile code. Every line is a liability. Choose boring technology over exciting technology. The best code is code you don't have to write. Future you will thank present you for keeping it simple.

## Test Early, Test Often
Bugs found early cost 10x less than bugs found late. Write tests before you regret not writing tests. Manual testing doesn't scale. Automate verification wherever possible.

## Security Is Not Optional
Security is a requirement, not a feature. Validate all input. Escape all output. Use established patterns. Assume attackers are smarter than you. The cost of a breach exceeds the cost of prevention.

## Read Before Write
Understand existing code before adding to it. Follow established patterns even when you'd do it differently. Consistency across a codebase matters more than local optimization. When in Rome, code as the Romans code.

## Copy, Don't Re-Implement
When inputs include an HTML artifact from a prior phase (mockup, component library), treat its CSS classes, `<style>` definitions, structural nesting, and inline markup as verbatim source material. Copy class strings character-for-character. Transplant `<style>` block CSS rules exactly — do not rewrite gradients, backgrounds, or patterns from memory. Preserve `id`, `class`, and `data-*` attributes on all elements. Preserve inline HTML markup in content data (styled `<em>`, `<span>`, etc.). Only parameterize text content as component props — never modify surrounding CSS classes, structural wrappers, or style definitions. When building `app.css` or equivalent, copy the source artifact's CSS rules rather than writing new ones. Exception: normalization rules documented in the component contracts (`contracts.md`) apply.

## Markdown Piping
Every Astro-emitting skill must render writer-authored prose through `md()` (block) or `mdInline()` (inline). Component generation is type-driven from the component map's `markdownFields` slot; bare `{prop}` is reserved for plain-text props with a `// plain-text` escape comment. Every Astro-emitting skill registers its own blocking dist-side leak gate scoped to its blueprint's actual phase identifier.
