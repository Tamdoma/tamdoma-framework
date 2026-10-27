# Implementation report: mockup-attribute-names

Serial-solo run (plan Wave 1 holds one unit). No workers, no sub-briefs.

## Base and head

- Base at pass start (pre-refresh): `9a1a71726`
- Refresh: `git fetch origin` + `git rebase origin/main` → new base `92702840e`; test commit replayed `c69bd3daa` → `b63612fac`. Second refresh after the fix commit: already up to date.
- Committed head: `21112294f`

## Changed files

- `.claude/skills/_shared/scripts/mockup-dependencies.ts` — exported `FILE_REFERENCE_SCALAR` (whitespace-anchored names `src|href|poster|action|xlink:href|data-src`), `FILE_REFERENCE_SRCSET`, `fileReferenceAttribute` (data-src gated to `<video>` via new `enclosingTag` scan-back shared with `navigationReference`); scalar replace returns the match untouched for non-video data-src; srcset pass uses the exported pattern.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `localAssetRefs` scalar/srcset loops consume the exported patterns and predicate; skip/stage logic unchanged.
- `.claude/hooks/tests/media-intake-spine.test.ts` — comment line only ("via the same src= match" → `<video> data-src`); cited by `Test-Change` trailer on `21112294f`.
- `.claude/skills/dev-lens-connector/test/mockup-attribute-refs.test.ts` — new test file (committed at `b63612fac`).

Plan deviations recorded in `plan.md` `## Implementation notes`: scalar alternation excludes `srcset` (double-map hazard), helper lands as `enclosingTag` returning `{tag, element}`.

## Commands and results

- `bun test ./.claude/skills/dev-lens-connector/test/mockup-attribute-refs.test.ts` — `check mockup-attribute-refs: 0` (6 pass, 0 fail) on head `21112294f`. Planning red evidence on base `9a1a71726`: `check mockup-attribute-refs-base: 1` (criteria 1, 2, 5 + parity red) and `check mockup-attribute-refs-break-src: 1` (all 6 red under deliberate src removal).
- `bun test ./.claude/skills/dev-lens-connector/test/` — `check lens-connector-suite: 0` (14 pass incl. selection-publish/selection-rendered) on head `21112294f`.
- `checks.cheap` — `check cheap: 0` on head `21112294f`. Wall time ~2 min.
- `akrogon verify` — `verify cheap: 0`; receipt: `verify leaf 21112294f424c73e0fd8c80ddf98d3635e0954ba: green`. Wall time ~2 min.

## Criterion mapping

- C1 (data-* ignored, missing targets pass): test "data-* hook attributes…" — red on base, green on head.
- C2 (non-video data-* byte-identical; src + <video data-src> rewritten): test "mapMockupReferences leaves…" — red on base, green on head.
- C3 (<video data-src> collected present/missing + staged): test "<video data-src> is collected…" — deliberate-break red, green on head.
- C4 (six names keep collection/navigation/UNRESOLVED): test "src, href, poster, action, srcset and xlink:href…" — deliberate-break red, green on head.
- C5 (localAssetRefs drops data-href/data-action): test "localAssetRefs returns neither…" — red on base, green on head.

## Known limitations

- `url()` tokens inside `data-*` values remain collected/rewritten (unchanged pass; design exclusion misstated today's behavior — recorded in `plan.md` notes).
- `imagesrcset`, `formaction` coverage dropped per the locked design (no producer emits them).
- Nothing unverified; all five done-criteria green on the committed head.
