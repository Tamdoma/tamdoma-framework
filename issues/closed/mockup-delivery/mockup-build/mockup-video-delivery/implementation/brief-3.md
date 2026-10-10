# Worker brief u3 — playback contract + builder/assembler docs (plan U3, D4)

Leaf: mockup-video-delivery. Plan: `issues/open/mockup-delivery/mockup-build/mockup-video-delivery/plan.md` (D4 verbatim).

## 1. Goal

One playback markup contract that mockup builders emit, assemblers check, and (later units) the probe and Playwright spec assert — brief done-criteria 2-4 at the instruction layer.

## 2. Numbered acceptance criteria

1. New `.claude/skills/design-create-mockup/kit/video-playback.md` is the single contract. Every video use emits `data-video-role="background|content"` and `data-use-id="<use_id>"` on the `<video>` element.
   - **background**: `<video muted playsinline loop preload="none" poster="assets/videos/…">`; the binary `src` is never in markup — a `data-src` attribute binds it only after an inline script sees the element on screen (IntersectionObserver) AND `matchMedia('(prefers-reduced-motion: reduce)')` unmatched; a visitor pause persists across scroll re-entry (set a flag, never auto-resume); if `play()` rejects, keep the poster plus a play control. Under reduced motion the source never binds → zero video requests.
   - **content**: `<video controls preload="metadata" poster>`; one `<track kind="captions" srclang label>` per `video_groups[].captions` entry (srclang = map `language`, label = map `label`); never autoplays; sound allowed.
   - `uncertain` role renders exactly as content.
   - silent meaningful content use (the staged `video_groups` entry carries `text_alternative`): render the alternative inline or a visible link to it.
   - Video `src`/`poster`/`track` values are staged `delivered_path`s (`assets/videos/…`) read from `provenance.json`'s `video_groups[]`; never external URLs, never pool paths, workers never write binaries.
2. `subroutines/build/variant-builder.md` and `build/page-builder.md` gain the emission rule beside the existing photo-path rule (~variant-builder:135, page-builder:152-162): when the staged `video_groups[]` in `media_context.provenance_path`'s `provenance.json` contains a use declared for the page/section, emit D4 markup; every reference resolves inside the delivery folder.
3. `subroutines/prep/variant-planner.md` (Step 10.5 text) and `prep/page-planner.md` (Step 4.5/5.5 text) gain one line each: the same `stageMockupBundle` call also stages declared video uses (video + poster + captions under `assets/videos/`) and writes `video_groups[]` into `provenance.json`; staged `delivered_path`s still join `asset_paths` (video file paths may appear there — they are read-only references, builders never write them).
4. `subroutines/phases/whole-skill-page-mockups.md` gains the same two sentences where it stages media (~Step 5.5 :153-175).
5. `subroutines/finalize/variant-assembler.md` and `finalize/page-assembler.md` gain checklist rows mirroring the photo path-correctness rows (variant-assembler :152-153): for each `<video src|data-src>`, `<source src>`, `<track src>`, `poster=` — resolve relative to the HTML file, verify inside the delivery folder, verify it names a `video_groups` member `delivered_path` in `provenance.json`; role markup matches `kit/video-playback.md` (background: no eager `src`, `muted playsinline loop`, poster; content: `controls preload="metadata"`, `<track kind="captions">` present per caption, no `autoplay`); no video appears via `<img>`/`images[]`.
6. `.claude/skills/design-create-mockup/SKILL.md` rules table gains one row naming `kit/video-playback.md` as the video markup authority (mirroring the photo rule rows).
7. `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` gains one pointer line: video groups arrive typed via the bundle adapter's `video_groups[]` (`resolveReviewedBundle`); component markup for video uses follows `design-create-mockup/kit/video-playback.md` role rules (background deferred-load + reduced-motion poster; content native controls + `<track>`).
8. `kit/contracts.md` gains the video row beside the photo allowlist area (~:44/:75): admitted staged video members are `.mp4`/`.webm`/`/.vtt` under `assets/videos/` bound by `provenance.json` `video_groups[]` — same 25 MiB per-file bound, never via `images[]`.

## 3. Read-first list

- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` Step 10.5 (:217-250) — staging prose to extend
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md` :130-140, `build/page-builder.md` :150-165, :190-245 — asset + reduced-motion rules
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` :145-160, `finalize/page-assembler.md` path-correctness rows
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md` :150-180
- `.claude/skills/design-create-mockup/SKILL.md` rules table :200-230, `kit/contracts.md` :40-80
- `provenance.json` shape (U1 lands concurrently — plan D1 is the contract: `video_groups[]` with `{use_id, role, video/poster{delivered_path,source_path,hash}, captions[{…,srclang,label}], text_alternative?}`; write docs against that contract, do not wait for the code)
- `<skill-folder>/ponytail.md`

## 4. Change list and needed interfaces

Owns only the listed `.md`/`.html` doc files; no `.ts`/`.mjs` edits, no test edits beyond what criteria name.

Interface relied on (written by U1 concurrently): `provenance.json` `video_groups[]` per plan D1; `use_id` and `role` come from `video-map.json` via the staged group.

## 5. Do-not, reasons and exceptions

- Do not write TypeScript/JS or tests — U1/U4 own code. Reason: wave-1 disjoint ownership. Exception: revised brief.
- Do not put a real `src` on background `<video>` or prescribe `autoplay` — the deferred `data-src` binding is the reduced-motion guarantee the probe asserts. Reason: brief criterion 2. Exception: revised brief.
- Do not describe video under `images[]`, `media_path`, or `assets/photos/` — video is typed, never image-carried. Reason: brief criterion 1 + plan D3. Exception: revised brief.
- Do not touch `motion-reference.md` or the motion probe docs — motion-coverage-probes owns them. Exception: revised brief.
- Keep every doc edit additive beside the photo rules; do not rewrite photo rules. Reason: minimal diff. Exception: revised brief.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Write `kit/video-playback.md` (the contract).
2. Builder rules (variant-builder, page-builder, whole-skill-page-mockups).
3. Prep staging lines (variant-planner Step 10.5, page-planner Step 4.5, phase doc).
4. Assembler checklist rows (both).
5. SKILL.md row, contracts.md row, dev-build-astro pointer line.
6. Run the changed-tests command; `bun run contracts:verify` must stay green; commit.

Advisory size: ~10 doc files, under 40 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

All eight doc edits in place, `contracts:verify` green, pasted results. Doc files are not test-path files — no `Test-Change:` trailer needed unless you touch one.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
