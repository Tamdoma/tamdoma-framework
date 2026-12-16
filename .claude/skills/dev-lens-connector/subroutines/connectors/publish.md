---
name: connectors/publish
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Generate the deterministic gallery index, compose the upload of the staged
  publish set, ensure one review link starting at the gallery, verify identity
  round-trip, and write round state.
inputs:
  required:
    - key: variants_dir
      type: path
      description: "Directory holding the audited variant HTML files, or the refined canon when a pick is recorded and the active round published it."
    - key: deliverable_dir
      type: path
      description: "Mockup deliverable folder owning `_lens-review/` state."
    - key: gallery_presentation
      type: object
      description: "Complete presentation for the generated gallery: `brand_tokens` with all six values (accent, on_accent, background, surface, text, font_family); optional `font_delivery` note (`{assets_root, fonts[]}` with non-generic named families). Serialized to `<deliverable_dir>/_lens-review/gallery-presentation.json` before generator dispatch."
  optional:
    - key: gallery_title
      type: string
      description: "Human title for the generated gallery index; defaults to the project name from review state."
    - key: extra_pages
      type: array
      description: "List of `{root, served_prefix, pages}` published beside `final.html` in a later round with a recorded pick; `served_prefix` is a non-empty relative dir with no `..`, no leading `/` or `_`; pages are relative `.html` paths under `root`. Serialized to `<deliverable_dir>/_lens-review/extra-pages.json` before generator dispatch."
outputs:
  - key: review_url
    type: string
    description: "The shareable review-link URL reported to the operator."
  - key: publish_state
    type: path
    description: "`_lens-review/round-NNN/publish.json` plus the session/review-link writes."
---

# Subroutine: connectors/publish

## Purpose

