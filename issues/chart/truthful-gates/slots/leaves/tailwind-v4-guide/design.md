# Design: tailwind-v4-guide

## Binding decisions, verbatim

### Seed decision #811 (issues/chart/truthful-gates/forks/seed-811.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This client-review walk (2026-11-21) fixed it on the Buffalo Exterminators site. That fix becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#811, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Tailwind v4 guide (#811) (issues/chart/truthful-gates/forks/tailwind-guide.md)

A's pick under autopilot, 2026-11-22: one `@utility` block for the role classes in `tailwind-integration.md`; the reference file's duplicate block is deleted and points to it; the guide states `not-prose` on a carried heading inside a `.prose` wrapper. Reason: the lock makes the site's fix canonical, and A reads that fix as both parts (B D14, C 9 agree); one copy removes drift. Rejected: collision check at carry (adds a check, deletes nothing; B withdrew); layer move (breaks Check 23); kit CSS file (import behavior of `@utility` unproven). The leaf adds tailwindcss 4.3.3 and @tailwindcss/typography 0.5.20 as framework devDependencies for its compile proof.

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Each role and surface class the guide defines is its own `@utility` rule (one at-rule per class, as Buffalo's `app.css`); "one block" means one place in the guide (B T2). The test wraps the guide's block with `@import "tailwindcss"` and `@plugin "@tailwindcss/typography"`.
- Framework devDependencies: `tailwindcss` 4.3.3, `@tailwindcss/node` 4.3.3, `@tailwindcss/typography` 0.5.20 (B T1, C). `kit/pattern-package.json` pins `@tailwindcss/typography` 0.5.20 so sites install the version the proof ran (B T3).

### Signposts (issues/chart/truthful-gates/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: Compile output has one right answer. No model-facing behavior is a done-criterion; no paid call.

## Leaf architecture

Owned:
- both guide files
- one compile test
- root `package.json` devDependencies, `kit/pattern-package.json` (typography pin)

Exclusions:
- Check 23's `variant.css` layer import (unchanged)
- a collision check at carry

Open for the plan:
- none
