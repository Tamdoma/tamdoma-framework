# Brief: tailwind-v4-guide

## What

`.claude/skills/dev-build-astro/libraries/tailwind-integration.md` defines each role and surface class as its own `@utility` rule, in one place in the guide. It corrects its "custom utilities inside `@layer utilities`" line and states that a carried heading inside a `.prose` wrapper takes `not-prose`. `tailwind-integration-reference.md`'s duplicate block is deleted and points to the guide. A test compiles the guide's block, wrapped with `@import "tailwindcss"` and `@plugin "@tailwindcss/typography"`, with `@tailwindcss/node`. Framework devDependencies gain `tailwindcss` 4.3.3, `@tailwindcss/node` 4.3.3 and `@tailwindcss/typography` 0.5.20. The guide's install line names `@tailwindcss/typography@0.5.20`, and `tailwind-integration-reference.md`'s install line points to it. `kit/pattern-package.json` and `kit/astro-baseline.mjs` stay unchanged. (A,B,C)

## Why

On Tailwind v4, a class defined in `@layer utilities` gets no variant forms. So `prose-headings:text-role-heading` and `hover:` forms compile to nothing, and the typography plugin's `.prose` rules overrode a carried heading (Tamdoma/tamdoma-framework#811). The Buffalo site fixed both. The operator's decision makes that fix canonical, and the operator verified the walk on 2026-12-03 (N6).

## Done-criteria

1. The guide's CSS block, compiled with `@tailwindcss/node` and the typography plugin, yields rules for `text-role-heading`, `hover:text-role-heading`, `prose-headings:text-role-heading`, `bg-surface-base` and `hover:bg-surface-base`. The same classes written in `@layer utilities` yield only the plain classes. (B,C)
2. The version on the guide's typography install line equals the installed `@tailwindcss/typography` version. (B)
3. `tailwind-integration-reference.md` holds no `@layer utilities` role or surface block, and it points to the guide. (C)
4. The guide states the `not-prose` rule for a carried heading inside `.prose`, and no line in it tells a reader to put custom utilities inside `@layer utilities`.
