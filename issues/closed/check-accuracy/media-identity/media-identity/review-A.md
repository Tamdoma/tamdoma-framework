# Review A: media-identity

Base: `96edc7a12` (origin/main). Reviewed head: `350fc0ccc` — `d63be08eb` tests, `bb491cc4e` U1, `350fc0ccc` U2.

## Verification evidence

- `check c1-good-case: 0 implementation/check-c1-good-case-1792269951411-8289.log` — real `assignImageSlots` output fed to `computeMediaMap`+`publishMedia`: closure holds, `/media/photos/home/hero.webp` publishes exact bytes, `src/data/hero.json` rewrites the verbatim `/.spec/…` identity to the url.
- `check c2-named-failures: 0 implementation/check-c2-named-failures-1792269954189-9195.log` — outside-bundle repo path and recorded-hash mismatch both fail `SITE_MEDIA_DERIVATIVE_MISSING` by name; two shared-basename paths publish their own exact bytes.
- `check c3-missing-bytes: 0 implementation/check-c3-missing-bytes-1792269954384-9293.log` — `SITE_MEDIA_DERIVATIVE_MISSING:gone:comp-hero:hero:/.spec/…gone.jpg`.
- `check c4-guard: 0 implementation/check-c4-guard-1792269955275-9487.log` — full assignment file, 23 pass; template/unfilled behavior preserved.
- `check publisher-file: 0 implementation/check-publisher-file-1792269960291-10683.log` — 29 pass / 0 fail, no regression on delivered_path-form manifests.
- `verify cheap: 0 implementation/check-cheap-1792269991967-12764.log` — `akrogon verify` green on head.

## Judgment

- D1/D2 landed as planned: contained identity is a provenance-bound `delivered_path` only (`bundleByPath.has` is the sole gate — no basename or hash join); closure `reviewedAssigned` is computed after `bundleByPath` fills; failure messages keep the verbatim identity; `{ ...planned, identity: source_identity }` alias dedupes onto the shared destination while `files[]` stays one row. `source_identity === delivered_path` manifests keep old behavior (`push`'s `seen` no-ops).
- D3 throw sits inside `decl.fill !== null && doc.templateType === null`, so template placeholders and unfilled slots cannot reach it; C4 guard test proves the boundary.
- `underRoot` mirrors `underPrefix`/`declaredBrandRefs` style; `files[]`/`url_path`/`video_groups`/`provenance`/`resolveDestinations` untouched; pool lane untouched.

## Doc check (affected surfaces)

- `site-media-map.md` `entries` key bullet updated — consistent.
- `image-prop-wiring.md`, `resolve-assets.md`, `media-manifest.md` name no changed contract — no documented behavior changed there.

## Findings

### Fix

**F1 — `assign`'s "exit 0 always" contract is now false; the audit doc misclassifies the new failure as unreadable input.**

Realistic source: a composition whose reviewed `media_path` (`/.spec/…`) was valid when written but the file is later deleted or renamed — the exact state done-criterion 3 is designed to catch — then `test-audit-design-impeccable` `composition-slot-audit` Step 0 runs `assign`.
Consequence today: `assign` exits 1 while `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` documents "exit 0 always" and classifies exit 1 as "(unreadable input)" → `VALIDATION_BLOCKED`. The named finding is reported under the wrong halt class, and the inline contract in `image-slot-assignment.ts:20-21` ("exits 0 always (gaps are data). … Unreadable input -> exit 1") is likewise stale.
Gap hit: plan's doc-update rule ("updates every doc the diff makes stale"); the implement pass updated `site-media-map.md` but missed both exit-contract texts.
Repair: update the script header's assign line and the audit doc's Step 0 sentence so `SITE_MEDIA_DERIVATIVE_MISSING` (exit 1) reads as a named failure carrying page/section/slot/path, distinct from unreadable input.

### Nits

None.

## Verdict

fix
