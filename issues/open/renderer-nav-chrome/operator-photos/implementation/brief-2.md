# Brief-2: site-dist photo wiring, bundle prepare, 1.1.0 freeze (U2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/operator-photos-u2`

## 1. Goal

Implement plan D4 (bundle prepare path, design-input reuse), D6 (renderer 1.1.0 freeze), D7 (build-time validation and emission wiring), and the site-dist half of D9 (stamp staleness, `svg_only` bootstrap call).

## 2. Numbered acceptance criteria

1. `renderSiteDist` on a site with a valid `photos.json` copies each photo to `dist/assets` content-hashed with the correct extension, emits intrinsic width/height attributes, marks hero placements eager and the rest lazy, and renders placements at their targets. Missing file, bad format, over-size image, or empty non-decorative alt halts `PHOTO_ENTRY_INVALID` naming site, page, and file. Verified by a new `site-dist-photos.test.ts` driving `renderSiteDist` on a temp site root.
2. `renderSiteDist` calls the bootstrap with `svg_only: true` and replaces the manifest-vs-slot-plan mtime check with a stamp file `06-images/.bootstrap-stamp.json` covering tokens, persona, library versions, and photos hash. Second build with unchanged inputs does not rewrite SVGs. Verified by mtime/hash assertions in the new test.
3. `renderSiteDist` honors an existing valid `variant-assignment.json` verbatim and regenerates `tokens.yaml` deterministically (same bytes for same persona), so the final build uses the same design inputs as the gate preview. Verified by a test that pre-writes an assignment plus tokens, runs twice, and diffs.
4. `render.js` bundle gains a `prepare` request mode `{mode: "prepare", site_root, site_id}` that writes tokens, assignment, and a no-photo preview under `06-images/preview/<slug>.html`. Verified by invoking the built bundle on a fixture and asserting the files.
5. `RENDERER_VERSION` is `1.1.0` with a frozen `renderers/1.1.0/` (closure, runtimes, recorded expectations) and `renderers/1.0.0/**` byte-identical to base. Verified by diff of the 1.0.0 tree against base plus freeze output.
6. Existing `dev-render-satellite` tests pass (allowing the known pre-existing `1.0.0` expectations drift reported by U1: do not touch `1.0.0` expectations).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (bootstrap call, staleness block, `copyHashedAsset`, ctx assembly)
- `.claude/skills/dev-render-satellite/scripts/render-bundle-entry.ts` (request handling to extend)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`RENDERER_VERSION`, version resolution)
- `.claude/skills/dev-render-satellite/scripts/photo-image.ts`, `photo-targets.ts`, `schemas/photos.schema.json` (U1 outputs to consume)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (freeze procedure)
- This skill folder's `ponytail.md` (in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (edit)
- `.claude/skills/dev-render-satellite/scripts/render-bundle-entry.ts` (edit)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (edit: version bump only)
- `.claude/skills/dev-render-satellite/modules.json` (edit: `renderer_version` only)
- `.claude/skills/dev-render-satellite/renderers/1.1.0/` (new, via freeze script)
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json` (new, via freeze script)
- `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` (new)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (edit: add photos schema to ASSET_FILES; authorized 2026-09-28)
- `.claude/skills/dev-render-satellite/scripts/ambient.d.ts` (edit: `svg_only?: boolean` on bootstrap inputs; authorized 2026-09-28)
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` (edit: tolerate missing manifest; authorized 2026-09-28)
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` (edit: RENDERER_VERSION instead of hardcoded 1.0.0, stamp-based image mutate case; authorized 2026-09-28)

Note (2026-09-28): `audit-core.ts requiredInputPaths` still lists `image-manifest.json`; that file stays U6-owned and this unit must not touch it. B applies the one-line repair on the lane after both picks land. Report the full-audit e2e leg as blocked with the exact halt evidence if it fails only on that cause.

Landed prerequisites and binding U1 conventions: `PhotoEntry {file, page, placement, target, decorative, alt}`; `target` is `'hero'`, a section id, or `'<block-index>:before|after'`; `validatePhotoEntries(entries, catalog, opts)` with `opts.file` resolver and `opts.page` as url_path; `readImageDimensions(bytes, ext)`; `PageContext.photos` optional, defaults to `[]`; U3's `runBootstrap` honors `inputs.svg_only === true`. Do not write slot plans containing empty-slot pages on any path (U3 limitation: `slot-plan.schema.json` requires non-empty pages/slots).

## 5. Do-not, reasons and exceptions

- Do not edit `render-page.ts`, `context.ts`, `photo-image.ts`, `photo-targets.ts`, or `photos.schema.json`. U1 owns them; if an interface is insufficient return a mismatch with evidence. Exception: a revised brief from B.
- Do not modify `renderers/1.0.0/**` or its expectations. Released versions are immutable. Exception: none.
- Do not duplicate photo validation logic in site-dist. Call U1's validators once. Exception: none.
- Do not write files under `issues/`. Leaf artifacts live only in the registered checkout or the pick fails. Exception: none.
- Do not widen scope on a conflict; return a mismatch with evidence naming the conflicting requirement and smallest brief correction. Exception: a revised brief from B authorizing the change.
- Reasons restated: U1 owns the photo modules, 1.0.0 is frozen, one validation owner prevents drift, `issues/` files break the pick, and scope changes need a revised brief.

## 6. Ordered steps

1. Write failing `site-dist-photos.test.ts` cases for criterion 1 (valid set plus each halt), then wire photos into `site-dist.ts` (parse with ajv, resolve files from drop folders, dims, hashed copy, ctx photos). Red then green.
2. Add stamp-staleness tests (criterion 2), then replace the mtime check and pass `svg_only: true`. Red then green.
3. Add reuse tests (criterion 3), then adjust tokens/assignment handling; confirm `resolveVariantAssignment` honors existing files.
4. Add bundle `prepare` mode (criterion 4), exporting the minimum needed from site-dist.
5. Bump versions and run the freeze script (criterion 5); diff `renderers/1.0.0/` against base.
6. Run existing render tests (criterion 6) and section 7 commands.

Advisory size: about 7 files, under 32 turns (at least four turns per file). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup once: `bun install` in the worktree. Then only:

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; bun run hooks:parity && bun run contracts:verify
```

Targeted checks for red/green turns: `bun test ./<test-path>` for the new and existing render tests.

## 8. Done-when, evidence and report

Done when criteria 1-6 pass, the section 7 suite is green, and no file outside section 4 changed. Paste command results. Name limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
