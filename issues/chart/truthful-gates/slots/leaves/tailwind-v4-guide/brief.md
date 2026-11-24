# Brief: tailwind-v4-guide

## What

`dev-build-astro/libraries/tailwind-integration.md` defines each role and surface class as its own `@utility` rule in one place and states `not-prose` on a carried heading inside a `.prose` wrapper. `tailwind-integration-reference.md`'s duplicate block is deleted and points to it. A test compiles the guide's block, wrapped with `@import "tailwindcss"` and `@plugin "@tailwindcss/typography"`, with `@tailwindcss/node`. Framework devDependencies gain `tailwindcss` 4.3.3, `@tailwindcss/node` 4.3.3 and `@tailwindcss/typography` 0.5.20; `kit/pattern-package.json` pins `@tailwindcss/typography` 0.5.20.

## Why

On Tailwind v4 a class defined in `@layer utilities` gets no variant forms, so `prose-headings:text-role-heading` and `hover:` forms compile to nothing, and the typography plugin's `.prose` rules overrode a carried heading (Tamdoma/tamdoma-framework#811). The site fixed both; the operator's decision makes that fix canonical after verifying the walk.

## Done-criteria

1. A test reads the guide's CSS block, compiles it with `@tailwindcss/node` and typography, and finds `.text-role-heading`, `hover:text-role-heading` and `prose-headings:text-role-heading` rules. The `@layer utilities` form yields only the plain class.
2. `tailwind-integration-reference.md` holds no role-class block.
3. The guide states the `not-prose` rule for carried headings inside `.prose`.
