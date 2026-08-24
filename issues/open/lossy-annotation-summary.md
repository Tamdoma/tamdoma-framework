Archived: imported into satellite-producer-contracts/lossy-annotation-summary on 2026-08-24
# Seeded Issue

## User Intent Snapshot

The operator relies on the Lens review connector to bring a client's page annotations into the working repo so they can be acted on faithfully. When a client attaches images to an annotation (for example, "replace this photo — use these"), the operator expects those uploaded assets to be as visible and actionable as the annotation's text comment. The connector should not make a whole class of client-authored content easy to overlook.

## Observed Symptom

While processing client annotations pulled from Lens, annotations that carried client-uploaded images were treated as text-only. The uploaded images were not surfaced and were reported back as "not retrievable — must be exported manually from the review UI." In reality the assets were present in the pulled data and publicly downloadable the whole time.

The annotation summary an agent naturally reads showed only the text/selector/quote of each annotation. Nothing in that summary indicated that images were attached, so the attachments were silently skipped when the annotations were worked.

## Expected Behavior

The connector's rendered/summary output must signal, for every annotation, when the client attached image assets — at minimum a count and the asset references — so an agent reading the summary cannot mistake an image annotation for a text-only one.

The parsed annotation object the connector hands to consumers should expose client-uploaded assets as a first-class, typed field, not only as untyped keys buried inside a freeform target blob that a consumer must know to dig into.

## Violated Intent

A connector's job is to import an external review surface without losing fidelity. The rendered summary is the surface consumers trust to know what an annotation contains. When the summary omits a class of client-authored content that the raw payload does carry, the connector has quietly narrowed the annotation down to less than the client actually said. The contract "what the connector shows me is what the client left" was broken for image annotations.

## Why This Is Systemic

This is not a one-off content mistake in a single page. The gap lives in the connector's shared rendering and typing layer, so it applies to every annotation, every page, and every project that uses this connector. Any consumer — human or agent — who reads the connector's summary rather than manually parsing the raw target payload will miss client-attached assets the same way. The data pipeline itself is intact (the assets are pulled and preserved); the defect is that the connector's presentation layer is lossy for attached assets, which is a shared-contract defect, not a local one.

## Broken Systemic Contract

Connector fidelity contract: the connector's summarized/rendered representation of an imported item must not silently drop content categories that exist in the item's raw payload. Attached client assets are such a category, and the summary drops them.

Two concrete failure loci in the connector:

- The target-summary formatter renders only text/quote/selector and has no branch for attached assets, so attachments never appear in the human-facing summary or markdown artifact.
- The parsed annotation type has no dedicated field for attached assets; they are only reachable by reading untyped keys inside the freeform, per-annotation target object, so a consumer must already know they might be there to find them.

## Scope Of The Problem

Systemic surface (in scope): the Lens connector's annotation-summary rendering and the parsed annotation type it exposes to consumers. Fixing it makes attached assets visible and typed for all annotations across all projects.

Explicitly out of scope (local, excluded per seed rules): retroactively placing the specific images that were missed in the repo where this was discovered, and the fact that the immediate incident was partly operator behavior (reading the summary rather than the raw field). Those are one-off remediations handled outside this systemic issue.

## Recommended Direction

- Give the summary formatter an attached-asset branch: when an annotation carries uploaded assets, the summary and the markdown artifact should state that assets are attached, how many, and their references — so an image annotation is unmistakably an image annotation.
- Promote attached assets to a typed, first-class field on the parsed annotation object, populated during target parsing, so downstream consumers receive them without reaching into the freeform target blob.
- Keep the raw target intact for backward compatibility; the new field and summary line are additive.

## Acceptance Criteria

- An annotation carrying client-uploaded assets renders in the connector summary and markdown artifact with a clear attached-assets indicator (count + references), distinct from text-only annotations.
- The parsed annotation object exposes attached assets as a typed field; a consumer can enumerate them without parsing the freeform target payload.
- Annotations with no attached assets render unchanged, and the raw target payload remains available.
- Verification uses at least one real annotation that has attached assets and one that does not.

## Constraints And Exclusions

- Does not change authentication, the upload path, or the review API; those work and are out of scope.
- Does not assert the connector "cannot download assets" — it can; assets are pulled and publicly reachable. The defect is presentation/typing fidelity only.
- Does not include placing any specific previously-missed images into any consumer repo; that local cleanup is deliberately excluded.
- Additive only: existing consumers that read the raw target must keep working.

## Sanitized Evidence Summary

During annotation import, the connector preserved client-uploaded image assets in the raw pulled payload but omitted them from the summarized representation consumers read, so image annotations appeared text-only and their attachments were silently skipped. The assets were confirmed present and publicly retrievable, establishing that the loss was in the connector's rendering/typing layer, not in retrieval.

## Grounding Anchors

- issues/config.yaml
- integrations/lens/shared.ts
- integrations/lens/commands/pull.ts

## Doc/Code Tensions

The Lens connector lives under `integrations/`, which is outside the `grounding.indexed_scopes` configured in `issues/config.yaml` (those cover `.claude/**` only). The configured reference-index therefore provides no coverage for integration-surface issues, and grounding for this seed was performed directly against the live connector source. If integration surfaces are meant to be issue-trackable with the same grounding rigor as framework surfaces, the indexed scopes may need to include `integrations/`.
