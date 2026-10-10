# U2b report — shared media docs: resolver rewrite, prep deletion, schema/deps/blueprint prose

Commit: db65e60bf — docs(shared): media resolver-only rewrite + prep subroutine removal (U2b)

## Changed files and reasons

- `.claude/skills/_shared/subroutines/media/resolve-assets.md` — full resolver-only rewrite (criterion 1): Phase A file-copy delegation replaced by Phase A "Inventory and Identity Resolution" (pool walk + `photo-map.json` `output_path`→`source_path` lookup, unmapped files WARN-skipped); Tier 1 now constructs pool-relative identities; Phase C emits identity-valued `src`/`hero`/`gallery`/`unmatched.available_photos` and drops `public_base`; offer block states the publisher owns destinations (values never carry `/offers/<slug>`); Security table now covers manifest identity safety only (file-copy rows removed; intake boundary owned by photo-intake-optimizer, byte hashing by the publisher); Phase C validation requires safe local identity strings (no `../`, `https?:`, `//`, `data:`, `javascript:`); Validation checklist rewritten for the no-copy contract. Purpose states "manifest-only resolver retained for the `media_manifest_mode: require` lane". Frontmatter keys unchanged (`media_path`, `target_base_path` required; `content_data_path`, `offer_slug` optional) — `target_base_path` is now recorded in `_meta` for traceability only.
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md` — deleted (criterion 2).
- `.claude/skills/_shared/subroutines/README.md` — dropped the prep row; `media/resolve-assets` row now describes the manifest-only require-lane resolver.
- `.claude/skills/_shared/schemas/media-manifest.md` — criterion 3: `src`/`hero`/`gallery`/`shared[].src`/`unmatched.available_photos` documented as source identities (pool `source_path` or bundle `delivered_path`) resolved through `site-media-map.json`; `public_base` removed from the top-level table and example, with a "Removed keys" note; `source`/`_meta.source_path` now point at the managed pool `media/web/photos/`; all JSON examples use identity strings; Security rules kept for safe local strings; Cross-reference §2 "Asset Existence" replaced by "Identity Resolution" (map-key check; placement owned by `phases/site-media-publish`, re-run it on missing keys — the `prep/media-asset-preparation` suggestion is gone); §3 conflict check now keys on identities with the pool `shared/` exemption. Schema name `media-manifest-v1` unchanged.
- `.claude/workflow/orchestrator/input-resolution.md` — Step 2.6: `media_path` still auto-sets to `/.spec/shared/business/media/web/photos/`; added one sentence stating it feeds no copy step and publish is owned by dev-build-astro `phases/site-media-publish` (`site-media-publisher.ts` / `site-media-map.json`).
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — dev-build-astro checklist: dropped the `auto`-mode manifest wording (auto is being removed) and repointed the `media_path` glob to the managed pool.
- `.claude/workflow/skill-dependencies.yaml` — regenerated via `bun run generate:deps` after hand-edits: `media_manifest_mode` note now documents `require`/`skip` and manifest-only resolve-assets; `media_manifest_path` note drops the prep ordering; `media_path` repointed to `/.spec/shared/business/media/web/photos/` with a note; `source_photos_path` now documented as the intake originals dir read only by `photo-intake-optimizer.ts`; new manual rows `bundle_path` (producer `design-create-mockup`, pattern `/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/`) and `site_media_map_path` (producer `dev-build-astro`, pattern `<project>/public/site-media-map.json`). No contract currently produces these keys, so they persist as manual rows.
- Blueprints (criterion 6, prose only, no YAML step shape changes):
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — "Finalize order" line in Phase 4a naming `phases/site-media-publish` (`site-media-publisher.ts publish`) after `media-asset-integration` and before `image-prop-wiring`.
  - `.claude/workspaces/website/blueprints/ecommerce-website.md` — same statement appended to the Phase 5 sub-phase paragraph.
  - `.claude/workspaces/website/blueprints/local-business-website.md` — same statement in Phase 5a Purpose; four stale `media_path` prose references repointed from the intake originals path to the managed pool `media/web/photos/`.
  - `.claude/workspaces/website/blueprints/national-brand-website.md` — same statement in Phase 5a Purpose; `media_path` references repointed to the managed pool; stale `media_manifest_mode: auto` handoff line corrected to `skip`/`require` semantics.
  - `.claude/workspaces/global/blueprints/_template.md` — one prose line after the example phase YAML documenting the publish stage order.
- `learnings/LESSONS.md` — unchanged per criterion 7.

## Tests run

- `bun install --frozen-lockfile` (under the akrogon lock): 619 packages, clean.
- `bun run hooks:parity`: 23 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (skill-dependencies.yaml regeneration verified; only pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'leaf single-entry manifests'`: pass — resolve-assets frontmatter still satisfies the declared-keys contract.
- `bun test ./.claude/hooks/tests/photo-intake-resolve.test.ts`: 2 pass / 2 fail — expected breakage, see limitations.
- `bun .claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts`: crashes (ENOENT) — expected breakage, see limitations.

