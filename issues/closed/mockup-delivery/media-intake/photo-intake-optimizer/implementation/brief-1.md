# Brief-1: U1 optimizer core (wave 1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/photo-intake-optimizer-u1`
Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-delivery/media-intake/photo-intake-optimizer/plan.md`

## 1. Goal

Build the photo intake optimizer: recipe conversion, deterministic names,
stage-then-swap publish, retired-derivative removal, logo byte-copy, unsupported
detection. Binding decisions: D1, D2, D3, D4, D5, D11. Proves C1, C2, C3-tree,
C5-detect, C6.

## 2. Numbered acceptance criteria

- AC1 (C1): a pool with EXIF-rotated JPEG, 4000px transparent PNG, CMYK JPEG,
  16-bit TIFF, WebP, AVIF converts to one WebP per source in mirrored subfolders:
  upright, at most 1920px wide, never wider than source, alpha kept, sRGB, no
  metadata. Each map entry holds all D2 fields with hashes matching the files;
  every original byte-identical after the run.
- AC2 (C2): `team.jpg` and `team.png` in one folder get distinct output names,
  identical on rerun.
- AC3 (C3-tree): after deleting/renaming a source and rerunning, the managed tree
  holds exactly the current eligible set and the map lists the same set. Simulate
  a kill mid-run (or a mid-run throw): the previous completed revision stays in place.
- AC4 (C5-detect): HEIC, animated GIF, multipage TIFF are untouched and unconverted,
  each listed in `excluded[]` with its path and action `export as JPEG`.
- AC5 (C6): files under `media/photos/logos/` appear byte-identical in the managed
  tree and in the map with matching hashes.
- AC6: new behavior shows one deliberate break turning its test red (e.g. corrupt
  one expected hash); no mutation score. Extend existing tests before adding files
  (none exist for this surface; one new test file is expected).

## 3. Read-first list

- Leaf `plan.md` decisions D1-D5, D11.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (pattern to copy: importable
  module consumed by hooks tests).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (path resolution; reuse).
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (temp-root plus cache-reset pattern).
- This skill folder's `ponytail.md`.
- sharp API: inspect `node_modules/sharp/` after install; never guess method names.
- Lessons: reset the repo-root cache around the temp spec root
  (operator-photos-repo-root-cache); run tests with `./` prefix from repo root;
  `bun install` before trusting compiled checks.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (new; D1).
- `.claude/hooks/tests/photo-intake-optimizer.test.ts` (new).
- `package.json` + `bun.lock` (D11 hunk only: add `"sharp": "^0.35.4"` to
  dependencies, then `bun install` to promote the already-resolved 0.35.4).

Binding export contract (U2/U4/U5 will import exactly this; do not rename):
- `RECIPE_VERSION = "1"`, `SOURCE_PHOTOS_REL`, `MANAGED_PHOTOS_REL`, `PHOTO_MAP_REL`
  (repo-relative posix paths per D2).
- Types `PhotoMap`, `PhotoEntry`, `ExcludedEntry` matching the D2 shape.
- `outputRelPath(sourceRelPath: string): string` implementing D3.
- `runPhotoIntake(specRoot: string): Promise<{map: PhotoMap; converted: number; copied: number; excluded: number}>`.
- Minimal CLI: `bun photo-intake-optimizer.ts --spec-root <dir>` (default cwd).

Recipe (locked, copy verbatim into code): EXIF `rotate()` first;
`resize({width: 1920, withoutEnlargement: true})` after orientation;
`webp({quality: 80, alphaQuality: 100})`; `toColorspace('srgb')`; strip metadata.
Logos (under `logos/`): byte copy, exact filename. Eligibility: D4 extension
allowlist plus sharp metadata probe (`pages > 1` or animated means unsupported).
Publish: D5 stage-then-swap; clear stale staging at run start; staging never read
as output.

Chunks landing first: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch the approval gate, checkpoint code, blueprints, consumer docs,
  spine test, or business-write-gate: sibling units own those paths and parallel
  edits conflict. Exception: none.
- Do not change recipe values, map shape, or naming rule: locked by D1-D5 and
  consumed by later units. Exception: return a mismatch with evidence instead.
- Do not add dependencies beyond sharp: the recipe needs only sharp. Exception: a
  revised brief from A.
- Do not invent sharp APIs: wrong guesses waste a whole wave. Exception: inspect
  `node_modules/sharp` first.
- Restated: stay inside the three owned paths because parallel units share the
  lane; return a mismatch with evidence rather than changing scope or the export
  contract; only a revised brief from A authorizes such a change.

## 6. Ordered steps

1. `package.json` + `bun.lock`: add sharp dep, run `bun install` (AC1-6 setup).
2. Test file: write AC1-AC5 cases first (fixtures generated in-test with sharp;
   expected dimensions/hashes computed independently of the module), watch them
   fail on missing module.
3. Optimizer module: implement gate, recipe, naming, publish, map (AC1-AC5 green).
4. Deliberate-break check (AC6), then revert.
5. Run the section 7 command.

Advisory size: about 3 files, under 12 turns.

## 7. Commands

Run from the worktree root only:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus targeted proof during development:
`bun test --isolate ./.claude/hooks/tests/photo-intake-optimizer.test.ts`.
A runs full criterion proof and every `checks` command separately; do not run them.

## 8. Done-when, evidence and report

Done when AC1-AC6 pass and the section 7 command is green. Commit only the owned
paths. Return the commit ID with pasted command results. New test file needs no
cited source and no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
