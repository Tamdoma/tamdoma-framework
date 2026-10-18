# Worker 1 report — vocabulary field_roles (plan U1)

Commit: e53e7dfab `feat(coverage-roles): vocabulary field roles in one shape authority` (detached HEAD in /home/ivan/.akrogon/worktrees/framework/coverage-roles-u1)

## Checks (akrogon run-check)

```text
check field-roles: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/coverage-roles/coverage-roles/implementation/check-field-roles-1792270223900-434305.log
check scan-alignment: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/coverage-roles/coverage-roles/implementation/check-scan-alignment-1792270194490-373324.log
check emdash-kit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/coverage-roles/coverage-roles/implementation/check-emdash-kit-1792270194929-374503.log
check extracted-entries-loader: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/coverage-roles/coverage-roles/implementation/check-extracted-entries-loader-1792270195725-375629.log
```

## Changed files and reasons

- `.claude/skills/_shared/schemas/section-shape-contract.ts` — added `export type SectionFieldRole = 'copy' | 'link' | 'asset' | 'structure'` and a `field_roles` object on all 13 entries, each asserted `as Record<string, SectionFieldRole>` so `SectionShapeEntry['field_roles']` is the declared map type. Keys match `fields` exactly. `link`: `cta.ctaHref`, `related-links.links[].href`, `child-listing.items[].href`, `service-area-grid.items[].links`. `asset`: `client-gallery.images[].slot`, `client-gallery.images[].media_path`. `structure`: `blocks[].shape` on every role. All other paths `copy`.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — `loadSectionShapeContract` reads `field_roles` through a new `stringRecordValue` reader built on the existing `objectProperty`/`stringValue` helpers, validates every `fields` path (present, in vocabulary) and rejects keys outside `fields` via `fieldRolesForEntry`, and returns `fieldRolesByRole`. Exported as `FIELD_ROLES_BY_ROLE` (`Map<role, Map<path, role>>`) on `module.exports`. `fields`, `fieldsByRole` and every existing export are unchanged.
- `.claude/skills/_shared/schemas/section-shape-contract.md` — new `### Field Roles` subsection under Vocabulary: key-exactness rule, load-time throw conditions, and a four-row table of `copy`/`link`/`asset`/`structure` with their declared paths plus the `FIELD_ROLES_BY_ROLE` pointer.

## Tests run

- `akrogon run-check --name field-roles -- bun test ./.claude/hooks/tests/section-field-roles.test.ts` — 4 pass, 0 fail (95 assertions), exit 0.
- `akrogon run-check --name scan-alignment -- bun test ./.claude/hooks/tests/scan-section-shape-alignment.test.ts` — 7 pass, 0 fail, exit 0.
- `akrogon run-check --name emdash-kit -- bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` — 22 pass, 0 fail, exit 0.
- `akrogon run-check --name extracted-entries-loader -- bun test ./.claude/hooks/tests/extracted-entries-regressions.test.ts` — 3 pass, 0 fail, exit 0.
- `bun run hooks:typecheck` — clean.
- `bunx biome lint` on the two changed source files — clean.
- Direct consumers of `section-contract.js`: `verify-section-required-fields-fixtures.js`, `verify-section-content-purity-fixtures.js`, `verify-check-extracted-entries-fixtures.ts` — all PASS.
- Validation negative evidence (temporary mutation of the contract file, restored and sha256-verified identical before commit): missing role throws `field_roles declares no role for "links[].href"`, extra key throws `declares "items[].service" absent from fields[]`, bad value throws `field_roles["ctaHref"] is "href", expected one of copy, link, asset, structure`.

## Known limitations

- Duplicate `field_roles` keys inside one entry are not detected: the loader reads the object into a `Map`, so a repeated key silently keeps the last value. Babel emits duplicate object keys as AST warnings, and the key-coverage checks catch every other gap.
- `section-shape-contract.md`'s `required_fields` column already disagreed with the `.ts` (it lists `ctaText`, `ctaHref` for `cta`, the `.ts` has `[]`). Pre-existing drift, out of this unit's scope, left untouched.
- `FIELD_ROLES_BY_ROLE` is consumed by the sibling leaf only from later waves; nothing in this unit reads it.

## Unverified criteria

None. Acceptance criteria 1-5 are all covered by the field-roles test plus the mutation evidence above.
