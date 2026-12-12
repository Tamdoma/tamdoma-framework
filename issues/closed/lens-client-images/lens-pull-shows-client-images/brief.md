# Brief: lens-pull-shows-client-images

## What

One function in `integrations/lens/shared.ts` reads a Lens comment's `target.replacement_images` and legacy `target.replacement_image` into one list. `bun run integration lens pull` returns a `clientImages` list (comment id, page URL, status, image URLs) for every comment that carries images, empty when none, and `annotations.latest.md` prints `- Client images (N):` with each URL right after the comment's `- Target:` line. The snapshot JSON and every `target` stay byte-verbatim (A,B,C). `dev-build-astro/subroutines/targeted/apply-site-annotations.md` Step 1 names the normalized record's fields, client images included, and states the rule for them. The two unused test helpers `replacementImageAnnotations` and `expectedSnapshotBytes` go (B,C: the first holds stale non-Lens keys and parsed rows, so it cannot serve as pull input).

## Why

#1061: on a Korvat built-site review, 17 "add photo" comments carried 18 client-uploaded images in `target.replacement_images`. The pull result and summary named none of them, the orchestrating agent never ran the built-site step, and a supplier-only photo search missed 5 images on 4 comments. The client did the work and the site did not show it. Signpost 2a: the pull's own output must show client material to any reader, on or off the skill route.

## Done-criteria

1. A pull over comments where one carries two images in `target.replacement_images`, one carries one image in `target.replacement_image`, and one carries none returns a `clientImages` list with exactly the first two comments, each with its id, page URL, status and image URLs in source order (C); a pull with no image comments returns an empty `clientImages` list.
2. In the same pull, `annotations.latest.md` shows `- Client images (2):` and `- Client images (1):` lines with those URLs after the two comments' `- Target:` lines and no client-images line for the third; `annotations.latest.json` is byte-identical to what the base revision writes for the same input with the clock fixed to the same instant (C: the file holds the pull time).
3. `apply-site-annotations.md` Step 1 names the normalized record's fields including client images (`target.replacement_images` / `target.replacement_image`, hosted URLs) and states that a comment with client images is applied with those images, copied into the Astro project's media files and referenced from there, never linked from the hosted URL, with where each image goes left to the model and recorded with its reason in the round's existing record. Proof: B's reading of the edited section.
