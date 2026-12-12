# Design: lens-pull-shows-client-images

## Binding decisions, verbatim

### Signposts (A's picks under Full autopilot, 2026-12-12, not operator words; source issues/chart/satellite-live-anchors/forks/signposts.md)

1a What the client sees or sent wins: the next run copies it into the record once, word for word, and every later step reads the record. 2a Client material shows in the pull's own output that every reader sees. 3a not applicable (no text check). 4a A fix keeps its red-before and green-after run as the record and adds at most one step to an existing kept test, only under the keep rule; dead test helpers found on the way are deleted. 5a A low-confidence warning about live client data gets one read-only look at a real client repo before it is dropped.

### Client images in the pull output (forks/client-image-output.md, Taken)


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

### What the built-site step does with client images (forks/built-site-images.md, Taken)


A's pick under Full autopilot, 2026-12-12, not operator words: 2a. Decided by evidence (the built-site step names no image field) and signpost 2a. Rule text in `apply-site-annotations.md` Step 1: the normalized record names client images (`target.replacement_images` / `target.replacement_image`, hosted URLs); a comment carrying client images is applied with those images, copied into the Astro project's media files and referenced from there, never hotlinked; where each goes is the model's choice, recorded with its reason in the round's existing record. Rejected: 2b (no rule reaches the built-site step), 2c (a new stop, signpost 2c not taken). No standing dissent.

Avoidance mechanisms, binding: the rule names the fields; images live in project files; the choice is the model's, recorded in the existing round record, no script check.

### Excluded: round record (forks/round-record.md)

The two-call pull, the project-stamp and 500-row failures, `--status` validation and the open-only reader rules belong to lens-round-keeps-all-comments, a parallel leaf. This leaf leaves the status default, the list call and `filters.status` as they are on its base.

### Standing design

/home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: criteria 1 and 2 are mechanical and take a recorded run first: a throwaway script outside the worktree, run through `akrogon run-check`, calling the real `pull(ctx)` from the leaf worktree with `globalThis.fetch` stubbed the way the existing `describe('lens pull')` case in `integrations/tests/lens.test.ts` does, red on the base (no `clientImages`, no client-images line) and green after. A lasting step joins the existing `lens pull` case only under the keep rule (reason to weigh: a later summary edit drops the images, every check stays green, and the client's uploads are missed again, #1061). Criterion 2's byte-identity is shown by writing the same input on base and head with the clock fixed to the same instant (C) and comparing `annotations.latest.json` bytes. Criterion 3 is skill text: B reads the edited Step 1; no script checks it, and where each image goes stays the model's choice at run time, recorded in the round record the step already writes (standing-design model-choice line). The helper deletion in What is dead code; no replacement test and no criterion (B).

## Leaf architecture

- Owned: `integrations/lens/shared.ts` (new image-reading function; `buildLensMarkdown`; the type it needs), `integrations/lens/commands/pull.ts` (the `clientImages` result field only), `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` Step 1 (field list and image rule), `integrations/tests/lens.test.ts` (helper deletion; at most one step under the keep rule).
- Interface: result field `clientImages: Array<{ id: string; pageUrl: string; status: 'open' | 'resolved'; urls: string[] }>` (C: once the round leaf lands the default pull holds resolved comments, and the result reader must tell them apart); markdown line `- Client images (N):` followed by one indented `- <url>` per image, placed after `- Target:`, only when N > 0. The function reads `url` from each image entry, in source order; the other `ReplacementImage` keys stay in the snapshot `target` and are not carried into the result (C). Plural shape and keys confirmed live on 2026-12-12 (forks/round-record.md `## Charting proofs`).
- State it must not change: `annotations.latest.json` and each `annotation.target`. Consumers relying on that: `integrations/lens/commands/resolve.ts` `readAnnotationsSnapshot` and `annotationFingerprint` (`shared/annotation-fingerprint.ts`, over `{comment, targetType, target}`); `connectors/pull.md` Step 2 byte copy; `whole-skill-mockup-refine.md` and `apply-site-annotations.md` fingerprints.
- Readers of the pull result: `connectors/pull.md` Step 1 and any agent reading stdout. No script branches on the result's `count` or keys (C, 2026-12-12).
- Open for the plan: whether `parseLensAnnotation` keeps `target` as an untyped record and the new function reads from it, or a typed view is added beside it; either way `target` is written unchanged.
- Exclusions: the Lens API and its upload flow (Tamdoma/lens); `whole-skill-mockup-refine.md` (already names the fields); the round record (lens-round-keeps-all-comments).
- Dependencies: none. lens-round-keeps-all-comments edits the same `pull.ts`, `shared.ts`, `lens.test.ts` `lens pull` case and `apply-site-annotations.md` Step 1 in parallel; whichever lands second rebases onto the first.
