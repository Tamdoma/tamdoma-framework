# Client images in the pull output

## Question

### Q1 · How do client images show in the pull output?

A client can upload photos on a Lens comment. They sit in `target.replacement_images` (and the legacy `target.replacement_image`). Today `bun run integration lens pull` returns `{count, output}` and `annotations.latest.md` prints only the selector and the comment text, so an agent that skips the skill reads "add photo" with no photo (#1061: 18 images on 17 comments missed).

- 1a (recommended) One function in `integrations/lens/shared.ts` reads both fields into one list per comment. The pull result gets a field listing each comment with client images (id, page, image URLs), empty when none. `annotations.latest.md` gets a `- Client images (N):` line with the URLs right after `- Target:`. The snapshot JSON is not reshaped.
- 1b Counts only in the result. An off-route agent still has to open the JSON to find which comments.
- 1c A typed `assets` array written into each snapshot annotation (old 04p design). Changes the snapshot bytes that `resolve` reads by id and the round copy keeps verbatim.

### Carries

Signposts 2a (client material shows in the pull's own output every reader sees), 4a (a fix keeps its red/green run as the record, at most one step added to a kept test under the keep rule, dead helpers deleted). Related: [round record](round-record.md), [built-site images](built-site-images.md).

## Findings

- Research: better-than-training · `integrations/lens/shared.ts` `formatTargetSummary`, `buildLensMarkdown`, `integrations/lens/commands/pull.ts`, read 2026-12-12 (A, B, C) · no output names an image · the summary and result are the place 2a names.
- Research: better-than-training · Lens `packages/shared/src/types.ts` `ReplacementImage` (`url, format, width, height, source_mime?, source_size, final_size, uploaded_at`), `workers/api/src/uploadAttach.ts` appends to the plural list only; Lens 8b8b402, 2026-11-21 (A).
- Live probe 2026-12-12 (A, Stopsol's own Lens project, read only): 4 comments carry 6 images in `target.replacement_images` with exactly those keys; 0 carry the singular field. Recorded in [round record](round-record.md) `## Charting proofs`.
- `integrations/lens/commands/resolve.ts` reads `target` from the snapshot by `annotationId` to recompute the fingerprint (`shared/annotation-fingerprint.ts`, over `{comment, targetType, target}`), so `target` must stay verbatim (B).
- `integrations/tests/lens.test.ts`: `replacementImageAnnotations` and `expectedSnapshotBytes` are called by nothing (A, B, C). The `lens pull` case calls `pull(ctx)` with `globalThis.fetch` stubbed (B).
- Slots: 1a with a list in the result (A, B; C withdrew counts-only in its rebuttal).
- Pitfalls: the list drifts between result and markdown, removed by one function feeding both (C); fingerprints shift, removed by leaving `target` untouched (B, C); a plan ticked and never landed (04p), removed by done-criteria proven by a recorded run of the real `pull(ctx)` (C).

## Taken

A's pick under Full autopilot, 2026-12-12, not operator words: 1a. Decided by signpost 2a (the result and summary line name each attached image). One function reads `replacement_images` and `replacement_image` into one list per comment; the pull result carries a `clientImages` list (comment id, page URL, image URLs), empty when none; `annotations.latest.md` prints `- Client images (N):` with each URL after `- Target:` for a comment that has any and no line otherwise; `annotations.latest.json` and every `target` stay byte-verbatim. Rejected: 1b (an off-route agent still cannot see which comments), 1c (reshapes the snapshot `resolve` and the round copy rely on). No standing dissent.

Avoidance mechanisms, binding: one function feeds result and markdown; `target` untouched; proof by a recorded run of the real `pull(ctx)`.

```
1a  pull ──> result.clientImages: [{id, pageUrl, urls:[2]}]
         └─> latest.md:  - Target: div.hero
                          - Client images (2):
                            - https://.../a.webp
                            - https://.../b.webp
                          - Comment: Dodati sliku
```

Correction 2026-12-12, A's under Full autopilot from C's leaf review: each `clientImages` entry also carries the comment's `status`, since after lens-round-keeps-all-comments the default pull holds resolved comments; the list carries image URLs only, other image keys stay in `target`.
