# Brief: template-member-images

## What

A template composition's `images[]` entry can carry `by_page: {<unit_id>: {media_path, alt}}`. `image-slot-assignment.ts assign` records each member's image as a reviewed assignment hashed from its real bytes. `check` counts it as filled, and template extraction puts that member's image and alt into the member's data. Reviewed images, on custom or template pages, may repeat across pages. Pool picks stay unique per slot. The finalize validator and the slot audit accept the form and check its paths.

## Why

Template image slots could only be filled by a pool photo. A template `media_path` is inert, and `shared_identity` rejected one image on two pages. So an app site could not show each page's own product screenshot, or one screenshot on several pages (#442: 24 template pages, 8 screenshots, one used on 6 pages).

## Done-criteria

1. A template whose `images[]` entry has `by_page` for members alpha (`a.png`), beta (`a.png`) and gamma (`b.png`): `assign` records three reviewed assignments with the SHA-256 of each file's bytes, picks no pool image for that slot, and `check` reports no gap, including no `shared_identity`.
2. The same template with gamma missing from `by_page`: `check` reports a `missing` gap for gamma on that slot, and no pool image is assigned to gamma.
3. A `by_page` entry whose file does not exist: `assign` exits 1 with `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<path>`.
4. Two pages given the same pool image for the same slot still give `shared_identity` gaps in both the composition and the wired check. Two custom pages that reuse one explicit `media_path`, checked with no assignment manifest, still give none.
5. Wired data where alpha and beta show the same reviewed template image gives no `shared_identity` gap.
6. `extract-template-family.ts` writes alpha's image entry with alpha's assigned `media_path` and alpha's `alt`, and gamma's with gamma's own, never the shared entry's `alt` or another member's image.
7. The composition contract (`kit/contracts.md`), the finalize validator's Gate 3 and Gate 4 and the slot audit's path-safety findings accept `{slot, by_page}` on template entries. They apply path safety to every `by_page` `media_path`, and treat a `by_page` key that is not a member of the template as a shape finding.
8. The media spine's assignment stage runs real `assign`, `check` and template extraction over a template family whose slot uses `by_page` with one image reused on two members. Each member's extracted data holds its own image and alt, and no `shared_identity` gap appears. (A,B)
