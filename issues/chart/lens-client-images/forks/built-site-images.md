# What the built-site step does with client images

## Question

### Q2 · What does the built-site annotation step do with a comment's client images?

`dev-build-astro/subroutines/targeted/apply-site-annotations.md` Step 1 says "normalize that in-memory snapshot once" and names no field. The mockup route (`whole-skill-mockup-refine.md` Step 2) lists replacement images in its normalized record. In #1061 the photo search looked only at supplier sources.

- 2a (recommended) Step 1 lists the normalized record's fields the way mockup refine Step 2 does, including client images, and states one rule: a comment with client images is applied with those images, copied into the site's own media files, never linked from the Lens-hosted URL. Which image goes where is the model's choice, recorded in the round record the step already writes. No script checks it.
- 2b No skill text change (2a's output change alone). The two routes keep disagreeing and the step has no rule for an attached image.
- 2c A round-end check that fails when an image comment closes without its image. Signpost 2c was not taken.

### Carries

Signposts 2a, 4a. Related: [client image output](client-image-output.md), [round record](round-record.md).

## Findings

- Research: better-than-training · `apply-site-annotations.md` Step 1 and Step 3, `whole-skill-mockup-refine.md` Step 2 and its `design` category ("media swap via `replacement_image(s)` hosted URL"), read 2026-12-12 (A, B, C) · the built-site route names no image field · shaped 2a.
- The built site serves media from project files (`apply-site-annotations.md` image example `src="/media/photos/hero-v2.jpg"`); a Lens-hosted URL would tie the live site to the review tool's storage (B).
- Slots: 2a (A, B, C). Copy-into-media rule (B); model's choice recorded in the round record (C).

## Taken

A's pick under Full autopilot, 2026-12-12, not operator words: 2a. Decided by evidence (the built-site step names no image field) and signpost 2a. Rule text in `apply-site-annotations.md` Step 1: the normalized record names client images (`target.replacement_images` / `target.replacement_image`, hosted URLs); a comment carrying client images is applied with those images, copied into the Astro project's media files and referenced from there, never hotlinked; where each goes is the model's choice, recorded with its reason in the round's existing record. Rejected: 2b (no rule reaches the built-site step), 2c (a new stop, signpost 2c not taken). No standing dissent.

Avoidance mechanisms, binding: the rule names the fields; images live in project files; the choice is the model's, recorded in the existing round record, no script check.
