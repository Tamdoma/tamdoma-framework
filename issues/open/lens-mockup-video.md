# Seeded Framework Issue

## User Intent Snapshot

The Lens client-review loop should present mockups to the client at full deliverable fidelity. Mockup deliverables legitimately contain video media — product videos, measuring-guide clips, fabric previews — embedded through `<video>` elements and video lightboxes. When the publish lane carries a mockup set to the partner mockup host, the client should experience the mockup as designed, including playable video. The request: the Lens mockups storage surface should accept video files (at minimum `.mp4`) so the published review surface does not silently degrade below the audited deliverable.

## Observed Symptom

During a `dev-lens-connector` publish lane run (`connectors/publish`, Step 3 upload composition point), the batch upload to the Lens mockups route (`POST /v1/projects/{projectId}/mockups`) failed with:

```
400 VALIDATION: Unsupported mockup file extension: img/<asset>.mp4
```

Two consequences:

1. **Whole-batch rejection.** One disallowed file failed the entire multipart batch — dozens of unrelated, individually valid HTML and image files in the same batch were not written. The publish lane blocked entirely until every video file was removed from the staging set.
2. **Silent fidelity loss as the only remedy.** After excluding the videos, the upload succeeded, but the published mockup's video lightbox can only show poster images; playback is impossible on the Lens-hosted review. Nothing in the framework surface warned upstream that video would not survive publish.

All four excluded videos were 2.1–5.4 MB — comfortably inside the route's declared 10 MB per-file and 50 MB per-batch limits. Only the extension check rejected them.

## Expected Behavior

1. The Lens mockups route accepts common web video formats (at minimum `.mp4`; ideally `.webm`) within the existing per-file and per-batch size limits, and the Mockups Worker serves them with correct `Content-Type` so `<video>` elements play on the review surface.
2. The supported media set is a published, discoverable contract — visible in the route's API schema or the integration contract — not a server-side secret discovered only through a 400 at publish time.
3. The integration upload command pre-validates extensions client-side against that published set, mirroring its existing per-file size pre-check, so a disallowed file produces a typed, actionable failure before any batch is sent — never a whole-batch rejection mid-upload.

## Violated Framework Intent

The framework overview describes the Client Review ⇄ Refine loop as: "the client annotates the published mockup (via the partner mockup host, Lens)" — the published mockup, not a reduced rendition of it. `connectors/publish` declares that "Round 1 publishes gallery plus all audited variants"; the audited variants include their media. The mockup-producing skills (`design-create-mockup` and its refine phase) carry no constraint excluding video from mockup deliverables, so the pipeline's own upstream contract produces artifacts the publish lane cannot carry intact.

The intent is annotate-what-was-audited. The implementation forces publish-something-less.

## Why This Is Framework-Owned

- The rejecting validation lives in the Tamdoma-owned Lens service's mockups route — the same route whose contract was pinned and co-evolved through the framework's own `wire-lens-review` issue series (leaf `06s-lens-upload-command` records the pinned route contract: "allowed extensions only", with no video formats in the allowed set).
- The client-side gap (no extension pre-check, no typed halt, no documented media set) lives in the framework-owned integration surface (`integrations/lens/` upload command) and the `dev-lens-connector` publish contract.
- No consumer-project code, configuration, or internals are required to reproduce or fix the defect. The consumer project only supplied a standards-conformant mockup containing `<video>` elements.

## Broken Systemic Contract

The publish lane promises delivery of the complete audited mockup set to the review surface, but the Lens mockups storage allowlist excludes an entire media class (video) that mockup deliverables legitimately contain — and no framework surface declares this exclusion. Three coupled gaps:

1. **Capability gap (Lens service):** the mockups route's extension allowlist omits video formats even though the files fit every size limit the route enforces.
2. **Contract-visibility gap:** the allowed-extension set is not published in the route's API schema, the integration README, or the connector skill; upstream skills cannot know at authoring time which assets will survive publish.
3. **Failure-shape gap (integration surface):** the upload command pre-checks per-file size but not extension, so the first signal is a server-side 400 that voids an entire batch, with no typed halt code mapping to the publish lane's halt inventory.

## Scope Of The Framework Problem

