# Brief: site-media-publisher

## What
One publisher in `data-extraction-finalize`, after component and extraction work and before page assembly, copies the resolved reference set once: all composed and template-instantiated pages, video groups (video, poster, captions, linked alternative), CSS and script references, chrome and SEO assets. Same bytes get one destination. Layout is `<site root>/public/media/{photos,brand,videos/<use-and-revision>}/`, offers `public/offers/<slug>/media/`, names from verified identities, one declared favicon URL. It returns a source-identity-to-URL map used by props, chrome, SEO, CSS and JS. It replaces the full mirror in media-asset-preparation, auto resolution and supplied-manifest prep (`media-asset-integration.md:108-113`) and composition wiring (`image-prop-wiring.md:84-89`). Manifest-wins and needs_photography writes never override reviewed assignments. Reuse checks hash and revision, not existence, and it replaces only its own previous set after validation. Known carried dependencies get planned destinations before component conversion (`assetUrl()`), components never copy binaries, and Gate 1 allows only URL changes the adapter map proves. The /images/ assumptions migrate together. Raw uploads are never scanned or copied. `src/assets/` is not used.

It consumes mockup-asset-bundle's bundle-to-build adapter (reviewed photo bytes by derivative hash), mockup-video-delivery's video group in that adapter (video, poster, captions, alternative), and image-slot-assignment's assignment manifest with its pool identity (`source_identity`, `derivative_hash`, `pool_revision`) for pages without a reviewed mockup (A,B). Reviewed assignments resolve through the adapter. Other assignments resolve their recorded pool revision and hash.

## Why
GitHub Tamdoma/tamdoma-framework#162 (media copy and component build place the same photos in two public folders) and #161 (media-asset-preparation halts on video files): the build mirrors whole media folders, ships unused originals, scans raw uploads, and gives the same image two URLs.

## Done-criteria
1. Two pages sharing one image produce one file under `public/media/photos/` and both pages reference its one URL.
2. An image referenced only from CSS `background-image` is published and reachable at its mapped URL in the built site.
3. A large original no page references is absent from `public/` and `dist/`.
4. Rerunning the photo optimizer after review leaves the published bytes equal to the reviewed derivative hashes.
5. Two sources with the same basename in different folders get distinct URLs, and logo variants keep distinct URLs.
6. A content video use publishes its MP4, poster and WebVTT under `public/media/videos/<use-and-revision>/`, and an offer publishes under `public/offers/<slug>/media/`, all reachable at mapped URLs.
7. A raw video in the uploads folder is never scanned or copied, and the publisher does not halt on it.
8. Gate 1 refuses a component URL change the adapter map does not prove, and accepts one it does.
9. No built page references `/images/`, and the old mirror and wiring copy steps are gone from the build path.
10. A template sibling page and a custom page with no mockup publish the bytes their assignment manifest entry names (A,B).
11. After a newer pool revision replaces an assigned derivative, the publisher still publishes the recorded revision's bytes, or fails naming the entry when those bytes are gone. It never substitutes the newer file (A,B).
12. Spine (A,B): this leaf adds the publisher stage to the media spine in `bun run hooks:selftest`, followed by the real fixture Astro build and URL consumption, and deletes its stand-in.
