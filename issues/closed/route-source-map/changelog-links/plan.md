# Plan: changelog-links

Direct synthesis (debate off). Design wins on conflict; none found. Brief and design agree: explicit canonical domain first, page-map-only link proof.

## Read-first

- `.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts`
- `.claude/skills/cast-draft-changelog/scripts/link-check.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`
- `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`
- `.claude/skills/cast-draft-changelog/kit/quickref.md`
- `.claude/skills/_shared/libraries/page-map/index.ts`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` (PageMapError mapping pattern)
- `.claude/skills/dev-build-astro/kit/page-map.schema.json`
- `learnings/history/2026-09-18-plan-named-fixture-sibling-file.md` (each named case lands in its named file)
- `learnings/history/2026-09-26-doc-gate-misses-second-changed-claim.md` (grep every claim about the changed surface)

## Interfaces

Map entry (from `page-map.schema.json`, already at base):

```ts
{ route: string; data_file: string | null; template: string | null; sources: string[] }
```

Shared API (`_shared/libraries/page-map/index.ts`, already at base):

```ts
normalizeRoute(route: string): string
readPageMap(projectPath: string): PageMapEntry[] // throws PageMapError MISSING_PAGE_MAP | MANIFEST_SHAPE_MISMATCH
```

Changed functions:

```ts
// derive-canonical.ts: same signature, new order
deriveCanonicalDomain(handoff: HandoffEnvelope): string | undefined

// link-check.ts: map read once, match by normalized route
applyAndCheckLinks(handoff, claims, proof): { claims; canonicalDomain?; deployGateNote? }
// checkClaimLink gains pre-read entries; proof.workspaceRoot is the map root
```

New halt codes in `halt-codes.ts`:

```ts
missingPageMap: 'MISSING_PAGE_MAP'
manifestShapeMismatch: 'MANIFEST_SHAPE_MISMATCH'
```

Credentials: none. Brief names none; no env check needed.

## Decisions

- D1: `deriveCanonicalDomain` normalizes `handoff.inputs.canonical_domain` with the existing `normalizeHost` first and returns it when defined, before touching deploy hosts or SITE. Without it the current path stays: one deploy host returns it, more than one throws `CANONICAL_DOMAIN_AMBIGUOUS`, else SITE. Bare hostname and full HTTPS URL both work because `normalizeHost` already adds `https://` when missing.
- D2: Link proof reads `.page-map.json` at `proof.workspaceRoot` with shared `readPageMap`. `PageMapError` maps to `ChangelogHalt` with the same code string (`MISSING_PAGE_MAP` or `MANIFEST_SHAPE_MISMATCH`), mirroring `route-pairing.ts`. Missing map therefore halts with a named code. No map read happens when no claim has a URL.
- D3: Route match uses shared `normalizeRoute` on both the link pathname and each entry `route`. First equal entry wins. No entry for the route halts `LINK_UNMAPPED_TO_CHANGED_PAGE`. The `src/pages/<route>.{astro,md,mdx}` candidate builder is deleted; the map is the only source.
- D4: Changed set is `uniqueSorted([...claim.sourceFiles, ...proof.changedFiles].map(normalizeRepoPath))`. Entry `sources` are normalized the same way. The link passes when the intersection is non-empty. This makes data-only changes pass when the data file is listed in the entry.
- D5: The map is read once in `applyAndCheckLinks` when any post-`applyLink` claim has `url`, then passed to `checkClaimLink`. No per-claim re-read.
- D6: Fixtures write a real `.page-map.json` at the fixture root with a `writePageMap(root, entries)` helper. Every existing link fixture gets a map, otherwise it flips to `MISSING_PAGE_MAP` and the old assertions break. New cases use `provided-file-list` or working-tree proof where the narrative `[source:...]` lists the changed file, because `assertClaimsSourced` runs before link check.
- D7: Doc change is `kit/quickref.md` Canonical Domain Order only: explicit `canonical_domain` moves to position 1. No handoff schema or SKILL.md frontmatter change; `canonical_domain` is already an optional string.
- D8: No execution ordering dependency. The shared lib and schema this leaf consumes are already at base `b94965d`; `page-map` leaf completion is not required to implement or test this leaf.

## Acceptance criteria

- AC1 (criterion 1): With `canonical_domain` set, `deriveCanonicalDomain` returns `normalizeHost` of it without reading deploy or SITE. Fixture-level: bare `www.example.test` and `https://www.example.test/some/path` both yield `www.example.test`.
- AC2 (criterion 2): `checkClaimLink` passes when any normalized entry `sources` value is in the normalized changed set for the matched route. Absent `.page-map.json` halts `MISSING_PAGE_MAP`.
- AC3 (criterion 3): `run-fixtures.ts` holds: (a) one deploy host plus `canonical_domain` accepts a production-host link; (b) data-only change to `/povrat/` passes; (c) dynamic-route entry passes; (d) link to an unchanged page halts `LINK_UNMAPPED_TO_CHANGED_PAGE`; (e) non-canonical host halts `NON_CANONICAL_LINK`.
- AC4 (criterion 4): `bun run test:cast-draft-changelog` exits 0.
- AC5 (criterion 5): `bun run hooks:parity && bun run contracts:verify` exits 0.

