# Brief 3: shared media docs — resolver rewrite, prep deletion, schema/deps/blueprint prose (leaf site-media-publisher, unit U2b)

## 1. Goal

Implement plan D8, D10 (deps), D11 for shared surfaces: rewrite `_shared/subroutines/media/resolve-assets.md` as resolver-only, delete `_shared/subroutines/prep/media-asset-preparation.md`, update `_shared/schemas/media-manifest.md`, `input-resolution.md` Step 2.6, `skill-dependencies.yaml` media rows, and the four blueprint prose lines.

## 2. Acceptance criteria

1. `resolve-assets.md`: Phase A file-copy delegation deleted (the subroutine no longer copies anything); Tier 1 "directory mirror" rewritten as pool-relative identity construction, not `public/images/` paths; Phase C writes identity-valued manifest fields (`src`, `hero`, `gallery` hold `source_identity`/`media_path` values consumed by the publisher map, never literal `/images/`); `public_base` key removed from the example; Phase C validation no longer requires `/images/` prefix — it requires safe local identity strings (no `../`, `https?:`, `data:`, `javascript:`); the offer-scoped outputs block at :52-57 drops the `public/offers/<slug>/images/` copy language and states the publisher owns destinations; the Security table row for file copy is removed (no copy happens); Validation list updated accordingly. The subroutine's Purpose states it is a manifest-only resolver retained for the `media_manifest_mode: require` lane.
2. `prep/media-asset-preparation.md` deleted from the tree; no remaining `.md` reference to it except a deletion note in this unit's report. Grep must show no live caller: `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` and `image-prop-wiring.md` are handled by brief-2; check anything else still naming it (`.claude/workflow/`, blueprints) and update those references to the publisher.
3. `_shared/schemas/media-manifest.md`: document `src`/`hero`/`gallery` values as source identities (pool `source_path` or bundle `delivered_path`) resolved through `site-media-map.json`, not literal `/images/` paths; `public_base` documented as removed; keep schema name `media-manifest-v1` unchanged.
4. `.claude/workflow/orchestrator/input-resolution.md` Step 2.6: `media_path` still auto-sets to `/.spec/shared/business/media/web/photos/` (the managed pool); remove any sentence implying it feeds a copy step; add that publish is owned by `dev-build-astro` `phases/site-media-publish`.
5. `skill-dependencies.yaml`: update `media_manifest_path`/`media_manifest_mode`/`media_path`/`source_photos_path` rows — drop wording that names `media/resolve-assets` file copy or `prep/media-asset-preparation`; add new manual rows `bundle_path` (producer `design-create-mockup`, `output_path_pattern` `/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/`) and `site_media_map_path` (producer `dev-build-astro`, `output_path_pattern` `<project>/public/site-media-map.json`). File is generated: run `bun run generate:deps` and keep the manual fields preserved.
6. Blueprints `advertising-landing-page.md`, `ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md`, `_template.md`: the `development-data-extraction-finalize` step's media prose (e.g. `advertising-landing-page.md:802-804`) names the publish stage explicitly (`site-media-publish` runs the publisher before `image-prop-wiring`); no YAML step shape changes.
7. `learnings/LESSONS.md` — no change.
8. Every modified doc keeps its frontmatter and section structure; no `/images/`→`/media/` changes outside the files listed (other skills' docs stay untouched — dev-build-astro internals are brief-2's scope).

## 3. Read-first list

- `.claude/skills/_shared/subroutines/media/resolve-assets.md` (full)
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md` (full — to know what dies)
- `.claude/skills/_shared/schemas/media-manifest.md`
- `.claude/workflow/orchestrator/input-resolution.md` (`### Step 2.6` :144-158)
- `.claude/workflow/skill-dependencies.yaml` media rows (:174-199, :291-298)
- The four blueprint files' `development-data-extraction-finalize` blocks
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` current text (its cross-references need to keep resolving to real docs)
- `bun run generate:deps` help / `.claude/workflow/scripts/generate-skill-deps.ts` if needed
- Brief-1 §4 contract (map file shape and identity keys) — binding for wording.
- This skill folder's `ponytail.md`.

## 4. Change list

All files under §2. The publisher module lands concurrently in U1; docs cite its CLI and file names exactly (`site-media-publisher.ts`, `site-media-map.json`, `SITE_MEDIA_*` codes).

## 5. Do-not

- Do not edit `dev-build-astro` skill docs — brief-2 owns them. Do not edit `design-create-compositions`/`image-slot-assignment` docs or scripts.
- Do not change `resolve-assets.md`'s tiered matching semantics (tiers 2-5 stay); only copy/provision and URL-prefix language move out.
- Do not delete `media-manifest.md` schema's other sections or rename `$schema` values.
- Do not hand-edit `skill-dependencies.yaml` generated header/ordering — run `generate:deps` for machine-managed parts and keep manual fields verbatim.
- Reasons restated: scope split keeps the diff reviewable; the resolver's matching tiers are a live contract for the `require` lane; generated file churn is the lesson-learned failure mode.

## 6. Ordered steps

1. Rewrite `resolve-assets.md` sections (Purpose, Phase A deletion, Tier 1, Phase C, offer block, Security table, Validation).
2. Delete `prep/media-asset-preparation.md`; grep for surviving references outside brief-2 scope and fix them.
3. Update `media-manifest.md` semantics.
4. Update `input-resolution.md` Step 2.6.
5. Update `skill-dependencies.yaml` manual rows + `bun run generate:deps`; verify diff preserves manual fields.
6. Update blueprint prose lines.
7. Grep `.claude/` for `media-asset-preparation` references; report every remaining hit with reason.

Advisory size: ~9 files, under 60 turns.

## 7. Commands

`AKROGON_BASE=93951b58933ee704b2cac3b52a10f48e8ba7d1c4` then:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

- `contracts:verify` passes after `skill-dependencies.yaml` regeneration.
- `grep -rn "media-asset-preparation" .claude/` outside the leaf `issues/` artifacts returns only the deletion note in this unit's report context (or zero hits).
- `grep -rn "resolve-assets" .claude/skills/dev-build-astro/` returns zero hits after brief-2 lands (report what you changed and what remains for brief-2's files).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
