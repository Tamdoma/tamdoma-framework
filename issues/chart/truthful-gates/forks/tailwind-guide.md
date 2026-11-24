# Tailwind v4 guide (#811)

## Question

How does the guide define role classes used with variants, and how does it stop the typography plugin's `.prose` from overriding a carried heading?

### Carries

Seed decision #811 (forks/seed-811.md): the site's fix "becomes canonical in the framework after the operator verifies the walk's results" (N3).

## Findings

- `tailwind-integration.md` "Runtime Binding" defines `text-role-*` inside `@layer utilities` and "Component And Prose Rules" uses `prose-headings:text-role-heading`; `tailwind-integration-reference.md` repeats both (A, B, C).
- Site fix: `@utility text-role-*` in `website/src/styles/app.css`, `not-prose` on carried headings in `SectionAboutStory.astro`, `SectionPreventionPlans.astro` (B, C).
- Charting proof: compile with `@tailwindcss/node` `compile` from Buffalo's install (tailwindcss 4.3.3, @tailwindcss/typography 0.5.20), 2026-11-22, scratch script outside both repos, removed after: `@layer utilities` class compiles plain only, `hover:` and `prose-headings:` forms emit nothing; `@utility` emits all three. Limits: compile output only, not computed style in a browser.

## Taken

A's pick under autopilot, 2026-11-22: one `@utility` block for the role classes in `tailwind-integration.md`; the reference file's duplicate block is deleted and points to it; the guide states `not-prose` on a carried heading inside a `.prose` wrapper. Reason: the lock makes the site's fix canonical, and A reads that fix as both parts (B D14, C 9 agree); one copy removes drift. Rejected: collision check at carry (adds a check, deletes nothing; B withdrew); layer move (breaks Check 23); kit CSS file (import behavior of `@utility` unproven). The leaf adds tailwindcss 4.3.3 and @tailwindcss/typography 0.5.20 as framework devDependencies for its compile proof.

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Each role and surface class the guide defines is its own `@utility` rule (one at-rule per class, as Buffalo's `app.css`); "one block" means one place in the guide (B T2). The test wraps the guide's block with `@import "tailwindcss"` and `@plugin "@tailwindcss/typography"`.
- Framework devDependencies: `tailwindcss` 4.3.3, `@tailwindcss/node` 4.3.3, `@tailwindcss/typography` 0.5.20 (B T1, C). `kit/pattern-package.json` pins `@tailwindcss/typography` 0.5.20 so sites install the version the proof ran (B T3).
