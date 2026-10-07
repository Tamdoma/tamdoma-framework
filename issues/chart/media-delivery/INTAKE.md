# Intake: media-delivery

## Scope
The built Astro site copies exactly the media its compositions reference into one public location, every declared image slot has real bytes, and video slots follow the mockup-delivery video decision.

#174 video-coverage branch is owned by verifier-boundaries (owner of #174) and consumes mockup-delivery/forks/video.md. Territory code M3 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#151
- GitHub: Tamdoma/tamdoma-framework#161
- GitHub: Tamdoma/tamdoma-framework#162
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#151
# Composition slot audit passes image sections with no photo assigned

Source: Tamdoma/tamdoma-framework#151
URL: https://github.com/Tamdoma/tamdoma-framework/issues/151

Unverified intake.

## Observation
The composition slot audit passes `variant: image` sections whose `image` object has only `slot` and `suggestion` and no file path. The checklist requires only that `image` or `images` exists, and checks `media_path` only on `images[]` entries. In Stopsol, 8 image sections on 4 pages (o-nama, proizvodi, obrada-stakla, termo-staklo) have no photo assigned and the gate passed `VALIDATION_OK`.

## Location
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`
- `.claude/skills/design-create-compositions/kit/contracts.md` (image slot rules)
- Phase `composition-maps-impeccable-audit`

## Reproduction
Stopsol, 2026-10-05. Run the composition slot audit over compositions with suggestion-only `image` objects. It passes.

## Expected behavior
An image section with no resolvable media path is a `missing_slots` finding, or the contract states which phase must assign it and the build fails on it.

## Urgency
Pages can reach the build with empty image slots. Workaround: manual review.

## Source: Tamdoma/tamdoma-framework#161
# media-asset-preparation halts on video files in media_path (INVALID_MEDIA_FILE_TYPE)

Source: Tamdoma/tamdoma-framework#161
URL: https://github.com/Tamdoma/tamdoma-framework/issues/161

Unverified intake.

## Observation
`_shared/subroutines/prep/media-asset-preparation` (Security, File Type Allowlist) allows only image and icon extensions and HALTs on anything else. A hero video original (`a.mp4`) in `.spec/shared/business/media/photos/` halted `dev-build-astro` route `data-extraction-finalize` at Step 2 (media integration, Step 1A). Image-prop wiring, content coverage and hero field gates never ran. The site already shipped the compressed video at `website/public/video/hero.mp4` from the component build (mockup assets), so the video did not need copying. Business media files are locked outside info-gathering, so moving the file is not an option for the operator.

Local fix applied in Stopsol: `.mp4` and `.webm` are skipped with `WARN: video skipped: <path>` and left out of the Step 4 counts. Other unknown extensions still HALT.

## Location
Stopsol, blueprint local-business-website, phase development-data-extraction-finalize (32), 2026-10-05. File: `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`.

## Reproduction
Put any `.mp4` in the media_path folder and run the data-extraction-finalize route with `media_manifest_mode: auto`. Every time.

## Expected behavior
Video in the business media folder does not block the build. It is skipped or routed to `public/video/`.

## Urgency
Blocks the phase. Workaround: the local skip rule above.

## Source: Tamdoma/tamdoma-framework#162
# Media copy and component build place the same photos in two public folders

Source: Tamdoma/tamdoma-framework#162
URL: https://github.com/Tamdoma/tamdoma-framework/issues/162

Unverified intake.

## Observation
`dev-build-astro` component build copies mockup photos to `website/public/images/photos/<file>` (from the mockup `assets/photos/`). Later, `prep/media-asset-preparation` mirrors `.spec/shared/business/media/photos/` into `public/images/`, and a flat source folder lands at `public/images/<file>`. The same photos end up in two places. The full mirror also copies large raw originals (about 10 MB JPGs such as `edi 2.jpg`) into `public/`, even when no slot references them. Composition `media_path` values point at the mockup `assets/photos/` copies, not the business media folder.

## Location
Stopsol, blueprint local-business-website, phases development-component-build (31) and development-data-extraction-finalize (32). Files: `_shared/subroutines/prep/media-asset-preparation.md` Step 2, `dev-build-astro/subroutines/phases/image-prop-wiring.md`.

## Reproduction
Run component build, then data-extraction-finalize with `media_path: .spec/shared/business/media/photos/` that holds flat files.

## Expected behavior
One public root for each photo, and only referenced photos ship.

## Urgency
Duplicate and oversized assets in `dist/`. Workaround: the operator tells the finalize run to reuse `public/images/photos/` and skip files already present.

## Agent findings
- #162 full media mirror is real; the second copy came from Stopsol's own bundle (A).
- #151 empty singular `image` object passes where plural branch would not (B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
