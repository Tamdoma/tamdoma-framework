# Brief U1: mockup bundle module (staging + provenance + adapter)

## 1. Goal

New module `.claude/skills/_shared/scripts/mockup-bundle.ts` implementing plan D2 + D3: `stageMockupBundle` (currency check → optimizer rerun → stage pool into a self-contained `assets/` tree + provenance map) and `resolveReviewedBundle` (adapter: reviewed bundle → `{delivered_path, derivative_hash, kind, bytes}`, never re-resolving to the pool). Plus its test file `.claude/hooks/tests/mockup-bundle.test.ts`.

## 2. Numbered acceptance criteria

- AC1: staging copies every `photo-map.json` entry (photos and logos) to `<outputPath>/assets/photos/` preserving each entry's subdirectory shape below `media/web/photos/`; `assets/provenance.json` is `{files: [{delivered_path, source_path, derivative_hash, kind}]}` with `delivered_path` bundle-relative, `source_path` the map's `source_path`, `derivative_hash` the map's `output_hash`, `kind` the map's `kind`; every staged file's sha256 equals its `derivative_hash`.
- AC2: when the managed pool is not current (map missing, `recipe_version !== RECIPE_VERSION`, an eligible source file absent from `entries`, a source's sha256 differs from `source_hash`, or an `output_path` file missing/hash-mismatched), staging runs `bun .claude/skills/_shared/scripts/photo-intake-optimizer.ts --spec-root <specRoot>` once, then proceeds on the fresh map; a failed optimizer run propagates its failure.
- AC3: a source file classified `ignored` by `classifySourceExt` (e.g. `README.md`, `.DS_Store`) does not make the pool stale and is never staged.
- AC4: logos (`kind: 'logo'`, e.g. `media/photos/logo.svg` or `logo.png` — confirm by reading `isLogoPath`) are staged byte-identical to their source bytes.
- AC5: after a source photo changes and the optimizer is rerun (new revision), bytes inside an already-staged bundle are unchanged.
- AC6: `resolveReviewedBundle(bundleDir)` returns every provenance entry with bytes read from the bundle only; after the pool `output_path` file is deleted or replaced, the same bytes still come back; a missing delivered file, a hash mismatch, or a missing/malformed `assets/provenance.json` throws an Error whose message contains `MOCKUP_BUNDLE_DERIVATIVE_MISSING` and names the `delivered_path` (or `provenance.json` itself when the map is the problem).
- AC7: `import.meta.main` CLI: `bun .claude/skills/_shared/scripts/mockup-bundle.ts stage --spec-root <root> --output-path <dir>` prints a one-line JSON summary `{staged, provenance_path, pool_revision}`; exits non-zero with the error on stderr on failure.
- AC8: deliberate break proves the harness catches corruption: with one staged byte flipped, hash equality fails (assert in test).

## 3. Read-first list

- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — exported `PhotoMap`, `PhotoEntry`, `RECIPE_VERSION`, `SOURCE_PHOTOS_REL`, `MANAGED_PHOTOS_REL`, `PHOTO_MAP_REL`, `classifySourceExt`, `isLogoPath`; CLI at bottom (`import.meta.main`).
- `.claude/hooks/validation/validate-photo-intake.ts` — the currency bar (`evaluatePhotoIntakeGate`, `walkSourceFiles`, `sha256File`); copy the shape, not the hook-state parts.
- `.claude/hooks/tests/media-intake-spine.test.ts` — existing real-run test over `runPhotoIntake`; copy its temp-root + sharp image generation idiom.
- `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json` — check whether new test/script files need listing.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Create `.claude/skills/_shared/scripts/mockup-bundle.ts`:

```ts
export interface BundleFileEntry { delivered_path: string; source_path: string; derivative_hash: string; kind: string }
export interface BundleResult { staged: number; provenance_path: string; pool_revision: string }
export async function stageMockupBundle(specRoot: string, outputPath: string): Promise<BundleResult>
export function resolveReviewedBundle(bundleDir: string): { files: (BundleFileEntry & { bytes: Buffer })[] }
```

`specRoot` is the consumer project root containing `.spec/`; `outputPath`/`bundleDir` are absolute or repo-relative. `kind` stays `string` (mockup-video-delivery extends it later).

Create `.claude/hooks/tests/mockup-bundle.test.ts` covering AC1–AC8 with `bun:test`, `os.tmpdir` spec roots, real `runPhotoIntake` over sharp-generated sources (one jpg photo ~3000px, one png logo; look at `isLogoPath` first to land the logo path correctly). Use `Bun.spawnSync` for the optimizer-CLI path check in AC2's "map missing" case, or call `stageMockupBundle` and observe the fresh map revision — whichever is smaller.

No other file edits. No edits to `photo-intake-optimizer.ts` unless a needed export is missing — if so, add the narrowest export and note it in the report.

## 5. Do-not, reasons and exceptions

- Do not touch `photo-intake-optimizer.ts` behavior, its map schema, or `validate-photo-intake.ts`: owned by a landed leaf. Exception: adding a missing export only.
- Do not add a provenance schema file, a new package, or README prose: not requested.
- Do not stage excluded entries: they are triage-tracked upstream; staging them would ship unreviewed bytes.
- Do not swallow optimizer failures or a corrupt pool into an empty bundle: silently empty bundles invalidate review evidence.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A authorizing that change.

Restated: upstream files change only via a narrow added export; nothing rescues a broken pool silently; scope/interface disputes come back as a mismatch.

## 6. Ordered steps

1. Write `mockup-bundle.test.ts` first (AC1–AC8 cases; mark each test with its AC). ~1 file, ~8 turns.
2. Implement `mockup-bundle.ts` (currency check → optimizer CLI when stale → copy → sha256 verify → provenance write; adapter resolve + named error). ~1 file, ~8 turns.
3. Run `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts` to green.
4. Run the changed-tests command (§7).
5. Commit on the detached HEAD.

Advisory size: about 2 files, under 20 turns.

## 7. Commands

- Targeted: `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts`
- Changed tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'` with `AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5`

## 8. Done-when, evidence and report

Every AC green in the targeted test; the changed-tests command exits 0; one commit on detached HEAD (message `feat: add mockup bundle staging, provenance map and build adapter`). No existing test file is touched, so no `Test-Change:` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
