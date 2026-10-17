# Review A: project-block-rows

Base `251f9e4e9`, reviewed head `7a248534d`. Serial-solo implement; A's own diff reviewed against plan, brief and design.

## Evidence

- `check c1-project-row-seed: 0`, `check c2-add-offer-rows: 0`, `check u1-loader-unit: 0` (16 pass), `check c4-role-fork: 0`, `check c4-write-profile-fork: 0`, `check build-seed-suite: 0` (16), `check write-profile-suite: 0` (34), `check add-offer-suite: 0` (27), `check fixture-structure: 0`, `check launch-preflight: 0`, `verify leaf 7a248534d: green`.
- Live probes on scratch fixture copies:
  - `write-profile` with a kit-role-reusing `block-map.project.json` prints `BLOCK_MAP_INVALID` as a finding before any write.
  - `build-seed` on the same file exits 1 with `BLOCK_MAP_INVALID`.
  - `build-seed` on a project row whose repeater `items` entry lacks `name` prints `BUILD_SEED_FAILED: undefined is not an object (evaluating 'name.replace')` — opaque crash, reproduced below.

## Findings

### Fix

- **F1 — `readProjectRow` accepts malformed repeater sub-fields; the invalid row then crashes build-seed uncoded instead of refusing as `BLOCK_MAP_INVALID`.**
  - Source: a site author or agent writing `block-map.project.json` under the convert route's documented "build it" steps (`convert.md` now instructs adding project rows) — real user content at a documented input surface.
  - Consequence today: `{role:"promo", blockType:"promo", fields:[{name:"list", type:"repeater", items:[{type:"bogus", required:true}]}]}` passes `loadMergedBlockMap`, `write-profile` exits 0 (the fit check loads the same rows and accepts them), then `build-seed` dies at `toSchemaSubField`/`toFieldSlug` with `BUILD_SEED_FAILED: undefined is not an object (evaluating 'name.replace')`. A sub-field `type` outside text/string/image is likewise passed through to the emitted schema. Brief criterion 3 requires "an invalid row ... refused before any write, naming the project file and the colliding source"; this row is invalid and is neither refused nor named.
  - Location: `scripts/lib/block-mapping.ts` `readProjectRow` — it validates `items` only as an array, never its elements (`name` required string, `type` in `text|string|image`).
  - Also within scope of this fix: field-level attributes with declared shapes (`required`/`markdown` non-boolean is benign by coercion; the crash class is the unvalidated `items` elements).

### Nits

- **N1 — `MapSectionsInput` declaration formatting.** `export interface MapSectionsInput {  collection: string;` on one line in `block-mapping.ts` — mechanical edit slip, compiles and lints clean. Deferred: cosmetic, no consequence; promote only if a style check starts failing.
- **N2 — `BLOCK_MAP_INVALID` finding carries an absolute path and repeats the file name.** `path` is the absolute `<compositionMaps>/block-map.project.json` while neighboring composition findings use `projectRelative`, and `detail` repeats the absolute path the `path` field already shows (output verified: `- BLOCK_MAP_INVALID /var/tmp/.../block-map.project.json: /var/tmp/.../block-map.project.json: role "faq" reuses...`). Deferred: readable and unambiguous; promoting requires a doc or consumer that depends on relative paths, which nothing does today.
- **N3 — Two `add-offer` `loadBlockMap` call sites keep a one-line wrapper.** `loadBlockMap(compositionMaps)` delegates straight to `loadMergedBlockMap`; the wrapper exists only to keep the local name. Deferred: harmless alias; removing it is churn.

## Verdict

`fix` — F1 blocks (criterion 3 refusal contract bypassed by a reachable crash); N1–N3 defer.