- **Primary:** the Lens service mockups route extension allowlist (video admission) and its serving path (`Content-Type` for video).
- **Secondary:** the `integrations/lens` upload command's pre-flight validation and the published media-set contract in the integration docs.
- **Tertiary:** `dev-lens-connector` `connectors/publish` — whether a disallowed-media condition should be a typed halt or a skip-with-report outcome, so the lane's behavior is deterministic instead of batch-fatal.
- **Cascade risk:** every blueprint carrying the operator-gated `lens-client-review` ⇄ `mockups-refine` loop (website and landing-page blueprints alike) inherits the fidelity loss whenever a mockup embeds video.

## Recommended Direction

1. **Extend the Lens mockups route allowlist** to accept `.mp4` (and `.webm`) uploads within the existing 10 MB per-file / 200 files / 50 MB per-batch limits, and ensure the Mockups Worker serves them with correct video `Content-Type` headers. Keep the size limits as the binding constraint; if larger videos need support later, that is a separate limits discussion.
2. **Publish the allowed-extension set as contract** — in the route's OpenAPI schema (so clients can read it) and in the Lens integration guide's Mockup Upload section.
3. **Mirror the allowlist client-side** in the upload command's pre-flight (alongside the existing size pre-check) so a disallowed file fails fast with a specific error naming the file and the allowed set, before any bytes are sent — eliminating whole-batch rejection as the discovery mechanism.
4. Optionally, give `connectors/publish` a defined outcome for disallowed media (typed halt or explicit skip-with-report recorded in the round artifacts) so the lane never degrades fidelity silently.

## Acceptance Criteria

- [ ] A mockup set containing `.mp4` files within size limits uploads through `bun run integration lens upload` without exclusions.
- [ ] Uploaded videos play on the Lens-hosted review surface (served with a correct video `Content-Type`).
- [ ] The allowed-extension set is discoverable from the route's published schema and stated in the integration documentation.
- [ ] A file with a genuinely unsupported extension fails the upload command's pre-flight with a typed, file-specific error; no partial or whole-batch server rejection is the first signal.
- [ ] The publish lane's behavior on unsupported media is deterministic and recorded — never silent fidelity loss.

## Constraints And Exclusions

- No change to the route's size limits (10 MB per file, 200 files / 50 MB per batch) — the videos that motivated this issue fit them.
- No consumer-project remediation is in scope (re-adding excluded videos to a specific project's staging set is app-local follow-up after the capability lands).
- No redesign of the publish lane's batch composition or the upload command's reconciliation semantics — only admission, contract visibility, and failure shape.

## Sanitized Evidence Summary

During a publish-lane run for a website mockup review round, the composed upload set contained a gallery index, three page mockups, and ~50 referenced assets. Four assets were videos (product demonstrations and a fabric preview, 2.1–5.4 MB each) embedded via a video lightbox with poster images. The first batch POST to the mockups route returned `400 VALIDATION: Unsupported mockup file extension` naming the first video, rejecting the entire batch. Removing all four videos allowed the full remaining set (~35 MB, one batch) to upload and the review link to be created — but the published review surface can now only show the lightbox posters, not playback, and no framework artifact records that the published set is lower-fidelity than the audited deliverable.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md` (activation check)

### Principles

- None consulted.

### Root Artifacts

- `integrations/lens/README.md`
- `integrations/lens/commands/upload.ts`

## Doc/Code Tensions

1. **Publish completeness vs storage allowlist:** `connectors/publish` declares "Round 1 publishes gallery plus all audited variants" and composes "the uploaded content under `/<client_slug>/`" as the review surface. The live mockups route refuses a media class those audited variants legitimately contain. The publish contract promises completeness; the storage contract enforces an undisclosed subset.
2. **Pinned route contract vs discoverability:** the framework's pinned upload contract records "allowed extensions only" as a server-side validation, but the allowed set itself appears nowhere in the route's OpenAPI schema, the integration README, or any framework doc — the contract is acknowledged as existing yet is unpublishable to clients, which is how the failure surfaced as a runtime 400 instead of an authoring-time constraint.
3. **Size pre-check vs extension pre-check asymmetry:** the integration upload command pre-validates the per-file size limit locally before sending, but performs no extension validation, despite both being documented server-side rejections of equal severity. The command's own defensive posture is inconsistent across the two known rejection classes.
