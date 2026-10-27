# Existing-site upgrade

## Question

Q1: How do existing kit-built sites move to the `createRequire` form: the baseline migrator rewrites them, or it only flags them for hand edits?

### Carries

- L1 (operator): "Basically, we need to make sure that the framework now uses this pattern all the time."
- forks/check-strictness.md: strict checks.

## Findings

- `migrate-to-baseline.js` classifies any config calling `resolveSiteUrl(` as migrated regardless of import shape; `ensureImport` (:421) would duplicate `const require`, so the rewrite needs its own transform. (A,B,C)
- Rewrite must judge applicability, not marker presence (lesson 2026-09-18, learnings/LESSONS.md:47); handle an existing `require` binding, collisions, declaration order; a second run changes nothing; unrecognized shapes halt `PREFLIGHT_UNRECOGNIZED_SHAPE`. (A,B,C)
- C preferred detection only, rewrite left open.
- Delivery path (A, inspected 2026-10-27): `admin-factory-update` replaces framework-owned paths with the release snapshot (its SKILL.md: "One command replaces every framework-owned path with the release snapshot"); it does not edit site files. The migrator runs inside `dev-build-astro` `phases/version-migration`, entered from `phases/environment-check` on the existing-project branch (environment-check.md:69). So a site gets the rewrite in two steps: factory update brings the new migrator, then the next dev-build-astro run on that site rewrites the config through the reviewed-patch transaction.

## Taken

2026-10-27, operator: "2a - that's through admin-factory-update skill, right?"

Migrator rewrites automatically, idempotent, refusing unrecognized shapes. Operator question answered in the round reply: factory update delivers the migrator, the next dev-build-astro run on the site applies it. Downstream repos are not edited by this chart. Foreclosed: detection-only with hand edits.
