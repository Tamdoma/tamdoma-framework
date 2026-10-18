# Worker brief 1 — vocabulary field_roles (plan U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-roles-u1

## 1. Goal

Give every field path of the section vocabulary exactly one role — `copy`, `link`, `asset` or `structure` — in the one shape authority (`section-shape-contract.ts`), and expose the role map through the shared AST loader the extracted-entries check will consume. Plan decisions D3 and D8.

## 2. Acceptance criteria

1. Every `SECTION_SHAPE_VOCABULARY` entry carries `field_roles: Record<string, SectionFieldRole>` keyed exactly by its `fields` elements (no missing, no extra).
2. `SectionFieldRole = 'copy' | 'link' | 'asset' | 'structure'` is exported from `section-shape-contract.ts`.
3. `section-contract.js`'s `loadSectionShapeContract` reads `field_roles` per entry, validates each `fields` element has exactly one valid role, throws on any gap, and exports the map as `FIELD_ROLES_BY_ROLE` (`Map<role, Map<path, role>>`) on `module.exports`.
4. `section-shape-contract.md` documents `field_roles` (its vocabulary table gains a column or a dedicated section with the role values).
5. The planned red test `.claude/hooks/tests/section-field-roles.test.ts` passes (it is already committed; run it, do not edit it — a red result is a mismatch, not a test fix).

## 3. Read-first

- `.claude/skills/_shared/schemas/section-shape-contract.ts` (the vocabulary; sole authority)
- `.claude/skills/_shared/schemas/section-shape-contract.md` (76-line doc; vocabulary table)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (`loadSectionShapeContract` AST walker at top; extend it, same pattern as `fieldsByRole`)
- `.claude/hooks/tests/section-field-roles.test.ts` (committed red test — your contract)
- `.claude/skills/implement-issue/ponytail.md` — read before editing
- Pattern to copy: `loadSectionShapeContract`'s existing `fieldsByRole` extraction (objectProperty + stringArrayValue); for `field_roles` you need an object-of-string-properties reader — write the minimal one inside the same function.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/_shared/schemas/section-shape-contract.md`
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`

Changes:
- `section-shape-contract.ts`: add `export type SectionFieldRole = 'copy' | 'link' | 'asset' | 'structure';` and a `field_roles` object on each of the 13 entries keyed exactly by `fields`. Role values, verbatim from plan D3:
  - `copy`: every path except the ones listed below.
  - `structure`: `blocks[].shape` (every role).
  - `link`: `cta.ctaHref`, `related-links.links[].href`, `child-listing.items[].href`, `service-area-grid.items[].links`.
  - `asset`: `client-gallery.images[].slot`, `client-gallery.images[].media_path`.
- `section-contract.js`: in `loadSectionShapeContract`, also read each entry's `field_roles` object property (string-keyed object of string literals); validate: every `fields` element appears exactly once in `field_roles` with a value in {copy, link, asset, structure}, and `field_roles` has no keys outside `fields` — throw `Error` naming role+path on violation (same throw style as existing `fields[]` checks). Build `Map<role, Map<path, role>>` and export it as `FIELD_ROLES_BY_ROLE` in `module.exports`.
- `section-shape-contract.md`: document the role column/values. Keep the edit minimal — a new subsection or one added column documenting `field_roles` and the four role meanings (copy = expected visible copy; link = link target/label binding pair; asset = media/image metadata; structure = non-copy storage/envelope such as `blocks[].shape`).

Interfaces produced (consumers land in later waves):
- `export type SectionFieldRole`
- `SectionShapeEntry['field_roles']: Record<string, SectionFieldRole>`
- `require('section-contract.js').FIELD_ROLES_BY_ROLE: Map<string, Map<string, string>>`

Must land first for: workers 2 and 3 (they consume `field_roles`/`SectionFieldRole`). Nothing else lands first for this unit.

## 5. Do-not, reasons and exceptions

- Do not change `fields` to objects or reorder it — `section-contract.js`, `extract-template-family.ts` (`shapeEntry(role).required_fields`), `generate-emdash-block-map.ts` (`roleFields` walks `entry.fields`) and inlined vocabulary copies in `scan-section-shape-alignment.test.ts` read it as a string array; `field_roles` keeps them all working. Exception: none — a real breakage is a mismatch back to A.
- Do not edit `section-field-roles.test.ts` or any other test — a red planned test is a mismatch.
- Do not add roles to `NARRATIVE_FIELD_PATHS_BY_ROLE` or touch `disclaimer` handling — different mechanism.
- Do not extend `field_roles` beyond `fields` keys (e.g. do not add `items[].service`) — exact-key coverage is the contract; storage-only paths are classified by the extractor, not the vocabulary.
- Do not touch `check-extracted-entries.js` — the sibling leaf consumes `FIELD_ROLES_BY_ROLE` later; this unit only exposes it.
- Do not regenerate `kit/emdash/block-map.json` or edit `generate-emdash-block-map.ts` — it reads `entry.fields` unchanged.
- Do not commit changes outside the three owned paths.

Restated: changing `fields` shape, editing tests, growing `field_roles` beyond `fields`, touching extracted-entries or emdash machinery are out; if the design forces any of them, return a mismatch naming the conflict and the smallest brief correction.

## 6. Ordered steps

1. Read the three owned files plus `section-field-roles.test.ts` (acceptance 1–5).
2. `section-shape-contract.ts`: add `SectionFieldRole` export + `field_roles` on all 13 entries (acceptance 1–2).
3. `section-contract.js`: extend the loader + validation + `FIELD_ROLES_BY_ROLE` export (acceptance 3).
4. `section-shape-contract.md`: document roles (acceptance 4).
5. Run the commands in section 7.
6. Commit on the detached HEAD: `feat(coverage-roles): vocabulary field roles in one shape authority`. Stage only the three owned files.

Advisory size: 3 files, under ~16 turns.

## 7. Commands

Run from the worktree root (install deps first if `node_modules` is absent):
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

- `akrogon run-check --name field-roles -- bun test ./.claude/hooks/tests/section-field-roles.test.ts` — must go green.
- `akrogon run-check --name scan-alignment -- bun test ./.claude/hooks/tests/scan-section-shape-alignment.test.ts` — unchanged-function guard.
- `akrogon run-check --name emdash-kit -- bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` — unchanged-function guard.
- `akrogon run-check --name extracted-entries-loader -- bun test ./.claude/hooks/tests/extracted-entries-regressions.test.ts` — section-contract.js consumer guard.

Keep output through `akrogon run-check`; cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

- `field-roles` check green; the three guard checks green; commit ID on the detached HEAD.
- Report back: commit ID, the `check <label>: <exit> <path>` lines, and these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
