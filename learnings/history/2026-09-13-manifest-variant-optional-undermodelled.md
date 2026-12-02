# Manifest variant optional section under-modelled by the type

Date: 2026-09-13
Leaf: manifest-lint

## Case

`ManifestVariant` in `.claude/hooks/types/contracts.ts` declares only `when` and `required`. Live manifests also carry `variants[].optional` — `dev-lens-connector/SKILL.md` declares `gallery_presentation` `type: object` under a variant's `optional:`.

The first implementation of `collectInputEntries` iterated `required`, `optional`, and `variants[].required` — matching the declared type — and silently missed `variants[].optional`. The `type: object` lint passed with `gallery_presentation` unflagged until review caught the gap and the fix round added the section plus the allowlist entry.

## Evidence

- `dev-lens-connector/SKILL.md` variant `connectors/publish` → `optional: gallery_presentation type: object` (live data the type does not declare).
- Repair commit cec4d42cbaf2f7661e2a03ca0e7cd36146c557bf adds `variants.optional` to `collectInputEntries` and `dev-lens-connector:gallery_presentation` to `KNOWN_OBJECT_INPUT_DEFECTS`.
- Test files are excluded from `tsconfig.hooks.json`, so `variant.optional` produced no type error to reveal the gap.

## Learning

A scan written against the declared TS type misses manifest sections the type under-models. Enumerate sections from the live data shape (or the schema doc), not the interface; when a type and live frontmatter disagree, the frontmatter wins and the type gap is debt to record.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/993
