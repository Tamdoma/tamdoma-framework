# Seed decision #811

## Question

Tamdoma/tamdoma-framework#811: Section headings rendered small and dark because the typography plugin's .prose beat the carried mockup .prose and .h2, and the guide's @layer utilities role classes cannot take variants in Tailwind v4

Heading: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Charting proofs

- Pinned Tailwind compile, 2026-12-03, identity: operator shell, npm registry read (no credential). Command: in a scratch folder `bun add --exact tailwindcss@4.3.3 @tailwindcss/node@4.3.3 @tailwindcss/typography@0.5.20` (exit 0; versions match `dev-build-astro/kit/pattern-package.json` `tailwindcss` 4.3.3 and npm's current typography 0.5.20), then `@tailwindcss/node` `compile('@import "tailwindcss"; @plugin "@tailwindcss/typography"; <block>').build([...])`. Result: `@layer utilities { .text-role-heading {...} }` gives the plain class only (hover=false, prose-headings=false); `@utility text-role-heading {...}` gives plain, `hover:` and `prose-headings:` rules; the plugin's heading rules are `:where(h2):not(:where([class~="not-prose"], [class~="not-prose"] *))` inside `.prose`, so `not-prose` on a carried heading removes the plugin's rule. Cleanup: scratch folder removed. Limits: compile output, not computed style in a browser; the framework repo has no tailwind packages installed today, so the leaf adds them as devDependencies.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This client-review walk (2026-11-21) fixed it on the Buffalo Exterminators site. That fix becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#811, taken at import on 2026-11-22, not asked, decided by ivanjuras

Carried 2026-12-03 into parked-needs from its first chart; the decision section on the seed is byte-equal to this copy (checked at open, pull 2026-12-03T19:01:37Z). Taken stays taken.
