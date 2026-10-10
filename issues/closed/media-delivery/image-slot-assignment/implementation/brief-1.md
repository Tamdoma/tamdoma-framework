# Sub-brief U1 — shared assignment stage (image-slot-assignment)

## 1. Goal

Implement plan D1+D7: the shared assignment module `.claude/skills/_shared/scripts/image-slot-assignment.ts` with `assign` (resolve every declared image slot into the assignment manifest, normalize singular `image` → `images`) and `check` (the single gap predicate), plus its boundary tests.

## 2. Numbered acceptance criteria

1. `assign` writes `<compositions_dir>/assignment-manifest.json` with `{ revision, pool_revision, slots: [{ page, section, slot, assigned: { source_identity, derivative_hash, pool_revision } }] }` where `slots` covers every declared image slot on every instantiated page.
2. A section with `image` and no `images` is rewritten in place to `images: [{ slot: 'image', media_path: <image.media_path> }]`; a suggestion-only `image` produces no `images` entry.
3. `check` reports `suggestion_only` for a slot holding only a `suggestion`; `empty_plural` for `images: []`; `missing` for a declared slot with no manifest entry; `empty_pool` when a required pick could not be made from an empty pool; `shared_identity` when one `source_identity` is bound to the same slot on two distinct instantiated pages. Each gap carries `page`, `section`, `slot`, `code`.
4. Pool-picked entries record `pool_revision` equal to the pool map `revision` and never reuse one `source_identity` for the same slot across entities; when the pool cannot cover all entities, uncovered slots surface as gaps, never shared picks.
5. Composition `media_path` values from mockup enrichment are preserved verbatim; their `assigned` entries hash the real bytes and are marked `pool_revision: 'reviewed'` (not the map revision).
6. `check` works on both domains: composition files (`media_path`) and wired data (`src` under `public/`), same predicate, no reimplementation.

## 3. Read-first

- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — `PhotoMap`, `PhotoEntry`, `PHOTO_MAP_REL`, `MANAGED_PHOTOS_REL`, `resolveMappedOutput`
- `.claude/skills/_shared/scripts/family-membership.ts` — `resolveFamilies`, `loadCompositions`, `loadWriterManifest`, `loadSecondary`
- `.claude/skills/design-create-compositions/kit/contracts.md` lines 20-120 — composition shape, `image`, `images`, `suggestion`
- `.claude/skills/dev-build-astro/kit/contracts.md` SectionImage normalization block — canonical `images[]` and `slot: 'image'` convention
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/slot-discovery.ts` — `slot_id` default `'image'`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — the audit that will call `assign` before its checklist
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

**Files owned:** `.claude/skills/_shared/scripts/image-slot-assignment.ts`, `.claude/hooks/tests/image-slot-assignment.test.ts`.

**Exports (pin these — U2/U3 consume them):**

```ts
export interface AssignedImage { source_identity: string; derivative_hash: string; pool_revision: string }
export interface SlotAssignment { page: string; section: string; slot: string; assigned: AssignedImage }
export interface AssignmentManifest { revision: string; pool_revision: string; slots: SlotAssignment[] }
export interface SlotGap { page: string; section: string; slot: string; code: 'missing' | 'suggestion_only' | 'empty_plural' | 'empty_pool' | 'shared_identity' }
export declare function assignImageSlots(input: AssignInput): AssignmentManifest;
export declare function checkImageSlots(input: CheckInput): SlotGap[];
```

**CLI (audit calls it; same contract as `family-membership.ts`):**

```text
image-slot-assignment.ts assign --compositions <dir> --writer-manifest <file> --secondary <file> --pool-map <file>
image-slot-assignment.ts check  --compositions <dir> [--data <dir>] [--pool-map <file>]
```

`assign` prints `{ manifest_path, assigned: n, gaps: m }`, exits 0 always (gaps are data, not exit 1). `check` prints `SlotGap[]` JSON, exit 0 on empty, exit 1 on non-empty. Missing required flag → usage exit 2. Unreadable/missing input file → exit 1 with the path on stderr.

**Inputs:**

- `compositions`: `custom/<slug>.json` (`$schema: composition-v1`, `sections[]`), `templates/<type>.json` (`$schema: template-composition-v1`, `contentArea.sections[]`, `pages: string[]`). See `loadCompositions` for the real shape; reuse it.
- `writer-manifest`: passed to `resolveFamilies` — needed to expand `templates/*.json` into real page names (families + secondary). When absent or unresolvable, template sections stay unexpanded and `check` reports `missing` per `pages[]` entry.
- `pool-map`: `PHOTO_MAP_REL` file (`{ revision, recipe_version, entries: [{ source_path, output_path, output_hash, width, height, kind }], excluded }`). `entries` with `kind === 'logo'` are never picked for `variant: image` slots.
- `data`: wired `src/data/**` tree for the pre-assembly domain; when omitted, `check` runs composition-domain only.

**Pick rule:** deterministic by slot name and entity order — sort `photos` by `source_path`, assign first unclaimed entry per `(slot, entity)` in page order, then rotate so the same slot on different entities never repeats a `source_identity`. `suggestion` text never satisfies a slot; `media_path` already on a composition `image`/`images` entry is the reviewed assignment and is kept verbatim.

## 5. Do-not

- Do not copy media bytes or write under `public/` — site-media-publisher owns that. Exception: none.
- Do not alter `gate-repairs.ts`, the audit, or `design-compose-batch` — U2 owns those. Exception: none.
- Do not add a `kind` field to `images[]` entries; `images[]` stays `{slot, media_path}`. Exception: a brief revision naming a new field.
- Do not invent a `family` arg on the CLI — templates expand through `resolveFamilies` only. Exception: none.
- If `resolveFamilies` cannot resolve (missing writer manifest), still write the manifest for custom pages and report template gaps; do not fabricate families. Exception: none.
- Restated: return a mismatch with evidence instead of widening scope; only a revised brief from A authorizes an exception.

## 6. Ordered steps

1. Read `photo-intake-optimizer.ts`, `family-membership.ts`, the two contracts blocks, and `composition-slot-audit.md` end to end. Name every input field the assign path consumes.
2. Write `.claude/hooks/tests/image-slot-assignment.test.ts` first: fixture compositions (one custom page with singular `image`+`media_path`, one suggestion-only `image`, one `images: []`, one 4-card grid with one missing entry, one template with `pages: ['a','b']` and a shared pick forced), fixture writer manifest + secondary, fixture pool map. Assert each gap code, the manifest shape, `pool_revision` values, and normalization.
3. Implement `image-slot-assignment.ts` to green. Keep `check` domain-parametric on `{composition|wired}` with the same `SlotGap` output.
4. Run the changed-tests command; paste output.

## 7. Commands

`AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5` — `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

Plus the targeted test: `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts`

## 8. Done-when, evidence, report

All criteria green under the changed-tests command plus the targeted test. Report fills:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