Concrete scenario: fixture root has one `deploy.yaml` with `canonical_host: foo.workers.dev`, `.page-map.json` entry `{route: "/povrat/", sources: ["src/pages/povrat.astro", "src/data/povrat.json"]}`, changed file `src/data/povrat.json` only, handoff `canonical_domain: www.example.test`, narrative `[source:src/data/povrat.json] [url:/povrat/]`. Run passes and claim `url` is `https://www.example.test/povrat/`. Change the URL host to `wrong.example.test` and the same run halts `NON_CANONICAL_LINK`.

## Checklist

Ordered; F2 after F1, F3 after F2, X1 after F1-F3, W1 parallel with X1.

- [ ] F1 `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`: add `missingPageMap` and `manifestShapeMismatch`. Criterion: `haltCodes.missingPageMap === 'MISSING_PAGE_MAP'`. (criterion 2)
- [ ] F2 `.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts`: D1 reorder; explicit first via `normalizeHost`. Criterion: unit path returns explicit with one deploy host present; no-input path unchanged. (criterion 1)
- [ ] F3 `.claude/skills/cast-draft-changelog/scripts/link-check.ts`: D2-D5; import `normalizeRoute`, `readPageMap`, `PageMapError` from the shared lib; delete `pageRouteCandidates`; read once in `applyAndCheckLinks`, match and intersect in `checkClaimLink`. Criterion: data-only source passes, unknown route halts `LINK_UNMAPPED_TO_CHANGED_PAGE`, missing map halts `MISSING_PAGE_MAP`. (criterion 2)
- [ ] X1 `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`: D6; add `writePageMap` helper; migrate existing `linkResolutionCases` and `canonicalDomainCases` link fixtures to write a matching map; add `CANONICAL_EXPLICIT_SINGLE_HOST_PASS` (one workers.dev deploy host plus `canonical_domain: www.example.test`, production link passes), `CANONICAL_EXPLICIT_URL_FORM_PASS` (explicit `https://www.example.test/x` normalizes to host), `LINK_DATA_ONLY_POVRAT_PASS` (changed `src/data/povrat.json` only, entry sources include it), `LINK_DYNAMIC_ROUTE_PASS` (e.g. route `/blog/hello/` with data source changed), `LINK_UNCHANGED_PAGE_FAIL` (map entry exists, none of its sources changed, halts `LINK_UNMAPPED_TO_CHANGED_PAGE`), keep `NON_CANONICAL_LINK_FAIL` with a map present, add `LINK_MISSING_MAP_FAIL` (linked claim, no map, halts `MISSING_PAGE_MAP`). Criterion: each named case exists in this file and passes. (criterion 3)
- [ ] W1 `.claude/skills/cast-draft-changelog/kit/quickref.md`: D7; Canonical Domain Order becomes 1. Explicit `canonical_domain`, 2. deploy `canonical_host`, 3. SITE. Criterion: grep shows explicit first and no residual old order. (criteria 1, 2)

## Verification

- `bun run test:cast-draft-changelog` passes; record command and exit code in the report (criterion 4).
- `bun run hooks:parity && bun run contracts:verify` passes (criterion 5).
- Grep proves removal and migration: no `pageRouteCandidates` under `cast-draft-changelog/scripts/`; no link fixture in `run-fixtures.ts` runs a linked claim without either a `writePageMap` call or an expected `MISSING_PAGE_MAP` halt; `quickref.md` order lists explicit first.
- `tsc --noEmit -p tsconfig.skills.json` reports no error naming a touched file (config is red at baseline; only touched-file cleanness counts).

## Affected docs (one line each)

- `cast-draft-changelog/kit/quickref.md`: Canonical Domain Order flips to explicit first (W1).
- `cast-draft-changelog/SKILL.md`: unchanged; validation checklist line on canonical-scoped mapped links still holds.
- `cast-draft-changelog/subroutines/validation/post-render.md`: unchanged; generic derive-and-reject steps still hold.

## Open limitation

An invalid explicit `canonical_domain` (e.g. `:::`) still throws a raw `URL` TypeError from `normalizeHost` instead of a named halt; the brief requires only normalization of well-formed hosts, so this stays as is.

## Dependency

None requiring ordering (D8). Consumes `page-map` interface already at base.

## Implementation notes (2026-09-28)

- N1 refines D2/D5: `link-check.ts` imports the shared map as `../../_shared/libraries/page-map/index.js` (`.js` suffix, same as `route-pairing.ts`), letting Bun resolve the sibling `index.ts` with no new dependency or path alias.
- N2 refines D6: `writePageMap` writes the JSON array as given (no sort needed for correctness); entries in fixtures use the exact `route, data_file, template, sources` key order from the schema.
- N3 refines verification: workers run `test_changed` plus the targeted `bun run test:cast-draft-changelog`; B runs the full suite once after all units land.
