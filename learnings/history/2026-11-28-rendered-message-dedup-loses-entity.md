# Deduplication by display text can hide distinct entities

## Case

The schema verifier can find two entities of the same type that lack the same property on one route. Both findings render the same message, so deduplicating by that message hides one of them.

## Evidence

F3 in the `seo-schema-required` slot B review traces the route-level `seen` set in `.claude/skills/test-verify/scripts/verify-schema-required.ts`. The route still fails. The reviewer found no emitted in-scope page with both violations. An emitted page that demonstrates the missing diagnostic would establish a blocking case.

## Learning

For a diagnostic contract that reports each entity and property, use those fields to decide which findings are duplicates.
