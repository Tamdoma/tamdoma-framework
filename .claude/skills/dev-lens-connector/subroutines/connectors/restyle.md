---
name: connectors/restyle
parent_skill: dev-lens-connector
version: "1.0.0"
description: |
  Repaint the active round's published gallery in place: regenerate the
  gallery index over the recorded publish set from a new presentation,
  re-upload the round, verify the served restyle, and rewrite publish.json.
  The review link and every reviewed byte are untouched.
inputs:
  required:
    - key: deliverable_dir
      type: path
      description: "Mockup deliverable folder owning `_lens-review/` state."
    - key: gallery_presentation
      type: object
      description: "Complete presentation for the regenerated gallery: `brand_tokens` with all six values (accent, on_accent, background, surface, text, font_family); optional `font_delivery` note (`{assets_root, fonts[]}` with non-generic named families). Serialized to a system temp path before prepare dispatch."
  optional:
    - key: gallery_title
      type: string
      description: "Human title for the regenerated gallery index; defaults to the existing index's `<title>` text."
outputs:
  - key: review_url
    type: string
    description: "The recorded `session.review_link` URL reported to the operator."
  - key: publish_state
    type: path
    description: "`_lens-review/round-NNN/publish.json` rewritten in place."
---

# Subroutine: connectors/restyle

## Purpose

Repaint an already-published mockup gallery in place. The active round's recorded publish set is the authority: the gallery index is regenerated from the new `gallery_presentation` over exactly the published HTML files in published order, every reviewed byte stays identical, and the recorded review link keeps resolving — its `start_url` still points at the same gallery URL. No new round is allocated and no new review link is created. This is a leaf-static executable subroutine.

## Process

### Step 1: Resolve Session Facts

Read `<deliverable_dir>/_lens-review/session.json` via `scripts/libraries/review-state.ts`, same semantics as publish Step 1 minus round allocation and provision. Required facts: `project_id`, `client_slug`, `mockup_host`, `active_round`, `review_link`. The session must already exist from a completed publish — this subroutine never seeds from `connectors/provision` and never determines a next round number; the active round is repainted in place. When the session file or a required fact is absent, `HALT: LENS_RUNNER_COMMAND_FAILED` naming `connectors/publish` as the session producer — never read `.temp/` `.latest.json` artifacts as a session source; they are the integration's scratch surface and can be stale or belong to a different project.

### Step 2: Prepare The Restyled Round (Refusal Is Atomic)

Serialize the `gallery_presentation` input to a fresh `mktemp`-created path under the system temp directory — never `<deliverable_dir>/_lens-review/gallery-presentation.json` or any path inside the deliverable. A refused prepare must change no file, so the presentation bytes stay outside the reviewed tree.

```bash
bun .claude/skills/dev-lens-connector/scripts/restyle-prepare.ts --deliverable-dir "<deliverable_dir>" --presentation "<temp_path>" [--title "<gallery_title>"]

Pass `--title` only when the `gallery_title` input is present; the script defaults to the existing index's `<title>` text.
```

The script verifies the active round's `publish.json` classification (reviewed paths and recorded gallery-only paths), refuses when a newer round folder exists under `_lens-review/` or `_lens-publish/` or when any reviewed path is missing or drifted, regenerates `index.html` from the recorded publish set and the new presentation, then installs it plus `_font-delivery.json` atomically and deletes stale gallery-only paths. A nonzero exit is a refusal: the script names every offending path and has changed zero files — propagate the refusal verbatim with its named cause; do not retry, repair, or reclassify.

### Step 2.9: Font Delivery Gate (BLOCKING)

Run the font-delivery check on the repainted round directory before the Step 3 upload; `--publish-dir` covers every staged `.html` recursively, so extra pages under their served prefixes are gated too, and the regenerated `index.html` is covered through `_font-delivery.json`:

```bash
bun .claude/skills/_shared/scripts/check-font-delivery.ts --publish-dir "<deliverable_dir>/_lens-publish/round-NNN/"
```

