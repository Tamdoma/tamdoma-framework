---
name: phases/photo-gate
parent_skill: dev-render-satellite
version: "1.1.0"
description: Collect operator-supplied photos per affected site, run bundle prepare for placement previews, and write validated photos.json files.
inputs:
  required:
    - key: network_id
      type: string
      description: Satellite network id under the satellite-network workspace.
  optional:
    - key: site_ids
      type: array
      description: Explicit site list; defaults to affectedSites(ledger, config).
    - key: reply
      type: string
      description: Operator reply, "done", "skip" or "keep". Absent means the ask is outstanding.
    - key: placements
      type: array
      description: Canned placement array [{site_id, entries[]}] for a done reply (agent-authored or recorded); refused with keep.
    - key: renderer_upgrade_path
      type: path
      description: Optional path to a JSON {to_version, site_ids[]} upgrade pin file; the CLI takes it as `--upgrade <json-path>` exactly like run-sites. Listed sites resolve to to_version and their assignment files migrate in the pre-pass.
---

# Subroutine: phases/photo-gate

## Purpose

Collect operator-supplied photos for every affected site before the network build, prepare each pooled site's design inputs and no-photo preview, then validate the placement agent's entries into per-site `06-images/photos.json` files the build consumes.

## Procedure

1. Read the parent handoff; resolve `network_id`, optional `site_ids`, `reply`, `placements`, `renderer_upgrade_path`.
2. Shell the CLI:
   `bun .claude/skills/dev-render-satellite/scripts/photo-gate.ts --network <network_id> [--sites a,b] [--reply done|skip|keep] [--placements <json-path>] [--upgrade <json-path>]`
   - The gate resolves each affected site's renderer (recorded build version, else current; `--upgrade` listed sites resolve to `to_version`) and halts `PHOTO_RENDERER_UNSUPPORTED` naming the site and the required upgrade version when it predates photo support. It never writes a renderer pin.
   - Before any folder or prepare write it runs the shared network variant-assignment pre-pass (same inputs as `run-sites`): unbuilt files migrate to the resolved version, built files keep the record pin unless upgrade-listed, protected pair duplicates halt `VARIANT_ASSIGNMENT_INVALID`, unprotected duplicates release to free pairs, and missing files draw from the spread occupancy. The pre-pass can write `07-build/variant-assignment.json` for any affected site resolving below 1.12.0, including a site with a saved package and a pending renderer upgrade. It skips assignment writes for sites resolving at or above 1.12.0.
   - It creates `06-images/pages/<slug>/` for every sitemap slug except `thank_you`, `not_found` and `/404` and prints the photo request — every folder plus the layouts-look-better-and-more-varied warning — on stdout. Then it prepares per lane. Pooled sites (below 1.12.0, carrying no site-design package) run the frozen bundle's prepare mode so `05-design-system/tokens.yaml` and `06-images/preview/<slug>.html` exist beside the pre-pass's `07-build/variant-assignment.json`; a pooled site resolving at or above 1.7.0 (the floor whose frozen bundles link `/favicon.png`) also takes part in the network favicon-mark plan before any write and commits `06-images/favicon.png` and, for a fresh site, `07-build/favicon-assignment.json` after prepare — the PNG the preview pages reference as `../favicon.png` — while sites pinned below 1.7.0 get no favicon artifacts. Sites resolving at or above 1.12.0 and sites carrying a site-design package skip bundle prepare and favicon commits in the gate. The package build writes tokens and commits the package favicon.
   - Read-only peers (sites outside the affected set) get no folders and no `photos.json`.