Publish the review surface: a deterministic gallery index linking the declared active set, the uploaded content under `/<client_slug>/` on the mockup host, and exactly one review link whose `start_url` is the gallery. The publish holds what the recorded pick decides, not the round number alone: round 1, or no pick recorded, publishes the gallery plus the live variants (the recorded selection's artifact when a selection exists, the declared plan minus `retired_designs` otherwise); a pick after round 1 publishes the refined canon (`final.html`) plus extra pages, and a missing `final.html` stops the round. This is a leaf-static executable subroutine.

## Process

### Step 1: Resolve Session Facts

Read `<deliverable_dir>/_lens-review/session.json` via `scripts/libraries/review-state.ts`. Required facts: `project_id`, `client_slug`, `mockup_host` (seeded by `connectors/provision`). When the session file is absent, seed it from the same-invocation `connectors/provision` report (the ordered client-review trio runs provision immediately before publish), refreshing `mockup_host` with a fresh `bun run integration lens partner` dispatch when needed. When no provision ran in this invocation either, `HALT: LENS_RUNNER_COMMAND_FAILED` naming `connectors/provision` as the session producer — never read `.temp/` `.latest.json` artifacts as a session source; they are the integration's scratch surface and can be stale or belong to a different project. Determine the round number: highest scanned round plus one (round scan reports incomplete rounds — a `round-NNN/` folder without `publish.json` — as typed status; report them to the operator and continue with the next number, never repair or reuse a partial folder).

### Step 2: Generate The Gallery Index (Deterministic)

```bash
bun .claude/skills/dev-lens-connector/scripts/generate-gallery.ts --variants-dir "<variants_dir>" --title "<gallery_title>" --round "<round>" --presentation "<deliverable_dir>/_lens-review/gallery-presentation.json" [--extra-pages "<deliverable_dir>/_lens-review/extra-pages.json"]
```

When the `extra_pages` input is present, serialize it verbatim to `<deliverable_dir>/_lens-review/extra-pages.json` — a loose working input like `gallery-presentation.json`, overwritten each publish — and append `--extra-pages <path>` to the generator command; when it is absent, delete `extra-pages.json` and pass no flag. The input names the complete extra set for that round: there is no carry-forward, so an omitted input unpublishes the previous round's extra pages. `extra_pages` is valid only beside `final.html` in a later round with a recorded pick; the generator and stager reject it while the round holds variants.

The required `gallery_presentation` input is serialized to `<deliverable_dir>/_lens-review/gallery-presentation.json` before every generator dispatch. This is a loose working input beside `session.json` and `review-link.latest.json`, overwritten on each publish, not a durable `round-NNN/` artifact. It must stay outside `<publish_dir>` so Step 3 cannot upload or prune it.

The generator is fixture-tested and deterministic: it links the declared active set with relative hrefs in plan order, carries the resolved round number in the review hub, and emits zero artifact injection signatures (no `<script>` tags, no CSP meta tags, and no `lens.tamdoma.ai/widget.js` reference). The Mockups Worker injects the Lens widget at serve time, and CSP for mockup-host serving is the Lens origin's own concern. Use `gallery_presentation.preview: "static"` when iframe previews cannot be served in the review environment. Never hand-edit the generated index.

### Step 2.5: Stage The Publish Set

```bash
bun .claude/skills/dev-lens-connector/scripts/stage-publish-set.ts --variants-dir "<variants_dir>" --round "<round>" --out "<deliverable_dir>/_lens-publish/round-NNN/" [--extra-pages "<deliverable_dir>/_lens-review/extra-pages.json"]
```

Pass `--extra-pages` only when the `extra_pages` input is present for this round; the stager maps each entry's pages to their `served_prefix` alongside `final.html` and rejects the flag while the round holds variants (round 1, or no recorded pick). The stager halts before copying, naming the offending path, on a missing or root-escaping page reference, a served-path collision with another entry or a `variants_dir` file, or an `.html` file entering the set only as a dependency.

The staged directory is the complete intended serving set: the generated gallery index, the intended HTML (round 1 or no recorded pick: the live variants; a recorded pick after round 1: `final.html` plus each `extra_pages` entry's pages at their served prefixes), and only the local assets that HTML references — including `_font-delivery.json` as a staged member when the presentation carries `font_delivery`. A round that holds variants stages the live set — only the selected artifact when a selection is recorded in workspace state, the declared plan minus `retired_designs` otherwise, including missing planned outputs and excluding stray HTML. The evidence rule reads the recorded pick, never the staged file names. Plans, briefs, `_variant-review/`, `_lens-review/`, Markdown, and YAML are never staged. `<round>` is the round number resolved in Step 1 from `session.json`.

### Step 2.6: Check Review Evidence

```bash
bun .claude/skills/dev-lens-connector/scripts/check-review-evidence.ts --variants-dir "<variants_dir>" --publish-dir "<deliverable_dir>/_lens-publish/round-NNN/" --summary "<variants_dir>/_variant-review/summary.json" --round "<round>"
```

Runs before anything uploads. A round that holds variants (round 1, or no recorded pick) requires a present summary with `accepted: true` and every staged file's SHA-256 equal to the summary `files[]`; a missing summary ends `HALT: REVIEW_EVIDENCE_MISSING`, a mismatch or unaccepted summary ends `HALT: REVIEW_EVIDENCE_STALE`, and a staged set with no variant HTML fails. A later round with a recorded pick derives the intended page set from the staged gallery's card links: `final.html` must be among them, the linked set must equal the staged HTML set minus `index.html`, and any disagreement ends `HALT: REVIEW_EVIDENCE_STALE`. The printed `files[]` leads with the linked pages in card order, then the remaining staged files sorted by path, and records `review: none (refine round)`. Keep the printed hash list for Step 6.

### Step 2.9: Font Delivery Gate (BLOCKING)

Run the font-delivery check on the staged `<publish_dir>` before the Step 3 upload; `--publish-dir` covers every staged `.html` recursively, so extra pages under their served prefixes are gated too, and the staged `index.html` is covered through `_font-delivery.json`:

```bash
bun .claude/skills/_shared/scripts/check-font-delivery.ts --publish-dir "<publish_dir>"
```

On nonzero exit, end with the HALT literal matching the script's finding code — `HALT: FONT_INPUT_MISSING`, `HALT: FONT_NOTE_STALE` or `HALT: FONT_VAR_UNRESOLVED` — plus the full script output. No font is ever swapped silently.

### Step 3: Upload Composition Point

Upload the staged publish set `<deliverable_dir>/_lens-publish/round-NNN/` — the gallery plus the live variants, or the refined canon when a pick is recorded and the active round published `final.html` — into `/<client_slug>/` on the mockup host through the upload command:

```bash
bun run integration lens upload --dir "<publish_dir>" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
```

The command mirrors the folder: callers pass the complete intended serving set, anything absent locally is pruned remotely, and a final remote-set equality check is the pass/fail authority. The command writes every batch before any delete and asserts remote-set equality last, so an interrupted upload — batch failure, prune failure, or remote-set mismatch — reports `HALT: LENS_RUNNER_COMMAND_FAILED` (or the typed subpath halt), leaves the mirror unresolved, and never completes a prune; a batch failure prunes nothing because deletes run only after all batches succeed. Callers never claim a clean mirror after a mid-run failure. Before dispatch, the caller must satisfy the authoritative HTML prefix-compatibility contract in `integrations/lens/README.md` under "Mockup mirror upload". `scripts/generate-gallery.ts` is the reference implementation and emits `./`-prefixed gallery references, including an optional presentation logo.

Availability gate: check the declared `commands` list in `integrations/lens/config.yaml` for the upload command. When it is absent: `HALT: UPLOAD_COMMAND_UNAVAILABLE`, reporting the generated gallery path and the exact file set that is ready to upload. When upload runner output begins with the exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` token, map it to `HALT: MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` with the sanitized upload command, violation count, every offending file/tag/attribute/reference tuple, and the repair action `convert to prefix-safe relative URLs and rerun`. Every other upload failure remains `HALT: LENS_RUNNER_COMMAND_FAILED`. Never mock upload success, never fall back to any other transport, never fetch Lens directly.

### Step 4: Ensure Review Link

```bash
bun run integration lens ensure-review-link --start-url "https://<mockup_host>/<client_slug>/" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
```

The gallery index residence under `/<client_slug>/` satisfies the partner mockup-host `start_url` requirement by construction. Reuse-or-create is the command's own semantics; one review link per project. A `START_URL_NOT_ALLOWED` failure propagates as `HALT: LENS_RUNNER_COMMAND_FAILED` naming `ensure-mockup-host`, `refresh-mockup-host`, and `ensure-domain` as prerequisites.

### Step 5: Identity Round-Trip (BLOCKING)

Fetch one just-uploaded URL (the gallery index) and confirm content round-trip — the served bytes contain the gallery title and the active-set links generated in Step 2. This is the identity tier of the two-tier liveness contract: a root 404 before upload proves reachability only, never Worker identity; only a served known-content path proves the host is the Mockups Worker fronting this upload. A round-trip mismatch is `HALT: MOCKUP_CONTENT_NOT_SERVED` with context `{ url, status?, expected_title, expected_link_marker, miss_class? }`; `miss_class` is the verbatim `X-Lens-Mockups-Miss` header value when present.

### Step 6: Review-State Write

Through `scripts/libraries/review-state.ts`, this subroutine writes the facts it owns:

- `round-NNN/publish.json`: the published set (`files[]` in the order Step 2.6 prints: card-linked pages in card order, then the remaining staged files sorted by path — each entry a relative path plus its checked SHA-256), the gallery path, the round number, the review record (`accepted` or `none (refine round)`), and the review-link URL.
- `review-link.latest.json`: `{ id, url, start_url }`.
- `session.json`: `review_link`, `active_round`, and the round row (`status: complete` once `publish.json` is written).

Atomic whole-file rewrites; no secret values in any artifact.

### Final Step: Operator Report

Report the shareable review URL plainly — the operator shares it with the client; this skill never sends client-facing notifications.

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
