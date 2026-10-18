# Image delivery

## Question
Q1: How do CMS images on converted sites reach visitors resized, and what replaces the byte-identity image check?

### Carries
- Lock: [emdash-cms media](../../emdash-cms/forks/media.md) 2a (`:19`, Taken `:24-25`): EmDash `Image` with the IMAGES binding, dimensions, sizes, hero priority and lazy loading. The comparison proves original digests, alt, dimensions, crop and a size budget.

## Findings
- Conversion never wires `EmDashImage` into section components. `withAlt` emits the raw file route (`dev-build-astro/kit/emdash/adapters.ts:180-197`), and write-profile does not copy the wrapper (`dev-build-emdash/scripts/write-profile.ts:350`). Conversion requires existing components and does not generate them (`lib/convert-fit.ts:405`). (A,B)
- `compare.ts:281-283` demands sha1 equality of served bytes, so any resize fails. A failed image fetch becomes a null digest, and equal nulls pass (`compare.ts:111`). (A,B)
- Upload already proves original integrity: fill-local refuses an upload whose `contentHash` differs from the source sha1 (`fill-local.ts:385`, `MEDIA_HASH_MISMATCH`). (A, checked)
- Live 2026-10-18T23:41Z, anonymous GET on the consumer's custom domain (cliniquelaroya.com, kit middleware, consumer's adapter fix): raw file route 200 `image/jpeg` 79,656 B `public, max-age=3600` BYPASS. `/_image?href=<file route>&w=1920&f=webp` 200 `image/webp` 1914x989 (no upscale) 82,486 B `public, max-age=3600` MISS. `w=640` 200 webp 640x330 18,312 B. No cleanup needed (read only). Limits: an already optimized source, so no proof of saving on a large upload. workers.dev was proven 2026-09-30 (media.md S4). (A)

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../slots/forks-merged.md) items 9-12, [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R1, R5.

- Delivery: the adapter is the one point every CMS image passes. For a stored media record with a storage key, and for a same-origin raw file-route string, it emits `src` as `/_image?href=<encoded file route>&w=1920&f=webp`. It never wraps a value already pointing at `/_image`, leaves other strings and existing `src` values unchanged, and keeps the record's id and storage key. Core `Image` prefers `img.src` over the storage key (`node_modules/emdash/src/components/EmDashImage.astro:139-140`), so the kit wrapper passes the stored record without the adapter's delivery `src` when it has a storage key, and wrapper consumers are not transformed twice. (A; B R1 agrees it has fewer moving parts for this outcome)
- The media lock stays. This leaf delivers resizing through the IMAGES binding for every converted component. Responsive selection and hero priority for converted components remain unmet against 2a, recorded as a gap. B's census route (`convert-fit.ts:314,351`, wrapper copied through write-profile, unsupported consumers fail by component and slot) is offered as a follow-up seed. No codemod of arbitrary components. (A; B dissent: the adapter change is not completion of 2a)
- Sensor: compare unwraps a served `/_image` src to its `href`, fetches that original and requires its sha1 to equal the approved image's sha1. One rule proves slot identity and original integrity, so two same-sized images swapped fail. The served src must return a successful decodable image, and alt, dimensions and crop keep their checks (`compare.ts:284-296`). A failed fetch of an expected image fails. The 20 MiB budget stays and applies to served bytes. (A,B on identity and failed fetch)
- Ship delivery and sensor as one leaf (B R5).

Rejected: wrapper wiring by rewriting arbitrary components (breaks picture sources, imports and crops, B R1 conceded). A separate delivery byte budget (compare runs at conversion on already optimized imports, so it never sees the later client uploads that #264 is about. The adapter cap guards those structurally, A. B asked for one, recorded). A new original-integrity check (upload already enforces it, A).