## Remaining media-asset-preparation / resolve-assets references

`grep -rn "media-asset-preparation" .claude/` after this commit returns only:

- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md:87,89` — brief-2 (U2a) scope; left untouched per rules.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md:76,111,112,120,137,284` — brief-2 scope.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:653` — brief-2 scope (dev-build-astro doc).
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts:17,77,213,220` — test script; rules forbid editing tests/scripts.
- `.claude/hooks/tests/photo-intake-resolve.test.ts:17` — test file; rules forbid editing.

`resolve-assets` references that remain are either the doc itself, schema/README records of it, or brief-2-scoped dev-build-astro files (`image-prop-wiring.md:86`, `media-asset-integration.md` steps, `whole-skill-default.md:616`, `offer-scoping/run-fixtures.ts`) and test files (`photo-intake-resolve.test.ts:18`, `validate-handoff-schema.test.ts:4473`). Nothing under `.claude/workflow/` or `.claude/workspaces/` still names `media-asset-preparation`; `.claude/workflow/` and blueprint references to `resolve-assets` now describe the manifest-only require-lane form.

The `issues/` tree (chart + closed issue docs) retains historical references — artifacts, not live docs; the leaf-issues exemption applies.

## Known limitations

- `photo-intake-resolve.test.ts` (out-of-scope test) hard-codes `media-asset-preparation.md` in its DOCS list and fails with ENOENT after the deletion; it also asserts no `media/photos/` literal in `resolve-assets.md`, which conflicts with the mandated `source_path` identity form (`.spec/shared/business/media/photos/...`). Needs a sibling-unit test update.
- `run-fixtures.ts` (offer-scoping, out-of-scope script) reads the deleted doc via DOC_CONTRACTS and demands `public/offers/<slug>/images/` literals in `resolve-assets.md`; crashes now and will still fail its doc contract until updated for the publisher model (`public/offers/<slug>/media/`, no copy step).
- SKILL.md still declares `media_manifest_mode` values `[auto, require, skip]` and produces only `media_manifest_path` — `bundle_path`/`site_media_map_path` are manual deps rows until brief-2 adds the new subroutine docs and inputs.
- No `ponytail.md` exists anywhere in the worktree or the issue folder; the brief's read-first mention was unresolvable (the only "ponytail" is a comment marker in `run-fixtures.ts`).

## Unverified criteria

- Criterion 2's "no live caller" part is verifiable only after brief-2 lands: dev-build-astro docs still invoke `media/resolve-assets`/prep by design at this commit.
- The regenerated `skill-dependencies.yaml` will grow contract-driven `bundle_path`/`site_media_map_path` rows when brief-2 adds `produces` entries; manual fields here will merge-preserve on that regen.