where `round-NNN` is the session's `active_round`. On nonzero exit, end with the HALT literal matching the script's finding code — `HALT: FONT_INPUT_MISSING`, `HALT: FONT_NOTE_STALE` or `HALT: FONT_VAR_UNRESOLVED` — plus the full script output. No font is ever swapped silently.

### Step 3: Upload Composition Point

Upload the repainted round directory `<deliverable_dir>/_lens-publish/round-NNN/` into `/<client_slug>/` on the mockup host through the upload command:

```bash
bun run integration lens upload --dir "<publish_dir>" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
```

The command mirrors the folder: callers pass the complete intended serving set, anything absent locally is pruned remotely, and a final remote-set equality check is the pass/fail authority. The command writes every batch before any delete and asserts remote-set equality last, so an interrupted upload — batch failure, prune failure, or remote-set mismatch — reports `HALT: LENS_RUNNER_COMMAND_FAILED` (or the typed subpath halt), leaves the mirror unresolved, and never completes a prune; callers never claim a clean mirror after a mid-run failure. Before dispatch, the caller must satisfy the authoritative HTML prefix-compatibility contract in `integrations/lens/README.md` under "Mockup mirror upload".

Availability gate: check the declared `commands` list in `integrations/lens/config.yaml` for the upload command. When it is absent: `HALT: UPLOAD_COMMAND_UNAVAILABLE`, reporting the regenerated gallery path and the exact file set that is ready to upload. When upload runner output begins with the exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` token, map it to `HALT: MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` with the sanitized upload command, violation count, every offending file/tag/attribute/reference tuple, and the repair action `convert to prefix-safe relative URLs and rerun`. Every other upload failure remains `HALT: LENS_RUNNER_COMMAND_FAILED`. Never mock upload success, never fall back to any other transport, never fetch Lens directly.

### Step 4: Served Restyle Round-Trip (BLOCKING)

Fetch the served gallery index at `https://<mockup_host>/<client_slug>/` into a system temp path and confirm the Worker now serves the restyled bytes:

```bash
bun .claude/skills/dev-lens-connector/scripts/restyle-verify-served.ts --served "<fetched_path>" --index "<deliverable_dir>/_lens-publish/round-NNN/index.html"
```

The script exits 0 only when the served HTML carries the local index's `<title>` text, every `./`-href card link, and every `--gallery-*` style declaration. This is the identity tier of the two-tier liveness contract: a root 404 before upload proves reachability only, never Worker identity; only a served known-content path proves the host is the Mockups Worker fronting this upload. A nonzero exit — served gallery missing the title, the card links, or a `--gallery-*` declaration — is `HALT: MOCKUP_CONTENT_NOT_SERVED` with context `{ url, status?, expected_title, expected_link_marker, miss_class? }`; `miss_class` is the verbatim `X-Lens-Mockups-Miss` header value when present, and the script's named miss is reported verbatim.

### Step 5: Rewrite Publish State

```bash
bun .claude/skills/dev-lens-connector/scripts/restyle-publish-state.ts --deliverable-dir "<deliverable_dir>"
```

The script re-derives the round's file classification from `publish.json` and rewrites `files[]` in place: every reviewed entry unchanged and in original order, the new `index.html` entry, then the current gallery-only entries sorted by path, plus `_font-delivery.json` when the prepare step installed it. `round`, `review`, `review_link`, and every other recorded key are copied verbatim; `session.json` and `review-link.latest.json` are never opened for write. A nonzero exit — missing `publish.json` or a drift file outside the derived set — propagates as a refusal naming the offending path; do not record drift silently.

### Final Step: Operator Report

Report the recorded `session.review_link` URL plainly — the review link was ensured by the original publish and its `start_url` still resolves to the repainted gallery, so this subroutine never dispatches `ensure-review-link`. The operator shares the URL with the client; this skill never sends client-facing notifications.

## Return

```text
DONE
Log: [handoff.outputs.log_path]
```