3. Without `--reply` the run ends `awaiting_reply`. Relay the printed message to the operator and wait for the reply inside this same dispatch. The phase holds at network-photo-gate until the reply is written: a dispatch ending without the reply completes blocked and the walk does not advance, so the operator may answer inside the same dispatch or a later dispatch may carry the reply — run the CLI with `--reply done|skip|keep` and it is accepted. When the operator answers `done`, `skip` or `keep`, continue at step 4, 5 or 6 before ending.
   - Optional generation producer: before the operator answers `done` you may write `<networkRoot>/00-network/photo-generation-plan.json` — per selected site one entry `{site_id, direction, jobs, skipped}` where `direction` is one authored photographic direction (light, framing, palette, mood), `jobs` lists each selected page as `{slug, subject, treatment_visible}` (the sitemap slug, a page-specific subject from the sitemap row and page body, and `treatment_visible: true` only for treatment or service pages), and `skipped` lists every other eligible page with a one-line reason. A page whose subject is a named place or landmark is always skipped because a generated landmark is fabricated evidence; coverage means every eligible page is either a job or a skipped line. A subject showing bare hands or feet asks for both, with toes or fingers toward the camera and big toes inside. Spread home-page subjects across the plan's sites so no two home pages show the same kind of scene: vary between business scenes such as a consultation, the front desk, staff at work, or equipment or product in use. Then run `bun .claude/skills/dev-render-satellite/scripts/photo-generate.ts --network <network_id>` — it prints the job count, fixed settings, request limit and the plan hash without calling anything. Relay that hash and ask the operator to approve it inside this same dispatch; approval binds to the plan hash. On approval rerun the CLI as `photo-generate.ts --network <network_id> --approve <hash>`: it saves one JPEG per job at `06-images/pages/<slug>/generated.jpg` and records every attempt in `00-network/photo-generation.json`. Replies without a plan make no calls; a resumed job whose saved entry still matches is not called again.
4. With `--reply skip`, or `--reply done` on empty folders, the gate writes an empty `photos.json` per affected site and exits ok. The build proceeds with no placeholder imagery.
5. With `--reply done` and dropped files, run the placement lane below, write the resulting placements array to a JSON file, and rerun with `--placements <file>`. The gate validates entries (schema plus entry/target checks) and writes per-site `photos.json` with `_content_hashes`. An unresolved target, missing file or bad entry halts naming site, page and file. A done reply whose placements omit an affected site that already holds a non-empty `photos.json` halts `PHOTO_PLACEMENT_INVALID` naming the site and writes nothing; `skip` is exempt because it intentionally clears.
6. With `--reply keep` the gate re-reads each site's existing `photos.json` entries, re-validates them through the same checks a done reply applies, and rewrites `_content_hashes` from the current page bodies for pages whose placements are non-inline: the confirmation path after a content-review rerun edited bodies under already-placed photos. A page holding an inline `<block-index>:before|after` target whose body hash differs from its recorded entry, or that has no recorded entry, halts `PHOTO_BODY_CHANGED` naming site, page and the `--reply done --placements` route before any `photos.json` write. A missing or unparseable `photos.json` counts as the empty set and writes the same empty doc as skip, and `--placements` is refused with keep. A deleted photo file halts `PHOTO_ENTRY_INVALID` and a target that no longer resolves halts `PHOTO_TARGET_UNRESOLVED`.
7. Last step, run gates: `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; repeat until it reports the complete set or `nothing verified` (a `nothing verified` report is terminal: no gate binds the dispatch).

## Placement agent instructions

The placement lane is agent judgment; the script only validates.

- For each affected site, inspect each candidate photo next to its page: read the page markdown under `04-content/pages/` and, on pooled sites, open the no-photo render at `06-images/preview/<slug>.html` so placement matches real content, not filenames. For sites carrying a site-design package or resolving to a package-era renderer, judge placement from the page markdown and photo-target catalog.
- Choose each placement by page fit and vary placements across sites where the pages allow: when two placements fit a page equally, prefer the one earlier sites have not used; sameness of placement types across sites is never a failure. `photos.json` on read-only peer sites and earlier affected sites may be read for that tie-break, but there is no required mix and no rule to cover every placement type.
- When choosing dropped photos for home pages, prefer a subject earlier sites' home pages do not already show, varying between business scenes such as a consultation, the front desk, staff at work, or equipment or product in use.
- Entries name targets from the page's catalog: `hero`, a `data-section` id for `section-background`, or `<block-index>:before|after` for `inline`. One `section-background` photo per section: a second entry for the same section is ignored, so place at most one. Photos live at `06-images/pages/<slug>/<file>`; JPEG or WebP, longest side at most 1600px.
- Judge each candidate against the photo relevance rule, version `1.4.0` — the same rule the rendered review judges every placed entry by: A photo on a treatment or service page shows that treatment, its equipment, setting or result, and a generic wellness association fails; a setting or location photo passes only inside an identified setting or location section. A home page shows a credible spa or business setting and never presents stock as the actual clinic or staff. A location or landmark page shows the named place, its identity supported by what is visible plus page and provenance context. A different treatment, or an implied medical result the page does not claim, fails. Visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment) are physically possible, and every object is shown as it really works: a malformed, missing, extra or merged body part, an object that could not exist, or a real object in a state, orientation, fit or use it cannot have in the scene shown, fails, while a real, physically possible condition within the site's subject, such as a bunion, wound, deformity or amputation, is not a defect. A visible hand or foot on the wrong side of the body fails. Before a pass, look at the whole image to count each person's limbs and find each hand's and foot's side from the limb it joins, then view each visible hand, foot and face in a crop of the image at its own pixels or larger and count the digits of each hand and foot there. Judge from the image bytes: alt text, file names and generation prompts are never evidence of content.
- The crop the rule requires is mechanical: view each candidate file once whole, count each person's limbs and find each hand's and foot's side from the limb it joins on the whole image, then for each visible hand, foot or face write a cropped region at native pixel scale with sharp — `bun -e 'import sharp from "sharp"; await sharp("<path>").extract({ left: <x>, top: <y>, width: <w>, height: <h> }).toFile("<repo root>/.temp/photo-crops/<site_id>/<file>.png")'` — read the crop at its own pixels or larger, count the digits of each hand and foot there, then delete it after the judgment so nothing stale survives the round.
- `alt` comes from the image's purpose in the page and is required and non-empty unless `decorative: true`; never derive it from the filename.
- Leave unusable photos out of placements and record a one-line reason per excluded file in the run report. A generated file named in `00-network/photo-generation.json` that shows a recognizable face is left out with its one-line reason; the face rule applies only to generated files — operator photos may show faces.
- Emit `placements` as a JSON array of `{site_id, entries: [{file, page, placement, target, decorative, alt?}]}` covering every affected site that received usable photos. Each group's entries carry every retained entry of that site — existing placed photos plus new ones — so a `done` reply cannot erase photos already placed on a site the run touches.

## Output

- Per-site `06-images/pages/<slug>/` drop folders and `06-images/photos.json` on every affected site.
- Pooled sites: `06-images/preview/`; sites at or above 1.7.0 also get `06-images/favicon.png` and a first `07-build/favicon-assignment.json`.
- Per-site `05-design-system/tokens.yaml` for pooled sites that run bundle prepare. The pooled build honors the assignment verbatim and regenerates byte-identical tokens from the same persona.
- `07-build/variant-assignment.json` when the pre-pass creates or updates an assignment for a site resolving below 1.12.0.
- Halts: `PHOTO_RENDERER_UNSUPPORTED`, `PHOTO_TARGET_UNRESOLVED`, `PHOTO_ENTRY_INVALID`, `PHOTO_PLACEMENT_INVALID` (bad shape, unresolved target ids, or a done reply omitting a placed site), `PHOTO_BODY_CHANGED` (keep on a changed or unrecorded inline-placed body), `VARIANT_ASSIGNMENT_INVALID` and `VARIANT_SPREAD_EXHAUSTED` from the shared pre-pass, plus renderer halt codes from the prepare bundle.
